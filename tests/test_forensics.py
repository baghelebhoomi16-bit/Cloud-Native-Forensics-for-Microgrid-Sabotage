"""
Tests for Cryptographic Merkle Forensics and Evidence Chain
"""

import pytest
import time
import copy
from forensics.merkle_tree import MerkleTree
from forensics.hash_map_index import HashMapIndex
from forensics.evidence_chain import EvidenceChainManager
from storage.evidence_store import EvidenceStore


def test_merkle_tree_construction_and_proof():
    records = [
        {"node_id": "node_1", "voltage": 1.01, "step": i} for i in range(7)
    ]
    tree = MerkleTree(records=records)
    root = tree.get_root()
    assert len(root) == 64
    assert len(tree.leaf_hashes) == 7

    # Verify inclusion proof for each leaf
    for i in range(7):
        proof = tree.get_proof(i)
        leaf_hash = tree.leaf_hashes[i]
        assert MerkleTree.verify_proof(leaf_hash, proof, root) is True

    # Test with bad leaf hash
    assert MerkleTree.verify_proof("0" * 64, tree.get_proof(0), root) is False


def test_hash_map_index():
    index = HashMapIndex()
    records = [{"event_id": f"evt_{i}", "record": {"node_id": "node_2", "timestamp": 100.0 + i}} for i in range(5)]
    hashes = [f"hash_{i}" for i in range(5)]

    index.index_bundle("bundle_test", records, hashes)
    entry = index.lookup_hash("hash_2")
    assert entry is not None
    assert entry["leaf_index"] == 2
    assert entry["bundle_id"] == "bundle_test"

    event_entry = index.lookup_event("evt_3")
    assert event_entry is not None
    assert event_entry["leaf_hash"] == "hash_3"


def test_evidence_bundle_sealing_and_verification(tmp_path):
    vault_dir = str(tmp_path / "vault")
    store = EvidenceStore(base_dir=vault_dir)
    chain = EvidenceChainManager(evidence_store=store)

    records = [
        {"step": i, "node_id": "node_3", "voltage_pu": 1.0 + i * 0.005, "timestamp": time.time() + i}
        for i in range(12)
    ]

    bundle = chain.seal_incident_window(
        records=records,
        target_node="node_3",
        incident_type="ANSI_CRITICAL_VOLTAGE",
        flagged_indices=[11]
    )

    assert bundle["bundle_id"] in store.list_bundles()[0]["bundle_id"]

    # Verify bundle integrity
    result = EvidenceChainManager.verify_bundle(bundle)
    assert result["is_valid"] is True
    assert result["records_intact"] is True
    assert result["root_matches"] is True
    assert result["proofs_valid"] is True


def test_deliberate_tampering_detection(tmp_path):
    vault_dir = str(tmp_path / "vault_tamper")
    store = EvidenceStore(base_dir=vault_dir)
    chain = EvidenceChainManager(evidence_store=store)

    records = [
        {"step": i, "node_id": "node_3", "voltage_pu": 1.02, "timestamp": 100.0 + i}
        for i in range(8)
    ]

    bundle = chain.seal_incident_window(
        records=records,
        target_node="node_3",
        incident_type="FDIA_SABOTAGE",
        flagged_indices=[5]
    )

    # 1. Verification of pristine bundle succeeds
    assert EvidenceChainManager.verify_bundle(bundle)["is_valid"] is True

    # 2. Adversary tampers with a single record (e.g. changes voltage to hide attack)
    tampered_bundle = copy.deepcopy(bundle)
    tampered_bundle["records"][5]["voltage_pu"] = 1.00000  # Modified value!

    # Verification MUST detect the bit-level tampering
    tamper_result = EvidenceChainManager.verify_bundle(tampered_bundle)
    assert tamper_result["is_valid"] is False
    assert tamper_result["records_intact"] is False
    assert any("Bit-level tamper detected at leaf index 5" in d for d in tamper_result["details"])
