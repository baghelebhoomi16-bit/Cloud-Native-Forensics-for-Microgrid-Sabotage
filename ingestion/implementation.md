# Ingestion Layer Implementation Details

## Event-Driven Architecture
The ingestion API decouples incoming HTTP requests from downstream persistence and ML attribution via an asynchronous fan-out event bus (`LocalAsyncEventBus`). 

```mermaid
sequenceDiagram
    participant Inverter as Smart Inverter
    participant API as Ingestion API (FastAPI)
    participant Bus as Async Event Bus
    participant Store as Telemetry Store
    participant Engine as Attribution Engine

    Inverter->>API: POST /api/v1/telemetry
    Note over API: Capture execution metadata<br/>(duration, memory, input hash)
    API->>Bus: publish(IngestedTelemetryEvent)
    API-->>Inverter: 200 OK (event_id, record_hash)
    par Fan-Out Dispatch
        Bus->>Store: persist() [Rolling buffer + SQLite]
        Bus->>Engine: evaluate() [Rules + Anomaly Risk]
    end
```

## Schema Validation
All payloads are strictly validated against `ingestion/schemas.py`:
- Out-of-range sensor readings are validated.
- Deterministic canonical serialization (`separators=(',', ':')` with sorted keys) ensures identical JSON serialization across platforms.
