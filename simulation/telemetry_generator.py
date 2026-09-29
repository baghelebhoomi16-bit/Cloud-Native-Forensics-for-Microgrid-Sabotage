"""
Microgrid Telemetry Generator
=============================
Generates real-time, high-fidelity smart inverter and controller telemetry:
  - Voltage magnitude (p.u. and kV)
  - Current magnitude (Amperes)
  - Grid frequency (Hz) with realistic microgrid inertia variations
  - Active power (kW / MW) and Reactive power (kVAR / MVAR)
  - Power factor (PF) and Phase angle (degrees)
Supports both synthetic real-time streaming and CSV replay mode.
"""

from typing import Dict, Any, List, Optional
import time
import numpy as np
import pandas as pd
from simulation.grid_model import MicrogridModel


class TelemetryGenerator:
    """
    Simulates multi-node smart inverter and substation controller telemetry.
    """
    def __init__(self, model: Optional[MicrogridModel] = None, noise_level: float = 1.0, seed: int = 42):
        self.model = model or MicrogridModel()
        self.noise_level = noise_level
        self.rng = np.random.RandomState(seed)
        self.current_step = 0

        # Sensor noise standard deviations (1.0 = standard realistic noise)
        self.sigma_v = 0.006 * noise_level    # ~0.6% voltage error
        self.sigma_f = 0.02 * noise_level     # 0.02 Hz frequency variation
        self.sigma_p = 0.012 * noise_level    # ~1.2% power measurement noise

    def generate_step(self, timestamp: Optional[float] = None) -> List[Dict[str, Any]]:
        """
        Executes one microgrid simulation step and returns telemetry records for all 14 buses.
        """
        ts = timestamp or time.time()
        t = self.current_step
        self.current_step += 1

        # Diurnal solar profile factor [0.1 to 1.0]
        solar_factor = 0.5 + 0.45 * np.sin(2 * np.pi * t / 240) + self.rng.normal(0, 0.02)
        solar_factor = max(0.05, solar_factor)

        # Stochastic load variation factor (+/- 4%)
        load_scale = 1.0 + float(self.rng.normal(0, 0.025))

        # Solve AC power flow
        converged, res_bus = self.model.solve_power_flow(solar_factor=solar_factor, load_scale=load_scale)
        if not converged:
            # Fallback nominal baseline if power flow diverges under extreme conditions
            res_bus = pd.DataFrame({
                "vm_pu": [1.0] * len(self.model.net.bus),
                "va_degree": [0.0] * len(self.model.net.bus),
                "p_mw": [0.0] * len(self.model.net.bus),
                "q_mvar": [0.0] * len(self.model.net.bus)
            })

        # Microgrid frequency (60 Hz baseline with microgrid inertia fluctuations)
        freq_base = 60.0 + 0.04 * np.sin(2 * np.pi * t / 60) + float(self.rng.normal(0, self.sigma_f))

        telemetry_records = []
        for bus_idx in self.model.net.bus.index:
            v_true = float(res_bus.vm_pu.at[bus_idx])
            va_deg = float(res_bus.va_degree.at[bus_idx])
            p_true = float(res_bus.p_mw.at[bus_idx])
            q_true = float(res_bus.q_mvar.at[bus_idx])
            vn_kv = float(self.model.net.bus.at[bus_idx, "vn_kv"])

            # Additive sensor noise
            v_meas = v_true + float(self.rng.normal(0, self.sigma_v))
            f_meas = freq_base + float(self.rng.normal(0, 0.005))
            p_meas = p_true + float(self.rng.normal(0, self.sigma_p * (abs(p_true) + 0.1)))
            q_meas = q_true + float(self.rng.normal(0, self.sigma_p * (abs(q_true) + 0.1)))

            # Electrical calculations
            s_meas = float(np.sqrt(p_meas**2 + q_meas**2))
            pf_meas = abs(p_meas) / (s_meas + 1e-6) if s_meas > 1e-4 else 1.0
            pf_meas = min(1.0, max(0.0, float(pf_meas)))

            # Inverter / Bus current estimation: I = S / (sqrt(3) * V_kv) in Amperes
            v_actual_kv = max(0.1, v_meas * vn_kv)
            i_meas = (s_meas * 1000.0) / (np.sqrt(3.0) * v_actual_kv)

            device_type = "SMART_INVERTER" if bus_idx in [1, 2, 5, 7] else (
                "BESS_CONTROLLER" if bus_idx == 3 else "GRID_RELAY"
            )

            record = {
                "step": t,
                "timestamp": ts,
                "node_id": f"node_{bus_idx + 1}",
                "bus_id": int(bus_idx),
                "device_type": device_type,
                "voltage_pu": round(float(v_meas), 5),
                "voltage_kv": round(float(v_actual_kv), 3),
                "current_a": round(float(i_meas), 3),
                "frequency_hz": round(float(f_meas), 4),
                "active_power_kw": round(float(p_meas * 1000.0), 2),
                "reactive_power_kvar": round(float(q_meas * 1000.0), 2),
                "apparent_power_kva": round(float(s_meas * 1000.0), 2),
                "power_factor": round(float(pf_meas), 4),
                "phase_angle_deg": round(float(va_deg), 2),
                "is_attack": 0,
                "attack_type": "none"
            }
            telemetry_records.append(record)

        return telemetry_records

    def replay_dataset(self, csv_path: str, chunk_size: int = 14) -> List[Dict[str, Any]]:
        """
        Replays external public smart-grid FDIA datasets (e.g. Oak Ridge / Mississippi State).
        Yields chunked telemetry events.
        """
        df = pd.read_csv(csv_path)
        records = df.to_dict(orient="records")
        return records
