# Ingestion Layer

## Overview
This module provides a high-throughput, event-driven FastAPI ingestion service for microgrid smart-inverter telemetry. 

## Snapshotless State Capture
Unlike traditional forensics that freeze virtual machines or dump multi-gigabyte disk images, this system captures **per-event function execution metadata**:
- Function execution duration (`duration_ms`)
- Runtime memory footprint (`memory_mb`)
- Caller inverter/controller identity (`caller_id`)
- Cryptographic SHA-256 hash of raw incoming input bytes (`input_hash_sha256`)
- Invariant binding: The telemetry record and execution metadata are cryptographically combined into a unified SHA-256 record hash for Merkle tree preservation.

## Endpoints
- `POST /api/v1/telemetry`: Ingest single telemetry packet with execution metadata capture.
- `POST /api/v1/telemetry/batch`: High-throughput batch ingestion for aggregators.
- `GET /api/v1/telemetry/latest`: Real-time node state snapshot from the rolling buffer.
- `GET /api/v1/health`: Ingestion pipeline liveness probe.
