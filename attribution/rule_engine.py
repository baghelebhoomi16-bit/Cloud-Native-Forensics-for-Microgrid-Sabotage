"""
Physics-Based Rule Engine (Fast Path)
=====================================
Deterministic physical rule verification for microgrid smart-inverter telemetry:
  1. ANSI C84.1 Voltage Tolerances:
     - Range A (Normal): [0.95, 1.05] p.u.
     - Range B (Contingency): [0.90, 1.06] p.u.
     - Out of Band (Critical Violation): < 0.90 or > 1.06 p.u.
  2. IEEE 1547 Frequency Limits:
     - Under-frequency trip: < 59.50 Hz
     - Over-frequency trip:  > 60.50 Hz
  3. Rate of Change of Frequency (RoCoF):
     - |df/dt| > 0.5 Hz/s (indicates dynamic instability or synthetic pulse glitch)
  4. Apparent Power Conservation:
     - |S_apparent - sqrt(P^2 + Q^2)| > tolerance
     - Power Factor bound [0.0, 1.0]
"""

from typing import Dict, Any, List, Tuple
import numpy as np


class RuleEngine:
    """
    Deterministic physics checks executed on every incoming telemetry packet.
    """
    def __init__(self):
        # ANSI C84.1 Thresholds (p.u.)
        self.v_range_a_min = 0.95
        self.v_range_a_max = 1.05
        self.v_range_b_min = 0.90
        self.v_range_b_max = 1.06

        # IEEE 1547 Frequency Thresholds (Hz)
        self.f_min = 59.50
        self.f_max = 60.50

        # RoCoF Limit (Hz/s)
        self.rocof_max = 0.50

        # Memory for previous frequency readings per node for RoCoF
        self.prev_freq: Dict[str, Tuple[float, float]] = {}  # {node_id: (freq, timestamp)}

    def evaluate(self, record: Dict[str, Any]) -> Dict[str, Any]:
        """
        Evaluates a telemetry record against physical power grid laws.
        Returns:
          {
            "has_violation": bool,
            "severity": "CRITICAL" | "WARNING" | "NOMINAL",
            "violations": List[str],
            "details": Dict[str, Any]
          }
        """
        node_id = record.get("node_id", "unknown")
        v_pu = float(record.get("voltage_pu", 1.0))
        freq = float(record.get("frequency_hz", 60.0))
        p_kw = float(record.get("active_power_kw", 0.0))
        q_kvar = float(record.get("reactive_power_kvar", 0.0))
        s_kva = float(record.get("apparent_power_kva", 0.0))
        pf = float(record.get("power_factor", 1.0))
        ts = float(record.get("timestamp", 0.0))

        violations = []
        severity = "NOMINAL"

        # 1. Voltage Boundary Checks (ANSI C84.1)
        if v_pu < self.v_range_b_min:
            violations.append(f"ANSI C84.1 CRITICAL: Extreme Under-Voltage ({v_pu:.4f} p.u. < 0.90)")
            severity = "CRITICAL"
        elif v_pu > self.v_range_b_max:
            violations.append(f"ANSI C84.1 CRITICAL: Extreme Over-Voltage ({v_pu:.4f} p.u. > 1.06)")
            severity = "CRITICAL"
        elif v_pu < self.v_range_a_min:
            violations.append(f"ANSI C84.1 WARNING: Range B Low Voltage ({v_pu:.4f} p.u. < 0.95)")
            if severity != "CRITICAL":
                severity = "WARNING"
        elif v_pu > self.v_range_a_max:
            violations.append(f"ANSI C84.1 WARNING: Range B High Voltage ({v_pu:.4f} p.u. > 1.05)")
            if severity != "CRITICAL":
                severity = "WARNING"

        # 2. Frequency Boundary Checks (IEEE 1547)
        if freq < self.f_min:
            violations.append(f"IEEE 1547 CRITICAL: Under-Frequency Trip ({freq:.2f} Hz < 59.50 Hz)")
            severity = "CRITICAL"
        elif freq > self.f_max:
            violations.append(f"IEEE 1547 CRITICAL: Over-Frequency Trip ({freq:.2f} Hz > 60.50 Hz)")
            severity = "CRITICAL"

        # 3. RoCoF Calculation
        rocof = 0.0
        if node_id in self.prev_freq:
            prev_f, prev_t = self.prev_freq[node_id]
            dt = max(0.01, ts - prev_t)
            rocof = abs(freq - prev_f) / dt
            if rocof > self.rocof_max:
                violations.append(f"GRID DYNAMICS WARNING: High RoCoF ({rocof:.2f} Hz/s > 0.50 Hz/s)")
                if severity != "CRITICAL":
                    severity = "WARNING"
        self.prev_freq[node_id] = (freq, ts)

        # 4. Apparent Power Conservation check: S = sqrt(P^2 + Q^2)
        s_expected = float(np.sqrt(p_kw**2 + q_kvar**2))
        power_diff = abs(s_kva - s_expected)
        if s_expected > 1.0 and (power_diff / s_expected) > 0.15:
            violations.append(f"PHYSICS VIOLATION: Apparent power mismatch ({s_kva:.1f} kVA vs expected {s_expected:.1f} kVA)")
            if severity != "CRITICAL":
                severity = "WARNING"

        # 5. Power factor range check
        if pf < 0.0 or pf > 1.001:
            violations.append(f"SENSOR ANOMALY: Invalid power factor ({pf:.4f})")
            if severity != "CRITICAL":
                severity = "WARNING"

        return {
            "has_violation": len(violations) > 0,
            "severity": severity,
            "violations": violations,
            "details": {
                "voltage_pu": v_pu,
                "frequency_hz": freq,
                "rocof_hz_per_sec": round(rocof, 3),
                "apparent_power_mismatch_kva": round(power_diff, 2)
            }
        }
