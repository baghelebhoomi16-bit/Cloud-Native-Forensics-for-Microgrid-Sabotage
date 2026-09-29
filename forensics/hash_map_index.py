"""
Forensic Hash Map Index
=======================
Maintains an O(1) hash map index for instantaneous record retrieval by:
  - Cryptographic record SHA-256 hash
  - Event ID
  - Node ID and Timestamp
Enables auditors and SOC operators to locate any specific telemetry record
and its Merkle inclusion proof in constant time.
"""

from typing import Dict, Any, Optional, List


class HashMapIndex:
    """
    O(1) in-memory index for fast forensic provenance lookups.
    """
    def __init__(self):
        # Index: record_hash -> {bundle_id, leaf_index, event_id, timestamp, node_id}
        self.by_hash: Dict[str, Dict[str, Any]] = {}
        # Index: event_id -> record_hash
        self.by_event_id: Dict[str, str] = {}
        # Index: node_id -> list of record_hashes
        self.by_node: Dict[str, List[str]] = {}

    def index_bundle(self, bundle_id: str, records: List[Dict[str, Any]], leaf_hashes: List[str]):
        """Indexes all records within a sealed Merkle bundle."""
        for idx, (rec, l_hash) in enumerate(zip(records, leaf_hashes)):
            # Look for event_id in wrapped event or inner record
            event_id = rec.get("event_id", rec.get("record", {}).get("node_id", f"leaf_{idx}"))
            inner_rec = rec.get("record", rec)
            node_id = inner_rec.get("node_id", "unknown")
            ts = inner_rec.get("timestamp", 0.0)

            entry = {
                "bundle_id": bundle_id,
                "leaf_index": idx,
                "event_id": event_id,
                "timestamp": ts,
                "node_id": node_id,
                "leaf_hash": l_hash
            }

            self.by_hash[l_hash] = entry
            self.by_event_id[event_id] = l_hash
            if node_id not in self.by_node:
                self.by_node[node_id] = []
            self.by_node[node_id].append(l_hash)

    def lookup_hash(self, record_hash: str) -> Optional[Dict[str, Any]]:
        """O(1) lookup of forensic bundle metadata by record hash."""
        return self.by_hash.get(record_hash)

    def lookup_event(self, event_id: str) -> Optional[Dict[str, Any]]:
        """O(1) lookup by event ID."""
        h = self.by_event_id.get(event_id)
        if h:
            return self.by_hash.get(h)
        return None

    def get_node_hashes(self, node_id: str) -> List[str]:
        """Returns all indexed record hashes for a specific microgrid node."""
        return self.by_node.get(node_id, [])
