"""
SOC Dashboard & Forensic Operations API
=======================================
Integrates the complete microgrid forensic pipeline:
  - Real-time simulation & FDIA injection
  - Ingestion & snapshotless execution metadata
  - Physical rule checking & Isolation Forest empirical anomaly risk scoring
  - Automatic Merkle evidence bundle sealing on suspicious incidents
  - In-dashboard cryptographic verification tool
  - Role-based access control (Operator, Auditor, Admin)
"""

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
import time
import os
import uuid
import asyncio
import json
import hashlib

from simulation.grid_model import MicrogridModel
from simulation.telemetry_generator import TelemetryGenerator
from simulation.fdia_injector import FDIAInjector
from storage.telemetry_store import TelemetryStore
from storage.evidence_store import EvidenceStore
from forensics.merkle_tree import MerkleTree
from forensics.hash_map_index import HashMapIndex
from forensics.evidence_chain import EvidenceChainManager
from attribution.rule_engine import RuleEngine
from attribution.ml_classifier import IsolationForestClassifier
from ingestion.schemas import TelemetryRecord, ExecutionMetadata, IngestedTelemetryEvent
from auth.jwt_auth import authenticate_user, create_access_token, get_current_user, require_role, Token

# Initialize core microgrid forensic singletons
grid_model = MicrogridModel()
telemetry_gen = TelemetryGenerator(model=grid_model, seed=42)
fdia_injector = FDIAInjector()
telemetry_store = TelemetryStore(db_path="data/telemetry.db", window_size=100)
evidence_store = EvidenceStore(base_dir="data/evidence_vault")
hash_index = HashMapIndex()
evidence_chain = EvidenceChainManager(evidence_store=evidence_store, index=hash_index)
rule_engine = RuleEngine()

# Load trained Isolation Forest classifier
model_path = "attribution/models/isolation_forest.pkl"
if os.path.exists(model_path):
    ml_classifier = IsolationForestClassifier.load(model_path)
else:
    ml_classifier = IsolationForestClassifier()

# In-memory alert catalog & node status tracking
active_alerts: List[Dict[str, Any]] = []
isolated_nodes: set = set()
auto_simulation_running: bool = False
auto_sim_task: Optional[asyncio.Task] = None

app = FastAPI(
    title="Microgrid Telemetry Forensics SOC Operations",
    version="1.0.0",
    description="Live forensic operations, FDIA attribution, and tamper-evident Merkle preservation"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

router = APIRouter(prefix="/api/v1")


class LoginRequest(BaseModel):
    username: str
    password: str


class TriageRequest(BaseModel):
    action: str = Field(..., description="ACKNOWLEDGE, ESCALATE, ISOLATE, DISMISS")
    notes: Optional[str] = None


class VerifyBundleRequest(BaseModel):
    bundle_id: Optional[str] = None
    bundle_data: Optional[Dict[str, Any]] = None


# -----------------------------------------------------------------------------
# 1. Authentication Endpoints
# -----------------------------------------------------------------------------

@router.post("/auth/login", response_model=Token)
async def login(req: LoginRequest):
    user = authenticate_user(req.username, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_access_token({"sub": user["username"], "role": user["role"]})
    return Token(
        access_token=token,
        token_type="bearer",
        role=user["role"],
        username=user["username"]
    )


# -----------------------------------------------------------------------------
# 2. Grid Topology & Live Telemetry
# -----------------------------------------------------------------------------

@router.get("/dashboard/topology")
async def get_topology():
    topo = grid_model.get_topology()
    latest_telemetry = telemetry_store.get_all_latest()

    # Annotate buses with live state
    for bus in topo["buses"]:
        node_id = f"node_{bus['bus_id'] + 1}"
        bus["node_id"] = node_id
        if node_id in isolated_nodes:
            bus["status"] = "ISOLATED"
        elif any(a["node_id"] == node_id and a["status"] == "ACTIVE" for a in active_alerts):
            bus["status"] = "ALERT"
        elif any(atk.get("target_node") == node_id and atk.get("active") for atk in fdia_injector.active_attacks.values()):
            bus["status"] = "SABOTAGED"
        else:
            bus["status"] = "NOMINAL"

        # Attach latest telemetry readings
        if node_id in latest_telemetry:
            bus["latest"] = latest_telemetry[node_id]["record"]

    return topo


@router.get("/dashboard/telemetry/live")
async def get_live_telemetry():
    """Returns the latest telemetry records across all microgrid nodes."""
    return telemetry_store.get_all_latest()


@router.get("/dashboard/nodes/{node_id}/window")
async def get_node_window(node_id: str, count: int = 50):
    """Returns the in-memory rolling window for a node without hitting disk."""
    return telemetry_store.get_rolling_window(node_id, count=count)


# -----------------------------------------------------------------------------
# 3. Alerts & Incident Attribution
# -----------------------------------------------------------------------------

@router.get("/dashboard/alerts")
async def get_alerts():
    """Returns active and recent forensic alerts."""
    return active_alerts[-100:]


@router.post("/dashboard/alerts/{alert_id}/triage")
async def triage_alert(alert_id: str, req: TriageRequest, user: Dict[str, Any] = Depends(get_current_user)):
    """Operator action to triage an alert."""
    target_alert = next((a for a in active_alerts if a["alert_id"] == alert_id), None)
    if not target_alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    target_alert["status"] = req.action
    target_alert["triaged_by"] = user.get("username", "operator")
    target_alert["triaged_at"] = time.time()
    target_alert["notes"] = req.notes

    if req.action == "ISOLATE":
        node_id = target_alert["node_id"]
        isolated_nodes.add(node_id)
        target_alert["remediation"] = f"Node {node_id} isolated from microgrid feeder."

    return target_alert


# -----------------------------------------------------------------------------
# 4. Forensic Evidence Vault & Verification
# -----------------------------------------------------------------------------

@router.get("/dashboard/evidence/bundles")
async def list_evidence_bundles():
    """Returns catalog of all sealed evidence bundles."""
    return evidence_store.list_bundles()


@router.get("/dashboard/evidence/bundles/{bundle_id}")
async def get_evidence_bundle(bundle_id: str):
    """Downloads full sealed evidence bundle JSON."""
    bundle = evidence_store.get_bundle(bundle_id)
    if not bundle:
        raise HTTPException(status_code=404, detail="Bundle not found in vault")
    return bundle


@router.post("/dashboard/evidence/verify")
async def verify_evidence(req: VerifyBundleRequest):
    """
    Independent cryptographic bundle verification.
    Can verify by bundle_id from vault or against an uploaded bundle JSON.
    """
    if req.bundle_id:
        bundle = evidence_store.get_bundle(req.bundle_id)
        if not bundle:
            raise HTTPException(status_code=404, detail=f"Bundle {req.bundle_id} not found")
    elif req.bundle_data:
        bundle = req.bundle_data
    else:
        raise HTTPException(status_code=400, detail="Must provide bundle_id or bundle_data")

    # Run independent verification
    result = EvidenceChainManager.verify_bundle(bundle)
    return result


# -----------------------------------------------------------------------------
# 5. Simulation & Attack Injection Controls
# -----------------------------------------------------------------------------

def process_simulation_step():
    """
    Core pipeline execution step:
      1. Generates microgrid telemetry.
      2. Injects active sabotage perturbations.
      3. Performs snapshotless metadata capture.
      4. Evaluates physical rules and ML anomaly risk score.
      5. Enforces decision policy.
      6. Seals evidence bundles on suspicious incidents.
    """
    # 1. Generate clean baseline
    raw_records = telemetry_gen.generate_step()

    # 2. Inject active FDIAs
    attacked_records = fdia_injector.apply(raw_records)

    # Calculate slack voltage reference
    slack_v = 1.0
    for r in attacked_records:
        if r["bus_id"] == 0:
            slack_v = float(r["voltage_pu"])
            break

    # Ingest and process all nodes
    for rec in attacked_records:
        node_id = rec["node_id"]
        # Skip isolated nodes (inverter disconnect simulation)
        if node_id in isolated_nodes:
            rec["voltage_pu"] = 0.0
            rec["voltage_kv"] = 0.0
            rec["current_a"] = 0.0
            rec["active_power_kw"] = 0.0
            rec["reactive_power_kvar"] = 0.0
            rec["apparent_power_kva"] = 0.0

        # Snapshotless execution metadata
        meta = ExecutionMetadata(
            execution_id=str(uuid.uuid4()),
            caller_id=node_id,
            duration_ms=0.45,
            memory_mb=120.0,
            input_hash_sha256=hashlib.sha256(json.dumps(rec, sort_keys=True).encode()).hexdigest(),
            timestamp=rec["timestamp"]
        )
        event = IngestedTelemetryEvent.create(record=TelemetryRecord(**rec), metadata=meta)
        event_dict = event.model_dump()

        # Persist to rolling buffer & SQLite
        telemetry_store.persist(event_dict)

        # 3. Attribution: Rule Engine
        rule_eval = rule_engine.evaluate(rec)

        # 4. Attribution: Isolation Forest ML Risk Score
        rolling_window = telemetry_store.get_rolling_window(node_id, count=10)
        rolling_v = [w["record"]["voltage_pu"] for w in rolling_window]
        x_vec = ml_classifier.extract_single_feature_vector(rec, slack_v=slack_v, rolling_v=rolling_v)
        risk_score = ml_classifier.score_vector(x_vec)

        # 5. Decision Policy
        policy, reason = ml_classifier.evaluate_policy(risk_score, rule_eval["severity"])

        # 6. If suspicious incident flagged (>40% risk or rule warning/critical):
        if policy in ["AUTO_ISOLATE", "HUMAN_REVIEW"]:
            # Check if recent alert already active for this node to avoid flooding
            recent_alert = next(
                (a for a in active_alerts[-15:] if a["node_id"] == node_id and (time.time() - a["timestamp"]) < 10.0),
                None
            )
            if not recent_alert:
                alert_id = f"alt_{node_id}_{int(time.time() * 1000)}"
                window_records = telemetry_store.get_rolling_window(node_id, count=25)
                if not window_records:
                    window_records = [event_dict]

                # Seal evidence bundle in immutable vault
                bundle = evidence_chain.seal_incident_window(
                    records=window_records,
                    target_node=node_id,
                    incident_type=f"{rule_eval['severity']}_{policy}",
                    flagged_indices=[len(window_records) - 1]
                )

                alert = {
                    "alert_id": alert_id,
                    "timestamp": time.time(),
                    "node_id": node_id,
                    "bus_id": rec["bus_id"],
                    "severity": rule_eval["severity"] if rule_eval["severity"] != "NOMINAL" else "WARNING",
                    "policy_recommendation": policy,
                    "policy_reason": reason,
                    "rule_violations": rule_eval["violations"],
                    "risk_score": risk_score,
                    "evidence_bundle_id": bundle["bundle_id"],
                    "status": "ACTIVE",
                    "telemetry_snapshot": rec
                }
                active_alerts.append(alert)

                # Auto-isolation enforcement if policy is AUTO_ISOLATE
                if policy == "AUTO_ISOLATE":
                    isolated_nodes.add(node_id)
                    alert["remediation"] = f"AUTOMATED ACTION: Node {node_id} isolated from grid feeder."


@router.post("/simulation/step")
async def step_simulation():
    """Advances one microgrid simulation step manually."""
    process_simulation_step()
    return {"status": "STEP_COMPLETED", "active_attacks": len(fdia_injector.active_attacks)}


@router.post("/simulation/inject")
async def inject_attack(
    attack_type: str,
    target_node: str = "node_3",
    magnitude: float = 0.025,
    duration_steps: int = 40
):
    """Triggers an FDIA attack scenario on a target node."""
    atk_id = fdia_injector.start_attack(
        attack_type=attack_type,
        target_node=target_node,
        magnitude=magnitude,
        duration_steps=duration_steps
    )
    # Immediately execute one step so the perturbation is registered
    process_simulation_step()
    return {
        "status": "ATTACK_INJECTED",
        "attack_id": atk_id,
        "attack_type": attack_type,
        "target_node": target_node,
        "magnitude": magnitude,
        "duration_steps": duration_steps
    }


@router.post("/simulation/clear_attacks")
async def clear_attacks():
    """Terminates all active attack injections."""
    fdia_injector.clear_all()
    return {"status": "ALL_ATTACKS_CLEARED"}


@router.post("/nodes/{node_id}/isolate")
async def isolate_node_command(node_id: str, user: Dict[str, Any] = Depends(require_role(["operator", "admin"]))):
    """SOC command to isolate an inverter."""
    isolated_nodes.add(node_id)
    return {"status": "ISOLATED", "node_id": node_id, "operator": user["username"]}


@router.post("/nodes/{node_id}/reconnect")
async def reconnect_node_command(node_id: str, user: Dict[str, Any] = Depends(require_role(["operator", "admin"]))):
    """SOC command to reconnect an isolated inverter."""
    if node_id in isolated_nodes:
        isolated_nodes.remove(node_id)
    return {"status": "RECONNECTED", "node_id": node_id, "operator": user["username"]}


app.include_router(router)

# Mount React production build static files if present
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="static_frontend")


# -----------------------------------------------------------------------------
# Background Auto-Simulator Loop
# -----------------------------------------------------------------------------

async def auto_simulation_loop():
    """Background task generating periodic simulation ticks."""
    global auto_simulation_running
    while auto_simulation_running:
        try:
            process_simulation_step()
            await asyncio.sleep(1.0)
        except Exception as e:
            await asyncio.sleep(1.0)


@router.post("/simulation/start_auto")
async def start_auto_simulation():
    global auto_simulation_running, auto_sim_task
    if not auto_simulation_running:
        auto_simulation_running = True
        auto_sim_task = asyncio.create_task(auto_simulation_loop())
    return {"status": "AUTO_SIMULATION_STARTED"}


@router.post("/simulation/stop_auto")
async def stop_auto_simulation():
    global auto_simulation_running, auto_sim_task
    auto_simulation_running = False
    if auto_sim_task:
        auto_sim_task.cancel()
        auto_sim_task = None
    return {"status": "AUTO_SIMULATION_STOPPED"}
