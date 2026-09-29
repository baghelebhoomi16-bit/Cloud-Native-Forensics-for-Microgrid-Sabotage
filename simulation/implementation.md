# Simulation Layer Implementation Details

## Mathematical Foundation & Power Flow
- The microgrid is modeled after the standard IEEE 14-bus test feeder using `pandapower`.
- AC power flow equations are solved using standard Newton-Raphson:
  $$P_i = V_i \sum_{j=1}^N V_j (G_{ij} \cos \theta_{ij} + B_{ij} \sin \theta_{ij})$$
  $$Q_i = V_i \sum_{j=1}^N V_j (G_{ij} \sin \theta_{ij} - B_{ij} \cos \theta_{ij})$$
- Distributed Energy Resources (DERs) are positioned at:
  - Bus 1 (index 0): Utility Grid Intertie Slack bus ($V = 1.06\text{ p.u.}$)
  - Bus 2, 3, 6, 8 (indices 1, 2, 5, 7): Solar Photovoltaic (PV) smart inverters with active/reactive generation
  - Bus 4 (index 3): Battery Energy Storage System (BESS)

## Realistic Sensor Noise Model
Telemetry measurements are contaminated with realistic Gaussian white noise to mimic real industrial transducers (ANSI C37.118 PMUs and IEC 61850 smart meters):
- Voltage noise: $\sigma_V = 0.006\text{ p.u.}$ ($\approx 0.6\%$)
- Frequency noise: $\sigma_f = 0.02\text{ Hz}$
- Active & Reactive Power noise: $\sigma_P = 1.2\%$

## Attack Taxonomy
1. **Sub-Threshold Ramp**: Creeping voltage drift $+0.0015\text{ p.u./s}$ staying below ANSI $\pm 5\%$ trip boundaries.
2. **Power Scaling**: Spoofs apparent power calculations to trick volt-var / volt-watt controllers.
3. **Subtle Constant Bias**: Constant $+0.025\text{ p.u.}$ spatial shift evaluated during Phase 0.
4. **Ephemeral Pulse**: 2-second high-frequency burst designed to evade standard interval snapshotting.
5. **Out-of-Band**: Direct trips triggering physical relay rules.
