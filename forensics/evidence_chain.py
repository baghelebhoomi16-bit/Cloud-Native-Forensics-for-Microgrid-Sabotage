"""
Forensic Evidence Chain & Sealer
================================
Packages suspicious telemetry windows into immutable, cryptographically sealed
forensic evidence bundles. Reconstructs and verifies bundles without trusting
the ingestion or detection engines that produced them.
"""

from typing import Dict, Any, List, Optional
import time
import json
import hashlib

from forensics.merkle_tree import MerkleTree, canonical_json_bytes, sha256_hash
from forensics.hash_map_index import HashMapIndex
from storage.evidence_store import EvidenceStore


class EvidenceChainManager:
    """
    Coordinates Merkle tree generation, evidence bundle sealing, and verification.
    """
    def __init__(self, evidence_store: Optional[EvidenceStore] = None, index: Optional[HashMapIndex] = None):
        self.evidence_store = evidence_store or EvidenceStore()
        self.index = index or HashMapIndex()

    def seal_incident_window(
        self,
        records: List[Dict[str, Any]],
        target_node: str,
        incident_type: str,
        flagged_indices: Optional[List[int]] = None
    ) -> Dict[str, Any]:
        """
        Constructs a Merkle tree over the telemetry records in the suspicious window,
        generates inclusion proofs for flagged records, and seals the bundle into WORM storage.
        """
        if not records:
            raise ValueError("Cannot seal an empty evidence window")

        flagged = flagged_indices if flagged_indices is not None else [len(records) - 1]
        timestamp = time.time()
        bundle_id = f"bundle_{target_node}_{int(timestamp * 1000)}"

        # 1. Construct Merkle tree
        tree = MerkleTree(records=records)
        merkle_root = tree.get_root()

        # 2. Generate inclusion proofs for all flagged records
        proofs = {}
        for idx in flagged:
            if 0 <= idx < len(records):
                proofs[str(idx)] = tree.get_proof(idx)

        # 3. Create digital tamper seal over the header
        header = {
            "bundle_id": bundle_id,
            "target_node": target_node,
            "incident_type": incident_type,
            "merkle_root": merkle_root,
            "leaf_count": len(records),
            "sealed_at": timestamp
        }
        tamper_seal = sha256_hash(canonical_json_bytes(header))

        bundle = {
            "bundle_id": bundle_id,
            "target_node": target_node,
            "incident_type": incident_type,
            "sealed_at": timestamp,
            "merkle_root": merkle_root,
            "tamper_seal": tamper_seal,
            "leaf_count": len(records),
            "flagged_indices": flagged,
            "inclusion_proofs": proofs,
            "leaf_hashes": tree.leaf_hashes,
            "records": records
        }

        # 4. Store in immutable WORM vault
        self.evidence_store.put_bundle(bundle_id, bundle)

        # 5. Index in fast O(1) hash map
        self.index.index_bundle(bundle_id, records, tree.leaf_hashes)

        return bundle

    @staticmethod
    def verify_bundle(bundle: Dict[str, Any]) -> Dict[str, Any]:
        """
        Independent forensic verification algorithm:
          1. Recomputes SHA-256 leaf hash for every single raw record.
          2. Verifies leaf hashes match recorded hashes.
          3. Recomputes Merkle root and compares with bundle.merkle_root.
          4. Validates each cryptographic inclusion proof for flagged records.
          5. Verifies digital tamper seal on the bundle header.
        Detects even a single modified bit in any telemetry record.
        """
        details = []
        records = bundle.get("records", [])
        recorded_root = bundle.get("merkle_root", "")
        leaf_hashes = bundle.get("leaf_hashes", [])
        proofs = bundle.get("inclusion_proofs", {})
        tamper_seal = bundle.get("tamper_seal", "")

        # 1. Header seal verification
        header = {
            "bundle_id": bundle.get("bundle_id"),
            "target_node": bundle.get("target_node"),
            "incident_type": bundle.get("incident_type"),
            "merkle_root": recorded_root,
            "leaf_count": bundle.get("leaf_count"),
            "sealed_at": bundle.get("sealed_at")
        }
        computed_seal = sha256_hash(canonical_json_bytes(header))
        seal_valid = (computed_seal == tamper_seal)
        if not seal_valid:
            details.append("Header tamper seal mismatch! Bundle metadata has been altered.")

        # 2. Recompute leaf hashes from raw records
        computed_leaf_hashes = [
            sha256_hash(canonical_json_bytes(rec)) for rec in records
        ]

        records_intact = True
        for i, (comp, recorded) in enumerate(zip(computed_leaf_hashes, leaf_hashes)):
            if comp != recorded:
                records_intact = False
                details.append(f"Bit-level tamper detected at leaf index {i}! Hash mismatch.")

        # 3. Rebuild Merkle tree and check root
        reconstructed_tree = MerkleTree(records=records)
        reconstructed_root = reconstructed_tree.get_root()
        root_matches = (reconstructed_root == recorded_root)
        if not root_matches:
            details.append(f"Root hash mismatch! Expected {recorded_root}, got {reconstructed_root}.")

        # 4. Verify inclusion proofs
        proofs_valid = True
        for idx_str, proof in proofs.items():
            leaf_idx = int(idx_str)
            if leaf_idx < len(computed_leaf_hashes):
                l_hash = computed_leaf_hashes[leaf_idx]
                valid = MerkleTree.verify_proof(l_hash, proof, recorded_root)
                if not valid:
                    proofs_valid = False
                    details.append(f"Inclusion proof failed for flagged record index {leaf_idx}!")
            else:
                proofs_valid = False
                details.append(f"Proof index {leaf_idx} out of range!")

        overall_valid = seal_valid and records_intact and root_matches and proofs_valid

        return {
            "is_valid": overall_valid,
            "tamper_detected": not overall_valid,
            "seal_valid": seal_valid,
            "records_intact": records_intact,
            "root_matches": root_matches,
            "proofs_valid": proofs_valid,
            "leaf_count": len(records),
            "recomputed_root": reconstructed_root,
            "details": details
        }
