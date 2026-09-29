"""
Microgrid Physical Grid Model
=============================
Configures an IEEE 14-bus renewable-energy microgrid model using pandapower.
Includes distributed energy resources (DERs):
  - Bus 1 (index 0): Slack Bus / External Utility Grid Intertie
  - Bus 2, 3, 6, 8 (indices 1, 2, 5, 7): Smart Solar PV Inverters
  - Bus 4 (index 3): Battery Energy Storage System (BESS)
  - Remaining buses: Residential, commercial, and industrial load centers
"""

from typing import Dict, Any, Tuple
import pandapower as pp
import pandapower.networks as pn
import pandas as pd
import numpy as np


class MicrogridModel:
    """
    IEEE 14-bus microgrid model with renewable generation and AC power flow solver.
    """
    def __init__(self):
        self.net = self._create_grid()
        self.der_buses = {
            "PV_1": 1,    # Bus 2
            "PV_2": 2,    # Bus 3
            "PV_3": 5,    # Bus 6
            "PV_4": 7,    # Bus 8
            "BESS_1": 3   # Bus 4
        }
        self.base_loads_p = self.net.load.p_mw.copy()
        self.base_loads_q = self.net.load.q_mvar.copy()

    def _create_grid(self) -> pp.pandapowerNet:
        """Initializes standard IEEE 14-bus network and marks DER locations."""
        net = pn.case14()
        # Ensure voltage angle calculation is supported
        return net

    def get_topology(self) -> Dict[str, Any]:
        """Returns microgrid topology metadata for dashboard and attribution."""
        buses = []
        for b_idx in self.net.bus.index:
            bus_type = "LOAD"
            if b_idx == 0:
                bus_type = "SLACK_GRID_INTERTIE"
            elif b_idx in [1, 2, 5, 7]:
                bus_type = "PV_INVERTER"
            elif b_idx == 3:
                bus_type = "BESS"

            buses.append({
                "bus_id": int(b_idx),
                "name": f"Bus-{b_idx + 1}",
                "vn_kv": float(self.net.bus.at[b_idx, "vn_kv"]),
                "type": bus_type
            })

        lines = []
        for l_idx in self.net.line.iterrows():
            idx, row = l_idx
            lines.append({
                "line_id": int(idx),
                "from_bus": int(row["from_bus"]),
                "to_bus": int(row["to_bus"]),
                "length_km": float(row.get("length_km", 1.0)),
                "r_ohm_per_km": float(row["r_ohm_per_km"]),
                "x_ohm_per_km": float(row["x_ohm_per_km"])
            })

        return {"buses": buses, "lines": lines}

    def solve_power_flow(self, solar_factor: float = 1.0, load_scale: float = 1.0) -> Tuple[bool, pd.DataFrame]:
        """
        Executes AC power flow with solar irradiance scaling and dynamic load perturbations.
        Returns (converged, res_bus).
        """
        # 1. Scale loads
        self.net.load.p_mw = self.base_loads_p * load_scale
        self.net.load.q_mvar = self.base_loads_q * load_scale

        # 2. Scale PV generation
        if len(self.net.gen) > 0:
            self.net.gen.p_mw = self.net.gen.p_mw * max(0.05, solar_factor)

        try:
            pp.runpp(self.net, numba=False, enforce_q_lims=False, calculate_voltage_angles=True)
            return True, self.net.res_bus.copy()
        except Exception:
            return False, pd.DataFrame()
