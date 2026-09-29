"""
Offline Training Pipeline for Isolation Forest Microgrid Baseline
=================================================================
Simulates a clean baseline operational regime of the IEEE 14-bus microgrid,
computes bus baselines and spatial features, fits the Isolation Forest,
and exports the serialized model to attribution/models/isolation_forest.pkl.
"""

import os
import sys

# Ensure project root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import numpy as np
import pandas as pd

from simulation.grid_model import MicrogridModel
from simulation.telemetry_generator import TelemetryGenerator
from attribution.ml_classifier import IsolationForestClassifier


def train_and_export_model(
    output_path: str = "attribution/models/isolation_forest.pkl",
    n_steps: int = 300,
    seed: int = 42
):
    print("=" * 65)
    print("TRAINING ISOLATION FOREST MICROGRID BASELINE")
    print("=" * 65)

    print(f"\n[1/4] Simulating {n_steps} clean operational steps on IEEE 14-bus...")
    model = MicrogridModel()
    gen = TelemetryGenerator(model=model, noise_level=1.0, seed=seed)

    all_records = []
    for _ in range(n_steps):
        step_records = gen.generate_step()
        all_records.extend(step_records)

    df = pd.DataFrame(all_records)
    print(f"      Generated {len(df)} total baseline bus observations.")

    print("\n[2/4] Computing per-bus operational baselines and features...")
    bus_baselines = {}
    for bus_id, group in df.groupby("bus_id"):
        bus_baselines[int(bus_id)] = {
            "mean_v": float(group["voltage_pu"].mean()),
            "std_v": float(group["voltage_pu"].std() + 1e-4),
            "mean_p": float(group["active_power_kw"].mean()),
            "std_p": float(group["active_power_kw"].std() + 1e-4)
        }

    # Extract training feature vectors
    classifier = IsolationForestClassifier(n_estimators=100, max_samples=256, random_state=seed)

    slack_df = df[df["bus_id"] == 0][["step", "voltage_pu"]].rename(columns={"voltage_pu": "v_slack"})
    df = df.merge(slack_df, on="step", how="left")
    df["v_slack"] = df["v_slack"].fillna(1.0)

    X_train_list = []
    for _, row in df.iterrows():
        bus_id = int(row["bus_id"])
        base = bus_baselines[bus_id]
        v_z = (row["voltage_pu"] - base["mean_v"]) / base["std_v"]
        p_z = (row["active_power_kw"] - base["mean_p"]) / base["std_p"]
        v_std = 0.006
        v_slack_diff = row["voltage_pu"] - row["v_slack"]
        freq = row["frequency_hz"]
        rocof = 0.0
        pf = row["power_factor"]
        s_expected = np.sqrt(row["active_power_kw"]**2 + row["reactive_power_kvar"]**2)
        power_residual = abs(row["apparent_power_kva"] - s_expected)

        vec = [v_z, p_z, v_std, v_slack_diff, freq, rocof, pf, power_residual]
        X_train_list.append(vec)

    X_train = np.array(X_train_list, dtype=float)

    print(f"\n[3/4] Fitting Isolation Forest on feature matrix shape {X_train.shape}...")
    classifier.fit(X_train, bus_baselines=bus_baselines)

    print(f"\n[4/4] Serializing model to {output_path}...")
    classifier.save(output_path)

    # Verification load
    loaded = IsolationForestClassifier.load(output_path)
    sample_score = loaded.score_vector(X_train[0])
    print(f"      Verification successful! Baseline sample score: {sample_score} / 100")
    print(f"      Model ready for online attribution pipeline.")
    print("=" * 65)


if __name__ == "__main__":
    out = "attribution/models/isolation_forest.pkl"
    if len(sys.argv) > 1:
        out = sys.argv[1]
    train_and_export_model(output_path=out)
