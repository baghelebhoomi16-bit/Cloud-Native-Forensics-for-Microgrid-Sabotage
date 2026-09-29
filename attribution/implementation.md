# Attribution Layer Implementation Details

## Physical Rule Specifications
1. **ANSI C84.1 Voltage Standards**:
   - Nominal: $1.0\text{ p.u.}$
   - Range A: $[0.95, 1.05]\text{ p.u.}$ (Normal operating envelope)
   - Range B: $[0.90, 1.06]\text{ p.u.}$ (Contingency envelope; triggers `WARNING`)
   - Beyond Range B ($<0.90$ or $>1.06\text{ p.u.}$): Triggers `CRITICAL`
2. **IEEE 1547 Interconnection Standards**:
   - Nominal Frequency: $60.00\text{ Hz}$
   - Frequency Trip: $< 59.50\text{ Hz}$ or $> 60.50\text{ Hz}$ triggers `CRITICAL`
3. **Dynamic Rate of Change of Frequency (RoCoF)**:
   - RoCoF $= |\frac{\Delta f}{\Delta t}|$
   - Threshold $> 0.50\text{ Hz/s}$ triggers `WARNING`
4. **Conservation of Power**:
   - In three-phase AC systems, apparent power $S = \sqrt{P^2 + Q^2}$.
   - Telemetry where $|S_{\text{apparent}} - \sqrt{P^2 + Q^2}| / S > 15\%$ triggers `WARNING`.

## Pure-NumPy Isolation Forest
- Avoids fragile external C-extension binary dependencies on Windows Application Control (WDAC).
- Directly evaluates path lengths $h(x)$ across an ensemble of 100 random partition trees:
  $$s(x, \psi) = 2^{-\frac{E(h(x))}{c(\psi)}}$$
  where $c(\psi) = 2(\ln(\psi - 1) + 0.5772156649) - \frac{2(\psi - 1)}{\psi}$.
- The empirical Anomaly Risk Score is $R(x) = \min(100, \max(0, s \times 100))$.
