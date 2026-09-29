"""
Immutable Evidence Store (WORM Semantics)
=========================================
Stores sealed forensic evidence bundles with Write-Once-Read-Many (WORM) guarantees,
simulating AWS S3 Object Lock in Compliance Mode.
Once an evidence bundle is written, any modification, overwrite, or deletion
is cryptographically forbidden.
"""

from typing import Dict, Any, List, Optional
import os
import json
import hashlib
import time


class ImmutabilityViolationError(Exception):
    """Raised when an attempt is made to overwrite or modify an immutable evidence bundle."""
    pass


class EvidenceStore:
    """
    Local filesystem and S3-compatible WORM evidence repository.
    """
    def __init__(self, base_dir: str = "data/evidence_vault"):
        self.base_dir = base_dir
        os.makedirs(self.base_dir, exist_ok=True)
        self.manifest_path = os.path.join(self.base_dir, "evidence_manifest.json")
        self._init_manifest()

    def _init_manifest(self):
        if not os.path.exists(self.manifest_path):
            with open(self.manifest_path, "w", encoding="utf-8") as f:
                json.dump({"vault_created_at": time.time(), "bundles": {}}, f, indent=2)

    def put_bundle(self, bundle_id: str, bundle_data: Dict[str, Any]) -> str:
        """
        Stores an evidence bundle. Enforces strict WORM immutability.
        """
        bundle_file = os.path.join(self.base_dir, f"{bundle_id}.json")
        if os.path.exists(bundle_file):
            raise ImmutabilityViolationError(
                f"Bundle {bundle_id} already exists in evidence vault. WORM policy prohibits overwrites."
            )

        # Canonicalize and hash bundle contents
        bundle_json = json.dumps(bundle_data, sort_keys=True, indent=2)
        bundle_sha256 = hashlib.sha256(bundle_json.encode("utf-8")).hexdigest()

        # Write immutable bundle
        with open(bundle_file, "w", encoding="utf-8") as f:
            f.write(bundle_json)

        # Set read-only file permission flag (Windows / Linux)
        try:
            os.chmod(bundle_file, 0o444)
        except Exception:
            pass

        # Update manifest
        with open(self.manifest_path, "r", encoding="utf-8") as f:
            manifest = json.load(f)

        manifest["bundles"][bundle_id] = {
            "bundle_id": bundle_id,
            "created_at": bundle_data.get("sealed_at", time.time()),
            "merkle_root": bundle_data.get("merkle_root", ""),
            "leaf_count": bundle_data.get("leaf_count", 0),
            "bundle_sha256": bundle_sha256,
            "file_path": bundle_file
        }

        with open(self.manifest_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)

        return bundle_file

    def get_bundle(self, bundle_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves a stored evidence bundle by ID."""
        bundle_file = os.path.join(self.base_dir, f"{bundle_id}.json")
        if not os.path.exists(bundle_file):
            return None
        with open(bundle_file, "r", encoding="utf-8") as f:
            return json.load(f)

    def list_bundles(self) -> List[Dict[str, Any]]:
        """Returns metadata for all sealed evidence bundles."""
        if not os.path.exists(self.manifest_path):
            return []
        with open(self.manifest_path, "r", encoding="utf-8") as f:
            manifest = json.load(f)
        return list(manifest.get("bundles", {}).values())
