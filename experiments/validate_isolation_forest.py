"""
Validation Script: Pure-NumPy Isolation Forest vs. scikit-learn IsolationForest
==============================================================================
Validates:
1. Toy Dataset Benchmark:
   - 2D Gaussian blob (N=1000 clean samples) + 50 obvious outliers
   - Compares Pure-NumPy vs sklearn.ensemble.IsolationForest
   - Measures: ROC-AUC, Spearman rank correlation, score agreement
2. Multi-Trial Microgrid Phase 0 Benchmark:
   - Evaluates across 5 independent seeds (42, 101, 202, 303, 404)
   - Evaluates both Pure-NumPy and sklearn on:
     * Attack A (Seen: Sub-threshold Voltage Ramp)
     * Attack B (Seen: Inverter Power Scaling)
     * Attack C (Held-Out Cold: Subtle Constant Voltage Bias +0.025 pu)
   - Reports sample sizes (N_clean, N_attack per category), mean AUC +/- std dev
   - Pinpoints the physical mechanism behind Attack B's 0.545 score
"""

import sys
import os
import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.ensemble import IsolationForest as SklearnIsolationForest
from sklearn.metrics import roc_auc_score

# Ensure root in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from experiments.phase0_ml_feasibility import (
    PureNumPyIsolationForest,
    build_microgrid_model,
    simulate_time_series,
    inject_attacks,
    extract_features
)


def run_toy_benchmark(n_clean=1000, n_outliers=50, seed=42):
    print("=" * 70)
    print("PART 1: TOY DATASET BENCHMARK (2D Gaussian Blob + Outliers)")
    print("=" * 70)
    rng = np.random.RandomState(seed)

    # Clean cluster centered at (0, 0)
    X_clean = rng.randn(n_clean, 2) * 1.0
    y_clean = np.zeros(n_clean, dtype=int)

    # Obvious outliers dispersed in ring [5, 9]
    angles = rng.uniform(0, 2 * np.pi, n_outliers)
    radii = rng.uniform(5.0, 9.0, n_outliers)
    X_outliers = np.column_stack([radii * np.cos(angles), radii * np.sin(angles)])
    y_outliers = np.ones(n_outliers, dtype=int)

    X = np.vstack([X_clean, X_outliers])
    y = np.concatenate([y_clean, y_outliers])

    print(f"Total Samples: {len(X)} (Clean: {n_clean}, Outliers: {n_outliers})")
    print(f"Feature Space: 2D Gaussian (sigma=1.0) vs Outliers (radius 5-9)")

    # 1. Pure NumPy Isolation Forest
    pure_if = PureNumPyIsolationForest(n_estimators=100, max_samples=256, random_state=seed)
    pure_if.fit(X_clean)  # Fit on clean, evaluate on mixed
    pure_scores = pure_if.compute_anomaly_scores(X)

    # 2. scikit-learn IsolationForest
    # Note: sklearn score_samples returns opposite: lower is anomalous. Negate for anomaly score.
    sk_if = SklearnIsolationForest(n_estimators=100, max_samples=256, random_state=seed)
    sk_if.fit(X_clean)
    sk_scores = -sk_if.score_samples(X)

    # Calculate metrics
    auc_pure = roc_auc_score(y, pure_scores)
    auc_sk = roc_auc_score(y, sk_scores)
    corr, p_val = spearmanr(pure_scores, sk_scores)

    print("\nResults on Toy Dataset:")
    print(f"  * Pure-NumPy Isolation Forest ROC-AUC: {auc_pure:.4f}")
    print(f"  * scikit-learn IsolationForest ROC-AUC: {auc_sk:.4f}")
    print(f"  * Spearman Rank Correlation (rho):     {corr:.4f} (p={p_val:.2e})")
    print(f"  * AUC Delta (|Pure - Sklearn|):        {abs(auc_pure - auc_sk):.4f}")

    assert auc_pure > 0.95, f"Pure-NumPy AUC too low: {auc_pure}"
    assert auc_sk > 0.95, f"Sklearn AUC too low: {auc_sk}"
    assert corr > 0.85, f"Correlation between implementations too low: {corr}"
    print(">>> TOY DATASET VALIDATION PASSED: Hand-rolled NumPy matches scikit-learn!")
    return auc_pure, auc_sk, corr


def run_microgrid_multi_trial(seeds=[42, 101, 202, 303, 404]):
    print("\n" + "=" * 70)
    print("PART 2: MULTI-TRIAL MICROGRID PHASE 0 EXPERIMENT (NumPy vs. Sklearn)")
    print("=" * 70)

    net = build_microgrid_model()
    feature_cols = [
        "v_bus_zscore",
        "p_bus_zscore",
        "nb_diff_zscore",
        "v_roll_std",
        "v_roll_zscore",
        "v_diff_slack",
        "frequency_hz",
        "rocof",
        "power_factor",
        "power_residual"
    ]

    results_pure = {"A": [], "B": [], "C": [], "overall": []}
    results_sk = {"A": [], "B": [], "C": [], "overall": []}
    sample_counts = {}

    for i, seed in enumerate(seeds):
        print(f"\n--- Running Trial {i+1}/{len(seeds)} (Seed {seed}) ---")
        train_df = simulate_time_series(net, n_steps=400, noise_level=1.0, seed=seed)
        train_features_df, bus_baselines = extract_features(train_df, net)

        test_clean_df = simulate_time_series(net, n_steps=550, noise_level=1.0, seed=seed + 1000)
        test_attack_df = inject_attacks(test_clean_df, target_bus=3)
        test_features_df = extract_features(test_attack_df, net, bus_baselines=bus_baselines)

        X_train = train_features_df[feature_cols].values
        X_test = test_features_df[feature_cols].values

        # Record sample counts once
        if not sample_counts:
            mask_clean = test_features_df["is_attack"] == 0
            mask_a = test_features_df["attack_type"] == "ramp_subthreshold"
            mask_b = test_features_df["attack_type"] == "power_scaling"
            mask_c = test_features_df["attack_type"] == "subtle_constant_bias"
            sample_counts = {
                "train_clean": len(X_train),
                "test_total": len(X_test),
                "test_clean": int(mask_clean.sum()),
                "attack_a": int(mask_a.sum()),
                "attack_b": int(mask_b.sum()),
                "attack_c": int(mask_c.sum()),
            }

        # 1. Fit Pure-NumPy
        pure_if = PureNumPyIsolationForest(n_estimators=100, max_samples=256, random_state=seed)
        pure_if.fit(X_train)
        pure_scores = pure_if.compute_anomaly_scores(X_test)

        # 2. Fit Sklearn
        sk_if = SklearnIsolationForest(n_estimators=100, max_samples=256, random_state=seed)
        sk_if.fit(X_train)
        sk_scores = -sk_if.score_samples(X_test)

        test_features_df["pure_score"] = pure_scores
        test_features_df["sk_score"] = sk_scores

        clean_mask = test_features_df["is_attack"] == 0

        # Eval for Attack A, B, C
        for atk_key, atk_name in [("A", "ramp_subthreshold"), ("B", "power_scaling"), ("C", "subtle_constant_bias")]:
            atk_mask = test_features_df["attack_type"] == atk_name
            subset = test_features_df[atk_mask | clean_mask]

            auc_p = roc_auc_score(subset["is_attack"], subset["pure_score"])
            auc_s = roc_auc_score(subset["is_attack"], subset["sk_score"])
            results_pure[atk_key].append(auc_p)
            results_sk[atk_key].append(auc_s)

        auc_p_all = roc_auc_score(test_features_df["is_attack"], test_features_df["pure_score"])
        auc_s_all = roc_auc_score(test_features_df["is_attack"], test_features_df["sk_score"])
        results_pure["overall"].append(auc_p_all)
        results_sk["overall"].append(auc_s_all)

        print(f"  Trial {i+1} Pure-NumPy -> A: {results_pure['A'][-1]:.3f}, B: {results_pure['B'][-1]:.3f}, C: {results_pure['C'][-1]:.3f}")
        print(f"  Trial {i+1} scikit-learn -> A: {results_sk['A'][-1]:.3f}, B: {results_sk['B'][-1]:.3f}, C: {results_sk['C'][-1]:.3f}")

    print("\n" + "=" * 70)
    print("EXPERIMENTAL SUMMARY & SAMPLE SIZES:")
    print("=" * 70)
    print(f"Baseline Training Records (clean): {sample_counts['train_clean']}")
    print(f"Evaluation Test Records (total):    {sample_counts['test_total']}")
    print(f"  - Clean Background Records:       {sample_counts['test_clean']}")
    print(f"  - Attack A (Ramp Sub-threshold):  {sample_counts['attack_a']}")
    print(f"  - Attack B (Inverter Power Scale):{sample_counts['attack_b']}")
    print(f"  - Attack C (HELD-OUT Bias):       {sample_counts['attack_c']}")
    print(f"Number of Trials: {len(seeds)} | Random Seeds: {seeds}")

    print("\n" + "-" * 70)
    print(f"{'Attack Vector':<32} | {'Pure-NumPy AUC':<18} | {'scikit-learn AUC':<18}")
    print("-" * 70)
    for atk_key, label in [("A", "Attack A (Seen Ramp)"), ("B", "Attack B (Seen Power Scale)"), ("C", "Attack C (Cold Bias)"), ("overall", "Overall Aggregate")]:
        p_mean = np.mean(results_pure[atk_key])
        p_std = np.std(results_pure[atk_key])
        s_mean = np.mean(results_sk[atk_key])
        s_std = np.std(results_sk[atk_key])
        print(f"{label:<32} | {p_mean:.3f} +/- {p_std:.3f}     | {s_mean:.3f} +/- {s_std:.3f}")
    print("-" * 70)

    # Investigate feature distributions for Attack B
    print("\n" + "=" * 70)
    print("PART 3: INVESTIGATING WHY ATTACK B SCORES ~0.54 (INVISIBILITY ANALYSIS)")
    print("=" * 70)
    last_df = test_features_df
    b_df = last_df[last_df["attack_type"] == "power_scaling"]
    clean_b6_df = last_df[(last_df["bus_id"] == 6) & (last_df["is_attack"] == 0)]

    print(f"Bus 6 Clean active_power_mw: mean = {clean_b6_df['active_power_mw'].mean():.3f}, std = {clean_b6_df['active_power_mw'].std():.3f}, min = {clean_b6_df['active_power_mw'].min():.3f}, max = {clean_b6_df['active_power_mw'].max():.3f}")
    print(f"Bus 6 Attack active_power_mw: mean = {b_df['active_power_mw'].mean():.3f}, std = {b_df['active_power_mw'].std():.3f}, min = {b_df['active_power_mw'].min():.3f}, max = {b_df['active_power_mw'].max():.3f}")
    print(f"Bus 6 Clean p_bus_zscore:   mean = {clean_b6_df['p_bus_zscore'].mean():.3f}, std = {clean_b6_df['p_bus_zscore'].std():.3f}")
    print(f"Bus 6 Attack p_bus_zscore:  mean = {b_df['p_bus_zscore'].mean():.3f}, std = {b_df['p_bus_zscore'].std():.3f}")
    print(f"Bus 6 Attack power_residual: mean = {b_df['power_residual'].mean():.6f} (Notice: strictly 0 due to S=sqrt(P^2+Q^2))")
    print("=" * 70)


if __name__ == "__main__":
    run_toy_benchmark()
    run_microgrid_multi_trial()
