# Cloud-Native Forensics for Microgrid Sabotage

A production-grade telemetry forensics prototype for renewable-energy microgrids. It ingests simulated smart-inverter and controller telemetry, detects False Data Injection Attacks (FDIAs) and ephemeral sabotage patterns without relying on VM/disk snapshots, attributes anomalies with an empirical Anomaly Risk Score (0–100) and deterministic physics rules, and preserves evidence in a cryptographically tamper-evident chain (SHA-256 Merkle tree + hash map index) stored in a WORM evidence vault.

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Sim["1. Microgrid Simulation Layer"]
        A["pandapower IEEE 14-Bus Model (PV Inverters, BESS, DERs)"] --> B["Telemetry Generator (V, I, f, PF, P, Q)"]
        B --> C["FDIA Injector (Sub-threshold Ramp, Power Scaling, Constant Bias, Pulse)"]
    end

    subgraph Ingest["2. Ingestion & Snapshotless State Capture"]
        C --> D["FastAPI Ingestion Endpoint (/api/v1/telemetry)"]
        D --> E["Snapshotless State Capture (Execution Metadata & Hashes)"]
        E --> F["Async Event Bus (Fan-out Queue / EventBridge Adapter)"]
    end

    subgraph Process["3. Processing & Attribution Layer"]
        F --> G["Telemetry Store (Rolling In-Memory Window + SQLite Persistence)"]
        F --> H["Attribution Engine"]
        H --> I["Fast-Path Physics Rules (ANSI C84.1, IEEE 1547, RoCoF)"]
        H --> J["ML Classifier (Isolation Forest Spatial Anomaly Risk)"]
        I & J --> K["Decision Policy Engine"]
        K -->|">85% Risk or CRITICAL"| L1["AUTO_ISOLATE (Auto-alert + Isolate Recommendation)"]
        K -->|"40-85% Risk or WARNING"| L2["HUMAN_REVIEW (Flagged for SOC Operator)"]
        K -->|"<40% Risk & NOMINAL"| L3["LOG_ONLY (Audit Trail)"]
    end

    subgraph Forensics["4. Forensic Preservation Layer"]
        L1 & L2 --> M["Evidence Chain Sealer"]
        M --> N["SHA-256 Binary Merkle Tree + Hash Map Index"]
        N --> O["Immutable Evidence Store (WORM S3 / Local Vault)"]
        O --> P["Independent CLI Verification Tool (verify_cli.py)"]
    end

    subgraph Presentation["5. Presentation & SOC Dashboard"]
        G & K & O --> Q["FastAPI Operations Gateway (dashboard_api.py)"]
        Q --> R["React 18 + Vite SOC Dashboard (Topology, Waveforms, Alerts, Merkle Viewer, Verifier)"]
    end
```

---

## 2. Key Capabilities & Engineering Principles

### A. Snapshotless State Capture
Traditional forensics relies on freezing virtual machines or taking multi-gigabyte disk snapshots, causing intolerable service interruption on physical power grid operations. This prototype implements **snapshotless state capture**:
- Ingestion metadata is stamped on every event: execution duration (`duration_ms`), memory delta (`memory_mb`), caller identity (`caller_id`), and cryptographic SHA-256 input hash.
- In-memory rolling ring buffers (last 100 samples per node) provide instant state context without disk snapshotting.

### B. Phase 0 Risk-Reduction Gatekeeper Findings & Anomaly Score
- During Phase 0 feasibility testing, the unsupervised Isolation Forest was evaluated against a **held-out "cold" attack** (Subtle Constant Additive Voltage Bias $+0.025\text{ p.u.}$) that was never seen during tuning.
- **Empirical Anomaly Risk Score Caveat**: The score $(0–100)$ is an empirical tree-depth isolation heuristic, **not a statistically calibrated Bayesian probability**. 
- **Physical Rule Engine Priority**: As established in the gated implementation plan, the Physics Rule Engine (ANSI C84.1 Range A/B voltage tolerances, IEEE 1547 frequency limits, and RoCoF) serves as the primary deterministic attribution authority, complemented by the ML anomaly score.

### C. Cryptographic Tamper-Evident Chain & WORM Vault
- **SHA-256 Merkle Tree**: Every telemetry event and execution metadata record is deterministically hashed using canonical JSON serialization (RFC 6962 standard).
- **Inclusion Proofs**: For flagged incidents, $O(\log N)$ audit paths prove record inclusion without requiring the entire dataset.
- **WORM Immutability**: Sealed evidence bundles are stored in an immutable vault simulating AWS S3 Object Lock in Compliance Mode. Any mutation attempt triggers `ImmutabilityViolationError`.
- **Independent Verification Tool**: Standalone CLI utility (`forensics/verify_cli.py`) allows third-party auditors to recompute the root hash and verify proofs offline.

---

## 3. Repository Structure

```
.
├── requirements.txt              # Pinned Python dependencies
├── docker-compose.yml            # Multi-container orchestration (LocalStack, Backend, Frontend)
├── .env.example                  # Environment variable configuration template
├── .github/workflows/ci.yml      # CI workflow for linting, testing, and frontend build
├── simulation/                   # Microgrid simulation & FDIA injection
│   ├── grid_model.py             # IEEE 14-bus renewable microgrid (PV, BESS, slack)
│   ├── telemetry_generator.py    # Time-series telemetry with Gaussian noise
│   └── fdia_injector.py          # Defensible sabotage vectors (ramp, scaling, bias, pulse)
├── ingestion/                    # Telemetry ingestion & snapshotless metadata
│   ├── schemas.py                # Pydantic schemas for telemetry, metadata, and alerts
│   ├── event_bus.py              # Async fan-out event bus & EventBridge adapter
│   └── api.py                    # FastAPI ingestion endpoints
├── storage/                      # Dual-tier persistence
│   ├── telemetry_store.py        # In-memory rolling ring buffer + SQLite
│   └── evidence_store.py         # WORM vault with simulated S3 Object Lock
├── attribution/                  # Physical rules & ML anomaly detection
│   ├── rule_engine.py            # ANSI C84.1, IEEE 1547, RoCoF, power conservation
│   ├── ml_classifier.py          # Pure-NumPy Isolation Forest & decision policy
│   ├── train_model.py            # Baseline training & model serialization
│   └── models/                   # Serialized model weights (isolation_forest.pkl)
├── forensics/                    # Cryptographic preservation & verification
│   ├── merkle_tree.py            # Binary SHA-256 Merkle tree & proof generator
│   ├── hash_map_index.py         # O(1) hash map indexing for fast forensic lookups
│   ├── evidence_chain.py         # Evidence bundle sealer and independent verifier
│   └── verify_cli.py             # Standalone auditor verification CLI tool
├── auth/                         # Authentication & RBAC
│   └── jwt_auth.py               # JWT tokens, password hashing, inverter API keys
├── dashboard/                    # SOC Operations Dashboard
│   ├── backend/
│   │   └── dashboard_api.py      # Unified FastAPI operations & WebSocket gateway
│   └── frontend/                 # React 18 + Vite frontend
│       ├── src/components/       # Topology, Charts, Alerts, Merkle, Vault
│       └── src/pages/            # Dashboard, Forensics, Simulation
├── infra/                        # Cloud Infrastructure as Code
│   ├── template.yaml             # AWS SAM template (Lambda, DynamoDB, S3, EventBridge)
│   └── localstack/init-aws.sh    # LocalStack initialization script
└── tests/                        # Comprehensive test suite
    ├── test_simulation.py
    ├── test_ingestion.py
    ├── test_attribution.py
    ├── test_forensics.py
    ├── test_auth.py
    └── test_dashboard.py
```

---

## 4. Quick Start & Execution

### 1. Set Up Python Environment
```powershell
# Create Python 3.11 virtual environment using uv or python
uv venv .venv --python 3.11
.venv\Scripts\activate
uv pip install -r requirements.txt
```

### 2. Run Test Suite
```powershell
.venv\Scripts\python.exe -m pytest tests/ -v
```

### 3. Launch the Backend API & SOC Console
```powershell
.venv\Scripts\python.exe -m uvicorn dashboard.backend.dashboard_api:app --host 0.0.0.0 --port 8000 --reload
```
- **FastAPI Operations API**: `http://localhost:8000/docs`
- **React SOC Dashboard**: `http://localhost:8000/` (served directly via FastAPI static mount)

### 4. Optional: Run Frontend in Vite Dev Server
```powershell
cd dashboard/frontend
npm install
npm run dev
```
Dashboard dev server will start at `http://localhost:3000`.

### 5. Verify an Evidence Bundle Independently
```powershell
.venv\Scripts\python.exe -m forensics.verify_cli --bundle data/evidence_vault/bundle_xxx.json
```
