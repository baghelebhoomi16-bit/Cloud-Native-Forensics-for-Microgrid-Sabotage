# Microgrid Simulation Module

## Overview
This module simulates an IEEE 14-bus renewable-energy microgrid using `pandapower`. It generates realistic time-series telemetry representing smart inverters, BESS controllers, and substation relays, and injects defensible False Data Injection Attacks (FDIAs) and ephemeral sabotage patterns.

## Files
- `grid_model.py`: IEEE 14-bus microgrid topology, DER configuration (solar PV on buses 2, 3, 6, 8, BESS on bus 4), and AC power flow solver (`pandapower.runpp`).
- `telemetry_generator.py`: Generates 14-bus electrical telemetry (V, I, f, P, Q, S, PF, phase angle) with realistic Gaussian sensor noise and diurnal solar profiles. Supports public dataset replay.
- `fdia_injector.py`: Injects active sabotage scenarios (Sub-threshold ramp, power scaling, constant spatial bias, ephemeral pulse, and out-of-band violations).

## Quick Start
```python
from simulation.grid_model import MicrogridModel
from simulation.telemetry_generator import TelemetryGenerator
from simulation.fdia_injector import FDIAInjector

model = MicrogridModel()
gen = TelemetryGenerator(model=model)
injector = FDIAInjector()

# Trigger an attack on node 3
injector.start_attack("CONSTANT_BIAS", target_node="node_3", magnitude=0.025)

# Generate and inject telemetry
records = gen.generate_step()
attacked_records = injector.apply(records)
```
