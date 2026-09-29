"""
FastAPI Telemetry Ingestion API with Snapshotless State Capture
==============================================================
Endpoints for high-throughput smart-inverter telemetry ingestion.
Stamps every event with lightweight execution metadata (caller_id, duration_ms,
memory_delta_mb, and cryptographic input SHA-256 hash) WITHOUT VM or disk snapshots.
"""

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, Any, List
import time
import uuid
import hashlib
import json
import psutil
import os
import asyncio

from ingestion.schemas import (
    TelemetryRecord,
    ExecutionMetadata,
    IngestedTelemetryEvent,
    BatchTelemetryPayload
)
from ingestion.event_bus import LocalAsyncEventBus
from storage.telemetry_store import TelemetryStore

router = APIRouter(prefix="/api/v1", tags=["Ingestion"])


# Global dependencies initialized on app startup
event_bus: LocalAsyncEventBus = None
telemetry_store: TelemetryStore = None
try:
    import psutil
    process = psutil.Process(os.getpid())
except Exception:
    process = None


def get_services():
    return {
        "event_bus": event_bus,
        "telemetry_store": telemetry_store
    }


def capture_snapshotless_metadata(caller_id: str, payload_bytes: bytes, start_time: float) -> ExecutionMetadata:
    """
    Per-event capture of function execution metadata:
    Captures duration, memory footprint, caller identity, and input hash.
    No VM or disk snapshots are taken at any point.
    """
    elapsed_ms = (time.perf_counter() - start_time) * 1000.0
    if process:
        try:
            mem_info = process.memory_info()
            mem_mb = mem_info.rss / (1024 * 1024)
        except Exception:
            mem_mb = 0.0
    else:
        mem_mb = 0.0
    input_hash = hashlib.sha256(payload_bytes).hexdigest()

    return ExecutionMetadata(
        execution_id=str(uuid.uuid4()),
        caller_id=caller_id,
        duration_ms=round(elapsed_ms, 3),
        memory_mb=round(mem_mb, 2),
        input_hash_sha256=input_hash,
        timestamp=time.time()
    )


@router.post("/telemetry", response_model=Dict[str, Any])
async def ingest_telemetry(record: TelemetryRecord, request: Request):
    """
    Ingests a single smart-inverter telemetry packet.
    Validates schema, captures snapshotless execution metadata, and dispatches to event bus.
    """
    start_time = time.perf_counter()
    raw_body = await request.body()
    caller_id = request.headers.get("X-Caller-ID", record.node_id)

    # 1. Capture snapshotless execution metadata
    meta = capture_snapshotless_metadata(caller_id, raw_body, start_time)

    # 2. Package into immutable event with cryptographic record hash
    event = IngestedTelemetryEvent.create(record=record, metadata=meta)
    event_dict = event.model_dump()

    # 3. Fan-out to async event bus
    if event_bus:
        await event_bus.publish(event_dict)
    elif telemetry_store:
        telemetry_store.persist(event_dict)

    return {
        "status": "INGESTED",
        "event_id": event.event_id,
        "record_hash": event.record_hash_sha256,
        "node_id": record.node_id,
        "duration_ms": meta.duration_ms
    }


@router.post("/telemetry/batch", response_model=Dict[str, Any])
async def ingest_batch_telemetry(payload: BatchTelemetryPayload, request: Request):
    """
    High-throughput batch ingestion endpoint.
    """
    start_time = time.perf_counter()
    raw_body = await request.body()
    meta = capture_snapshotless_metadata(payload.batch_source, raw_body, start_time)

    event_ids = []
    for rec in payload.records:
        event = IngestedTelemetryEvent.create(record=rec, metadata=meta)
        event_dict = event.model_dump()
        event_ids.append(event.event_id)
        if event_bus:
            await event_bus.publish(event_dict)
        elif telemetry_store:
            telemetry_store.persist(event_dict)

    return {
        "status": "BATCH_INGESTED",
        "count": len(event_ids),
        "duration_ms": meta.duration_ms,
        "sample_event_ids": event_ids[:5]
    }


@router.get("/telemetry/latest")
async def get_latest_telemetry():
    """Returns the most recent in-memory telemetry for each microgrid node."""
    if not telemetry_store:
        return {}
    return telemetry_store.get_all_latest()


@router.get("/health")
async def health_check():
    return {
        "status": "HEALTHY",
        "timestamp": time.time(),
        "service": "Microgrid Telemetry Forensics Ingestion"
    }


def create_app(store: TelemetryStore = None, bus: LocalAsyncEventBus = None) -> FastAPI:
    """Factory creating configured FastAPI app."""
    global telemetry_store, event_bus
    telemetry_store = store or TelemetryStore()
    event_bus = bus or LocalAsyncEventBus()

    # Wire event bus to telemetry store persistence
    event_bus.subscribe(lambda ev: asyncio.to_thread(telemetry_store.persist, ev))

    app = FastAPI(
        title="Microgrid Telemetry Forensics API",
        version="1.0.0",
        description="Cloud-native telemetry ingestion and forensics preservation API"
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(router)
    return app
