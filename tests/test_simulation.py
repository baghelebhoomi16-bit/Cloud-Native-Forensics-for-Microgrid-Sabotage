"""
Tests for Microgrid Simulation Layer
"""

import pytest
from simulation.grid_model import MicrogridModel
from simulation.telemetry_generator import TelemetryGenerator
from simulation.fdia_injector import FDIAInjector


def test_grid_model_initialization():
    model = MicrogridModel()
    topology = model.get_topology()
    assert len(topology["buses"]) == 14
    assert len(topology["lines"]) >= 15
    assert any(b["type"] == "PV_INVERTER" for b in topology["buses"])


def test_power_flow_convergence():
    model = MicrogridModel()
    converged, res = model.solve_power_flow(solar_factor=1.0, load_scale=1.0)
    assert converged is True
    assert len(res) == 14
    assert all(res["vm_pu"] > 0.8) and all(res["vm_pu"] < 1.2)


def test_telemetry_generator_output():
    generator = TelemetryGenerator(seed=123)
    records = generator.generate_step(timestamp=1700000000.0)
    assert len(records) == 14
    rec = records[0]
    assert "voltage_pu" in rec
    assert "frequency_hz" in rec
    assert "active_power_kw" in rec
    assert "power_factor" in rec
    assert 0.0 <= rec["power_factor"] <= 1.0


def test_fdia_injector_application():
    generator = TelemetryGenerator(seed=123)
    injector = FDIAInjector()
    
    atk_id = injector.start_attack("CONSTANT_BIAS", target_node="node_3", magnitude=0.025, duration_steps=5)
    assert atk_id in injector.active_attacks
    
    records = generator.generate_step()
    modified = injector.apply(records)
    
    node_3 = next(r for r in modified if r["node_id"] == "node_3")
    assert node_3["is_attack"] == 1
    assert node_3["attack_type"] == "CONSTANT_BIAS"
    
    node_1 = next(r for r in modified if r["node_id"] == "node_1")
    assert node_1["is_attack"] == 0
