"""
FDIA & Ephemeral Sabotage Injector
==================================
Implements defensible smart-inverter False Data Injection Attacks (FDIAs)
and ephemeral sabotage patterns:
  1. RAMP_SUBTHRESHOLD: Sub-threshold creeping drift (evades single-point trip limits)
  2. POWER_SCALING: Active/reactive power scaling (spoofs inverter dispatch / curtailment)
  3. CONSTANT_BIAS: Subtle spatial voltage offset (+0.025 p.u.)
  4. EPHEMERAL_PULSE: Transient 2-3 second burst sabotage
  5. OUT_OF_BAND: Extreme voltage/frequency trip sabotage (triggers fast-path physics rules)
"""

from typing import Dict, Any, List, Optional
import time
import numpy as np


class FDIAInjector:
    """
    Manages runtime attack injection into microgrid telemetry streams.
    """
    def __init__(self):
        self.active_attacks: Dict[str, Dict[str, Any]] = {}

    def start_attack(
        self,
        attack_type: str,
        target_node: str = "node_3",
        magnitude: float = 0.025,
        duration_steps: int = 40
    ) -> str:
        """
        Activates an attack vector on a target node for a defined step duration.
        """
        attack_id = f"atk_{int(time.time() * 1000)}"
        self.active_attacks[attack_id] = {
            "attack_id": attack_id,
            "attack_type": attack_type,
            "target_node": target_node,
            "magnitude": magnitude,
            "duration_steps": duration_steps,
            "elapsed_steps": 0,
            "active": True
        }
        return attack_id

    def stop_attack(self, attack_id: str) -> bool:
        """Manually terminates an active attack."""
        if attack_id in self.active_attacks:
            self.active_attacks[attack_id]["active"] = False
            return True
        return False

    def clear_all(self):
        """Clears all ongoing attacks."""
        self.active_attacks.clear()

    def apply(self, records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Transforms telemetry records by injecting active attack perturbations.
        """
        if not self.active_attacks:
            return records

        modified_records = []
        # Prune expired attacks
        expired = []

        for record in records:
            rec = dict(record)
            node_id = rec["node_id"]

            for atk_id, atk in self.active_attacks.items():
                if not atk["active"]:
                    continue

                if atk["target_node"] == node_id:
                    atk_type = atk["attack_type"]
                    mag = atk["magnitude"]
                    step = atk["elapsed_steps"]

                    rec["is_attack"] = 1
                    rec["attack_type"] = atk_type
                    rec["attack_id"] = atk_id

                    if atk_type == "RAMP_SUBTHRESHOLD":
                        # Ramp increases gradually up to magnitude cap
                        ramp_val = min(mag, 0.0015 * step)
                        rec["voltage_pu"] = round(rec["voltage_pu"] + ramp_val, 5)
                        rec["voltage_kv"] = round(rec["voltage_kv"] * (1.0 + ramp_val), 3)

                    elif atk_type == "POWER_SCALING":
                        # Scales active power up and reactive power down
                        scale = 1.0 + mag
                        rec["active_power_kw"] = round(rec["active_power_kw"] * scale, 2)
                        rec["reactive_power_kvar"] = round(rec["reactive_power_kvar"] * (1.0 - mag * 0.5), 2)
                        # Recompute apparent power and power factor
                        p = rec["active_power_kw"]
                        q = rec["reactive_power_kvar"]
                        s = np.sqrt(p**2 + q**2)
                        rec["apparent_power_kva"] = round(float(s), 2)
                        rec["power_factor"] = round(float(abs(p) / (s + 1e-6)), 4)

                    elif atk_type == "CONSTANT_BIAS":
                        # Constant subtle spatial offset (+0.025 pu)
                        rec["voltage_pu"] = round(rec["voltage_pu"] + mag, 5)
                        rec["voltage_kv"] = round(rec["voltage_kv"] * (1.0 + mag), 3)

                    elif atk_type == "EPHEMERAL_PULSE":
                        # Square-wave pulse burst
                        if step % 6 < 3:
                            rec["frequency_hz"] = round(rec["frequency_hz"] + mag * 5.0, 4)
                            rec["voltage_pu"] = round(rec["voltage_pu"] - mag, 5)

                    elif atk_type == "OUT_OF_BAND":
                        # Extreme violation designed to trip ANSI/IEEE threshold rules
                        rec["voltage_pu"] = round(0.86, 5)  # < 0.90 pu severe under-voltage
                        rec["frequency_hz"] = round(61.2, 4) # > 60.5 Hz over-frequency trip

            modified_records.append(rec)

        # Advance elapsed steps for active attacks
        for atk_id, atk in self.active_attacks.items():
            if atk["active"]:
                atk["elapsed_steps"] += 1
                if atk["elapsed_steps"] >= atk["duration_steps"]:
                    atk["active"] = False
                    expired.append(atk_id)

        for atk_id in expired:
            del self.active_attacks[atk_id]

        return modified_records
