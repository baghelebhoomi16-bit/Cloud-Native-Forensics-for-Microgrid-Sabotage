# Storage Layer

## Overview
This module handles dual-tier storage for microgrid telemetry and tamper-resistant evidence preservation:
1. **Telemetry Store (`telemetry_store.py`)**:
   - In-memory rolling ring buffer (`collections.deque`, maxlen=100) per node for zero-latency context retrieval.
   - SQLite persistence layer for historical queries.
2. **Evidence Store (`evidence_store.py`)**:
   - Write-Once-Read-Many (WORM) storage simulating AWS S3 Object Lock in Compliance Mode.
   - Enforces cryptographic immutability on sealed evidence bundles.
