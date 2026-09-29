"""
Telemetry Store with Rolling Window & Snapshotless State Buffer
===============================================================
Maintains:
  1. A rolling in-memory ring buffer (last 100 samples per node) for instant
     snapshotless forensic context retrieval during an alert.
  2. Persistent SQLite database for historical time-series queries.
"""

from typing import Dict, Any, List, Optional
from collections import deque
import sqlite3
import json
import time
import os
import threading


class TelemetryStore:
    """
    Dual-layer storage: rolling ring buffer + thread-safe SQLite persistence.
    """
    def __init__(self, db_path: str = "data/telemetry.db", window_size: int = 100):
        self.db_path = db_path
        self.window_size = window_size
        self._lock = threading.Lock()
        
        # In-memory rolling ring buffer by node_id
        # { "node_1": deque(maxlen=100), ... }
        self.rolling_buffers: Dict[str, deque] = {}

        if db_path != ":memory:":
            os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
        self._init_db()

    def _init_db(self):
        with self._lock:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS telemetry_events (
                    event_id TEXT PRIMARY KEY,
                    node_id TEXT,
                    bus_id INTEGER,
                    timestamp REAL,
                    step INTEGER,
                    voltage_pu REAL,
                    frequency_hz REAL,
                    active_power_kw REAL,
                    reactive_power_kvar REAL,
                    apparent_power_kva REAL,
                    power_factor REAL,
                    current_a REAL,
                    is_attack INTEGER,
                    attack_type TEXT,
                    record_hash TEXT,
                    execution_duration_ms REAL,
                    raw_json TEXT
                )
            """)
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_node_ts ON telemetry_events (node_id, timestamp)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_ts ON telemetry_events (timestamp)")
            conn.commit()
            conn.close()

    def persist(self, event_data: Dict[str, Any]):
        """Persists ingested event into rolling memory buffer and SQLite."""
        event_id = event_data["event_id"]
        rec = event_data["record"]
        meta = event_data["metadata"]
        node_id = rec["node_id"]
        ts = rec["timestamp"]

        # 1. Update in-memory rolling buffer
        with self._lock:
            if node_id not in self.rolling_buffers:
                self.rolling_buffers[node_id] = deque(maxlen=self.window_size)
            self.rolling_buffers[node_id].append(event_data)

            # 2. Insert into SQLite
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO telemetry_events VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
            """, (
                event_id,
                node_id,
                rec["bus_id"],
                ts,
                rec["step"],
                rec["voltage_pu"],
                rec["frequency_hz"],
                rec["active_power_kw"],
                rec["reactive_power_kvar"],
                rec["apparent_power_kva"],
                rec["power_factor"],
                rec["current_a"],
                rec["is_attack"],
                rec["attack_type"],
                event_data["record_hash_sha256"],
                meta["duration_ms"],
                json.dumps(event_data)
            ))
            conn.commit()
            conn.close()

    def get_rolling_window(self, node_id: str, count: int = 50) -> List[Dict[str, Any]]:
        """Returns the in-memory rolling window for a node without hitting disk."""
        with self._lock:
            if node_id in self.rolling_buffers:
                items = list(self.rolling_buffers[node_id])
                return items[-count:]
            return []

    def get_all_latest(self) -> Dict[str, Dict[str, Any]]:
        """Returns the latest telemetry event for each node."""
        with self._lock:
            latest = {}
            for node_id, buf in self.rolling_buffers.items():
                if buf:
                    latest[node_id] = buf[-1]
            return latest

    def query_range(self, start_ts: float, end_ts: float, node_id: Optional[str] = None) -> List[Dict[str, Any]]:
        """Queries historical records from SQLite."""
        with self._lock:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            if node_id:
                cursor.execute("""
                    SELECT raw_json FROM telemetry_events
                    WHERE node_id = ? AND timestamp >= ? AND timestamp <= ?
                    ORDER BY timestamp ASC
                """, (node_id, start_ts, end_ts))
            else:
                cursor.execute("""
                    SELECT raw_json FROM telemetry_events
                    WHERE timestamp >= ? AND timestamp <= ?
                    ORDER BY timestamp ASC
                """, (start_ts, end_ts))
            rows = cursor.fetchall()
            conn.close()
            return [json.loads(r[0]) for r in rows]
