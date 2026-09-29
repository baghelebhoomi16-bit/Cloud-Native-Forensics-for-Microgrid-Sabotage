"""
Independent Forensic Verification CLI Tool
==========================================
Verifies the cryptographic integrity of an evidence bundle without trusting
the generator, database, or backend services.

Usage:
  python -m forensics.verify_cli --bundle path/to/bundle_xxx.json
"""

import sys
import os
import argparse
import json

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from forensics.evidence_chain import EvidenceChainManager


def main():
    parser = argparse.ArgumentParser(
        description="Independent Forensic Evidence Verifier for Microgrid Sabotage Bundles"
    )
    parser.add_argument("--bundle", required=True, help="Path to evidence bundle JSON file")
    args = parser.parse_args()

    if not os.path.exists(args.bundle):
        print(f"[!] Error: Bundle file not found at: {args.bundle}")
        sys.exit(1)

    with open(args.bundle, "r", encoding="utf-8") as f:
        bundle_data = json.load(f)

    print("=" * 70)
    print("INDEPENDENT FORENSIC EVIDENCE INTEGRITY VERIFICATION")
    print("=" * 70)
    print(f"Bundle ID:      {bundle_data.get('bundle_id')}")
    print(f"Target Node:    {bundle_data.get('target_node')}")
    print(f"Incident Type:  {bundle_data.get('incident_type')}")
    print(f"Sealed At:      {bundle_data.get('sealed_at')}")
    print(f"Leaf Count:     {bundle_data.get('leaf_count')} records")
    print(f"Recorded Root:  {bundle_data.get('merkle_root')}")
    print("-" * 70)

    result = EvidenceChainManager.verify_bundle(bundle_data)

    print("\nVerification Checklist:")
    print(f"  [1] Digital Header Seal Valid:   {'PASS' if result['seal_valid'] else 'FAIL'}")
    print(f"  [2] Bit-Level Records Intact:    {'PASS' if result['records_intact'] else 'FAIL'}")
    print(f"  [3] Recomputed Root Matches:     {'PASS' if result['root_matches'] else 'FAIL'}")
    print(f"  [4] Cryptographic Proofs Valid:  {'PASS' if result['proofs_valid'] else 'FAIL'}")
    print(f"\nRecomputed Merkle Root: {result['recomputed_root']}")

    if result["details"]:
        print("\nFindings / Anomalies:")
        for det in result["details"]:
            print(f"  [-] {det}")

    print("=" * 70)
    if result["is_valid"]:
        print(">>> VERIFICATION RESULT: [PASSED] EVIDENCE IS UNTAMPERED AND VALID")
        print("    The bundle satisfies mathematical proof of inclusion and non-repudiation.")
        print("=" * 70)
        sys.exit(0)
    else:
        print(">>> VERIFICATION RESULT: [FAILED] TAMPERING DETECTED!")
        print("    One or more records, hashes, or inclusion proofs have been altered.")
        print("=" * 70)
        sys.exit(1)


if __name__ == "__main__":
    main()
