# SOC Dashboard Architecture & Implementation

## Architecture
```mermaid
graph TD
    UI[React SOC Frontend] <-->|REST & Polling| API[FastAPI Operations Gateway]
    API <--> Store[Telemetry Store & Rolling Buffer]
    API <--> Engine[Attribution Engine & Policy]
    API <--> Vault[WORM Evidence Store & Merkle Sealer]
    API <--> Sim[Microgrid Model & FDIA Injector]
```

## Security & Access Roles
- `operator`: Full live visibility, alert triage, one-click node isolation remediation.
- `auditor`: Evidence bundle download, cryptographic Merkle verification.
- `admin`: All permissions + live attack injection studio.
