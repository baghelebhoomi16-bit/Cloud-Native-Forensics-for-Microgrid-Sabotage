"""
Generate 16-Leaf Valid and Tampered Evidence Bundles
===================================================
Produces:
  - data/evidence_vault/bundle_multi_leaf_16.json (16 leaves, valid Merkle tree with siblings and inclusion proofs)
  - data/evidence_vault/bundle_multi_leaf_16_tampered.json (Record 5 modified by 0.0001 pu)
"""

import sys
import os
import json

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from simulation.grid_model import MicrogridModel
from simulation.telemetry_generator import TelemetryGenerator
from forensics.evidence_chain import EvidenceChainManager


def generate_bundles():
    model = MicrogridModel()
    gen = TelemetryGenerator(model=model, noise_level=1.0, seed=42)

    records = []
    for _ in range(16):
        step = gen.generate_step()
        r = [x for x in step if x["node_id"] == "node_3"][0]
        records.append(r)

    mgr = EvidenceChainManager()
    bundle = mgr.seal_incident_window(
        records=records,
        target_node="node_3",
        incident_type="VOLTAGE_DEVIATION_SUBTHRESHOLD",
        flagged_indices=[4, 8, 12]
    )

    valid_path = "data/evidence_vault/bundle_multi_leaf_16.json"
    with open(valid_path, "w", encoding="utf-8") as f:
        json.dump(bundle, f, indent=2)
    print(f"[+] Created valid bundle: {valid_path} (Leaf count: {bundle['leaf_count']})")
    print(f"    Merkle Root: {bundle['merkle_root']}")

    # Create tampered copy
    tampered = json.loads(json.dumps(bundle))
    target_idx = 5
    old_v = tampered["records"][target_idx]["voltage_pu"]
    new_v = round(old_v + 0.0001, 5)
    tampered["records"][target_idx]["voltage_pu"] = new_v

    tampered_path = "data/evidence_vault/bundle_multi_leaf_16_tampered.json"
    with open(tampered_path, "w", encoding="utf-8") as f:
        json.dump(tampered, f, indent=2)
    print(f"[+] Created tampered bundle: {tampered_path}")
    print(f"    Tampered record {target_idx}: voltage_pu {old_v} -> {new_v}")


if __name__ == "__main__":
    generate_bundles()
