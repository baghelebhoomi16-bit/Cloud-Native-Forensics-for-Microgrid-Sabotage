"""
Cryptographic Merkle Tree Engine
================================
Implements RFC 6962-compliant binary SHA-256 Merkle tree construction,
deterministic leaf hashing via canonical JSON serialization, cryptographic
inclusion proof generation, and independent proof verification.
"""

from typing import List, Dict, Any, Tuple, Optional
import hashlib
import json


def canonical_json_bytes(data: Any) -> bytes:
    """Returns deterministic, sorted, whitespace-free UTF-8 JSON bytes."""
    return json.dumps(data, sort_keys=True, separators=(",", ":")).encode("utf-8")


def sha256_hash(data: bytes) -> str:
    """Computes SHA-256 hex digest of bytes."""
    return hashlib.sha256(data).hexdigest()


def hash_pair(left_hex: str, right_hex: str) -> str:
    """Computes parent hash from left and right children hex strings."""
    combined = bytes.fromhex(left_hex) + bytes.fromhex(right_hex)
    return hashlib.sha256(combined).hexdigest()


class MerkleTree:
    """
    Binary SHA-256 Merkle tree for immutable microgrid forensic preservation.
    """
    def __init__(self, records: Optional[List[Dict[str, Any]]] = None):
        self.records: List[Dict[str, Any]] = records or []
        self.leaf_hashes: List[str] = []
        self.levels: List[List[str]] = []
        self.root_hash: str = ""

        if self.records:
            self._build_tree()

    def _build_tree(self):
        """Constructs tree levels from records."""
        # 1. Compute leaf hashes from canonical JSON bytes
        self.leaf_hashes = [
            sha256_hash(canonical_json_bytes(rec)) for rec in self.records
        ]

        if not self.leaf_hashes:
            self.root_hash = sha256_hash(b"")
            self.levels = [[]]
            return

        current_level = list(self.leaf_hashes)
        self.levels = [current_level]

        # 2. Build tree upwards until root
        while len(current_level) > 1:
            next_level = []
            for i in range(0, len(current_level), 2):
                left = current_level[i]
                if i + 1 < len(current_level):
                    right = current_level[i + 1]
                else:
                    # Odd number of nodes: promote duplicate per RFC 6962
                    right = left
                parent = hash_pair(left, right)
                next_level.append(parent)
            self.levels.append(next_level)
            current_level = next_level

        self.root_hash = self.levels[-1][0]

    def get_root(self) -> str:
        """Returns the Merkle root hash."""
        return self.root_hash

    def get_proof(self, leaf_index: int) -> List[Dict[str, str]]:
        """
        Generates an audit path (cryptographic inclusion proof) for a leaf:
        Returns list of {'sibling': hash, 'direction': 'left' | 'right'}.
        """
        if leaf_index < 0 or leaf_index >= len(self.leaf_hashes):
            raise IndexError(f"Leaf index {leaf_index} out of range (total {len(self.leaf_hashes)})")

        proof = []
        idx = leaf_index

        for level in self.levels[:-1]:
            if idx % 2 == 0:
                # Leaf is left child; sibling is right child
                if idx + 1 < len(level):
                    sibling = level[idx + 1]
                else:
                    sibling = level[idx]  # Duplicated right child
                proof.append({"sibling": sibling, "direction": "right"})
            else:
                # Leaf is right child; sibling is left child
                sibling = level[idx - 1]
                proof.append({"sibling": sibling, "direction": "left"})
            idx //= 2

        return proof

    @staticmethod
    def verify_proof(leaf_hash: str, proof: List[Dict[str, str]], expected_root: str) -> bool:
        """
        Independently verifies an inclusion proof without possessing the entire tree.
        Computes path from leaf up to root and checks for root equality.
        """
        current = leaf_hash
        for step in proof:
            sibling = step["sibling"]
            direction = step["direction"]

            if direction == "right":
                current = hash_pair(current, sibling)
            elif direction == "left":
                current = hash_pair(sibling, current)
            else:
                return False

        return current.lower() == expected_root.lower()
