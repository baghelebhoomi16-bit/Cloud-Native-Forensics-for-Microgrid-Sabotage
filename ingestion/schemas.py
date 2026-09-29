"""
Pydantic Schemas for Telemetry Ingestion and Forensic Provenance
"""

from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field
import time
import hashlib
import json


class TelemetryRecord(BaseModel):
    step: int = Field(..., description="Simulation step number")
    timestamp: float = Field(default_factory=time.time)
    node_id: str = Field(..., description="Identifier for microgrid bus/node (e.g. node_3)")
    bus_id: int = Field(..., description="Integer bus index (0 to 13)")
    device_type: str = Field("SMART_INVERTER", description="Device type: SMART_INVERTER, BESS, RELAY")
    voltage_pu: float = Field(..., description="Per-unit bus voltage")
    voltage_kv: float = Field(..., description="Absolute voltage in kV")
    current_a: float = Field(..., description="Estimated phase current in Amperes")
    frequency_hz: float = Field(..., description="Grid frequency in Hz")
    active_power_kw: float = Field(..., description="Active power in kW")
    reactive_power_kvar: float = Field(..., description="Reactive power in kVAR")
    apparent_power_kva: float = Field(..., description="Apparent power in kVA")
    power_factor: float = Field(..., description="Power factor [0.0, 1.0]")
    phase_angle_deg: float = Field(..., description="Phase angle in degrees")
    is_attack: int = Field(0, description="1 if synthetic attack injected, 0 otherwise")
    attack_type: str = Field("none", description="Attack type label if injected")
    attack_id: Optional[str] = Field(None, description="Attack ID reference if active")


class ExecutionMetadata(BaseModel):
    """
    Snapshotless State Capture:
    Captures runtime execution telemetry (function duration, memory usage,
    caller node identity, and input hash) WITHOUT requiring VM or disk snapshots.
    """
    execution_id: str = Field(..., description="Unique UUID for this ingestion invocation")
    caller_id: str = Field("simulated_inverter", description="Authenticated client/inverter ID")
    duration_ms: float = Field(..., description="Execution duration in milliseconds")
    memory_mb: float = Field(..., description="Process memory delta at execution time")
    input_hash_sha256: str = Field(..., description="Cryptographic SHA-256 hash of raw input payload")
    timestamp: float = Field(default_factory=time.time)


class IngestedTelemetryEvent(BaseModel):
    """Unified telemetry record bound with its snapshotless forensic metadata."""
    event_id: str
    record: TelemetryRecord
    metadata: ExecutionMetadata
    record_hash_sha256: str

    @classmethod
    def create(cls, record: TelemetryRecord, metadata: ExecutionMetadata) -> "IngestedTelemetryEvent":
        # Compute deterministic canonical hash of record + execution metadata
        canonical_dict = {
            "record": record.model_dump(),
            "metadata": metadata.model_dump()
        }
        canonical_str = json.dumps(canonical_dict, sort_keys=True, separators=(",", ":"))
        digest = hashlib.sha256(canonical_str.encode("utf-8")).hexdigest()
        event_id = f"evt_{record.node_id}_{int(record.timestamp * 1000)}"
        return cls(
            event_id=event_id,
            record=record,
            metadata=metadata,
            record_hash_sha256=digest
        )


class BatchTelemetryPayload(BaseModel):
    records: List[TelemetryRecord]
    batch_source: str = Field("inverter_concentrator", description="Source aggregator identity")


class FDIAInjectionRequest(BaseModel):
    attack_type: str = Field(..., description="RAMP_SUBTHRESHOLD, POWER_SCALING, CONSTANT_BIAS, EPHEMERAL_PULSE, OUT_OF_BAND")
    target_node: str = Field("node_3", description="Target microgrid node ID")
    magnitude: float = Field(0.025, description="Attack magnitude")
    duration_steps: int = Field(40, description="Duration in steps")


class NodeIsolationRequest(BaseModel):
    node_id: str = Field(..., description="Microgrid node to isolate")
    reason: str = Field("SOC verified sabotage", description="Forensic isolation reason")
    operator_id: str = Field("soc_operator", description="Authenticated operator username")


class AlertSchema(BaseModel):
    alert_id: str
    timestamp: float
    node_id: str
    severity: str = Field("CRITICAL", description="CRITICAL, WARNING, INFO")
    policy_recommendation: str = Field(..., description="AUTO_ISOLATE, HUMAN_REVIEW, LOG_ONLY")
    rule_violations: List[str]
    risk_score: float = Field(..., description="Empirical Anomaly Risk Score [0.0, 100.0]")
    details: Dict[str, Any]
    evidence_bundle_id: Optional[str] = None
    status: str = Field("ACTIVE", description="ACTIVE, ACKNOWLEDGED, RESOLVED, DISMISSED")
