"""
Tests for Ingestion and Storage Layer
"""

import pytest
import asyncio
import time
from fastapi.testclient import TestClient
from ingestion.api import create_app, capture_snapshotless_metadata
from ingestion.schemas import TelemetryRecord, IngestedTelemetryEvent
from ingestion.event_bus import LocalAsyncEventBus
from storage.telemetry_store import TelemetryStore
from storage.evidence_store import EvidenceStore, ImmutabilityViolationError


@pytest.fixture
def test_setup(tmp_path):
    db_file = str(tmp_path / "test_telemetry.db")
    store = TelemetryStore(db_path=db_file, window_size=10)
    bus = LocalAsyncEventBus()
    app = create_app(store=store, bus=bus)
    client = TestClient(app)
    return client, store, bus, tmp_path


def test_snapshotless_metadata_capture():
    start = time.perf_counter()
    meta = capture_snapshotless_metadata("node_3", b'{"test": 1}', start)
    assert meta.caller_id == "node_3"
    assert meta.duration_ms >= 0.0
    assert len(meta.input_hash_sha256) == 64
    assert len(meta.execution_id) > 10


def test_telemetry_ingestion_api(test_setup):
    client, store, _, _ = test_setup
    payload = {
        "step": 1,
        "timestamp": time.time(),
        "node_id": "node_2",
        "bus_id": 1,
        "device_type": "SMART_INVERTER",
        "voltage_pu": 1.02,
        "voltage_kv": 13.8,
        "current_a": 45.2,
        "frequency_hz": 60.01,
        "active_power_kw": 250.0,
        "reactive_power_kvar": 10.0,
        "apparent_power_kva": 250.2,
        "power_factor": 0.999,
        "phase_angle_deg": -1.2,
        "is_attack": 0,
        "attack_type": "none"
    }
    response = client.post("/api/v1/telemetry", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "INGESTED"
    assert "event_id" in data
    assert len(data["record_hash"]) == 64


def test_rolling_window_persistence(test_setup):
    _, store, _, _ = test_setup
    for i in range(15):
        rec = TelemetryRecord(
            step=i,
            timestamp=time.time() + i,
            node_id="node_4",
            bus_id=3,
            voltage_pu=1.0 + i * 0.001,
            voltage_kv=13.8,
            current_a=10.0,
            frequency_hz=60.0,
            active_power_kw=100.0,
            reactive_power_kvar=5.0,
            apparent_power_kva=100.1,
            power_factor=0.99,
            phase_angle_deg=0.0
        )
        meta = capture_snapshotless_metadata("node_4", b"data", time.perf_counter())
        event = IngestedTelemetryEvent.create(record=rec, metadata=meta)
        store.persist(event.model_dump())

    # Window size is 10, so rolling window should have max 10 records
    window = store.get_rolling_window("node_4", count=10)
    assert len(window) == 10
    assert window[-1]["record"]["step"] == 14


def test_evidence_store_worm_immutability(tmp_path):
    vault_dir = str(tmp_path / "vault")
    store = EvidenceStore(base_dir=vault_dir)

    bundle_id = "bundle_20260924_001"
    bundle_data = {
        "bundle_id": bundle_id,
        "merkle_root": "a" * 64,
        "leaf_count": 50,
        "sealed_at": time.time()
    }

    # First write succeeds
    path = store.put_bundle(bundle_id, bundle_data)
    assert path is not None

    # Retrieve bundle
    retrieved = store.get_bundle(bundle_id)
    assert retrieved["merkle_root"] == "a" * 64

    # Second write with same ID MUST raise ImmutabilityViolationError
    with pytest.raises(ImmutabilityViolationError):
        store.put_bundle(bundle_id, {"tampered": True})
