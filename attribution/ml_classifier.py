"""
Microgrid Anomaly & Sabotage Classifier
=======================================
Implements an unsupervised Isolation Forest (Liu, Ting, Zhou 2008) in pure NumPy
for spatial and temporal microgrid anomaly detection.

DOCUMENTED CAVEAT:
  The risk score (0–100) produced by this classifier is an empirical isolation
  depth heuristic, NOT a statistically calibrated Bayesian posterior probability.
  It represents the relative ease with which an observed multi-node state vector
  can be isolated from clean operational baseline clusters.

DECISION POLICY:
  - Risk Score > 85 OR Rule Severity == 'CRITICAL':
      -> AUTO_ISOLATE (Immediate high-priority alert + isolate recommendation)
  - Risk Score 40-85 OR Rule Severity == 'WARNING':
      -> HUMAN_REVIEW (Flagged for human SOC operator inspection)
  - Risk Score < 40 AND No Rule Violations:
      -> LOG_ONLY (Audited into local rolling buffer without operator disruption)
"""

from typing import Dict, Any, List, Optional, Tuple
import os
import pickle
import numpy as np


def c_factor(n: int) -> float:
    """Average path length of unsuccessful search in a Binary Search Tree."""
    if n <= 1:
        return 0.0
    if n == 2:
        return 1.0
    return 2.0 * (np.log(n - 1.0) + 0.5772156649) - (2.0 * (n - 1.0) / n)


class IsolationTreeNode:
    def __init__(self, depth: int, max_depth: int, size: int):
        self.depth = depth
        self.max_depth = max_depth
        self.size = size
        self.is_leaf = True
        self.split_feat: Optional[int] = None
        self.split_val: Optional[float] = None
        self.left: Optional["IsolationTreeNode"] = None
        self.right: Optional["IsolationTreeNode"] = None

    def fit(self, X: np.ndarray, rng: np.random.RandomState):
        n_samples, n_features = X.shape
        self.size = n_samples

        if self.depth >= self.max_depth or n_samples <= 1:
            self.is_leaf = True
            return

        feat_indices = rng.permutation(n_features)
        chosen_feat = None
        min_v, max_v = 0.0, 0.0
        for f in feat_indices:
            col = X[:, f]
            mn, mx = col.min(), col.max()
            if mn < mx:
                chosen_feat = f
                min_v, max_v = mn, mx
                break

        if chosen_feat is None:
            self.is_leaf = True
            return

        self.split_feat = chosen_feat
        self.split_val = float(rng.uniform(min_v, max_v))

        left_mask = X[:, chosen_feat] < self.split_val
        X_left = X[left_mask]
        X_right = X[~left_mask]

        if len(X_left) == 0 or len(X_right) == 0:
            self.is_leaf = True
            return

        self.is_leaf = False
        self.left = IsolationTreeNode(self.depth + 1, self.max_depth, len(X_left))
        self.left.fit(X_left, rng)
        self.right = IsolationTreeNode(self.depth + 1, self.max_depth, len(X_right))
        self.right.fit(X_right, rng)

    def path_length(self, x: np.ndarray) -> float:
        if self.is_leaf:
            return self.depth + c_factor(self.size)
        if x[self.split_feat] < self.split_val:
            return self.left.path_length(x)
        else:
            return self.right.path_length(x)


class IsolationForestClassifier:
    """
    Pure NumPy Isolation Forest with feature extraction and empirical risk scoring.
    """
    def __init__(self, n_estimators: int = 100, max_samples: int = 256, random_state: int = 42):
        self.n_estimators = n_estimators
        self.max_samples = max_samples
        self.random_state = random_state
        self.trees: List[IsolationTreeNode] = []
        self.subsample_size = 256
        self.c_psi = 1.0
        self.bus_baselines: Dict[int, Dict[str, float]] = {}
        self.feature_names = [
            "v_bus_zscore",
            "p_bus_zscore",
            "v_roll_std",
            "v_diff_slack",
            "frequency_hz",
            "rocof",
            "power_factor",
            "power_residual"
        ]

    def fit(self, X: np.ndarray, bus_baselines: Dict[int, Dict[str, float]]):
        """Fits forest on clean baseline features."""
        self.bus_baselines = bus_baselines
        rng = np.random.RandomState(self.random_state)
        n_samples = len(X)
        self.subsample_size = min(self.max_samples, n_samples)
        max_depth = int(np.ceil(np.log2(max(self.subsample_size, 2))))
        self.c_psi = c_factor(self.subsample_size)

        self.trees = []
        for _ in range(self.n_estimators):
            sub_indices = rng.choice(n_samples, size=self.subsample_size, replace=False)
            X_sub = X[sub_indices]
            root = IsolationTreeNode(depth=0, max_depth=max_depth, size=self.subsample_size)
            root.fit(X_sub, rng)
            self.trees.append(root)

    def score_vector(self, x: np.ndarray) -> float:
        """
        Computes anomaly score s(x, psi) = 2^(-E(h(x)) / c(psi)).
        Returns empirical Anomaly Risk Score in [0.0, 100.0].
        """
        if not self.trees:
            return 50.0  # Default neutral score if model uninitialized
        path_lengths = [tree.path_length(x) for tree in self.trees]
        avg_path = float(np.mean(path_lengths))
        s = 2.0 ** (-avg_path / (self.c_psi + 1e-9))
        risk_score = round(min(100.0, max(0.0, s * 100.0)), 1)
        return risk_score

    def extract_single_feature_vector(
        self,
        record: Dict[str, Any],
        slack_v: float = 1.0,
        rolling_v: Optional[List[float]] = None,
        prev_freq: Optional[Tuple[float, float]] = None
    ) -> np.ndarray:
        """Transforms a raw telemetry record into the feature vector expected by the model."""
        bus_id = int(record.get("bus_id", 0))
        v_pu = float(record.get("voltage_pu", 1.0))
        freq = float(record.get("frequency_hz", 60.0))
        p_kw = float(record.get("active_power_kw", 0.0))
        q_kvar = float(record.get("reactive_power_kvar", 0.0))
        s_kva = float(record.get("apparent_power_kva", 0.0))
        pf = float(record.get("power_factor", 1.0))
        ts = float(record.get("timestamp", 0.0))

        # Bus baseline normalization
        base = self.bus_baselines.get(bus_id, {"mean_v": 1.0, "std_v": 0.01, "mean_p": 0.0, "std_p": 100.0})
        v_z = (v_pu - base["mean_v"]) / base["std_v"]
        p_z = (p_kw - base["mean_p"]) / base["std_p"]

        # Rolling std
        if rolling_v and len(rolling_v) > 1:
            v_std = float(np.std(rolling_v))
        else:
            v_std = 0.006

        v_slack_diff = v_pu - slack_v

        # RoCoF
        rocof = 0.0
        if prev_freq:
            pf_val, pt_val = prev_freq
            dt = max(0.01, ts - pt_val)
            rocof = abs(freq - pf_val) / dt

        # Power conservation residual
        s_expected = float(np.sqrt(p_kw**2 + q_kvar**2))
        power_residual = abs(s_kva - s_expected)

        return np.array([
            v_z,
            p_z,
            v_std,
            v_slack_diff,
            freq,
            rocof,
            pf,
            power_residual
        ], dtype=float)

    def evaluate_policy(self, risk_score: float, rule_severity: str) -> Tuple[str, str]:
        """
        Implements the Decision Policy under the Rule-Engine Primary Fallback:
          - CRITICAL Rule Violation:
              -> AUTO_ISOLATE (Deterministic physical limit exceeded: ANSI C84.1 or IEEE 1547 trip)
          - Elevated ML Risk Score (>85.0) under NOMINAL rules:
              -> HUMAN_REVIEW (Advisory alert; breaker disconnect withheld because ML is secondary heuristic)
          - WARNING Rule Violation OR ML Risk Score 40.0-85.0:
              -> HUMAN_REVIEW (Flagged for human SOC review)
          - Risk Score < 40.0 AND NOMINAL rules:
              -> LOG_ONLY (Audited into local rolling buffer without operator disruption)
        """
        if rule_severity == "CRITICAL":
            return "AUTO_ISOLATE", "Critical physical rule violation (ANSI C84.1 / IEEE 1547) - Breaker isolation executed"
        elif rule_severity == "WARNING":
            return "HUMAN_REVIEW", "Physics rule warning triggered - Flagged for human SOC review"
        elif risk_score >= 40.0:
            return "HUMAN_REVIEW", f"Advisory ML anomaly risk ({risk_score:.1f}/100) under nominal physics - Human review required"
        else:
            return "LOG_ONLY", "Nominal operation (risk index < 40 and zero rule violations)"

    def save(self, filepath: str):
        """Serializes trained model to disk."""
        os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
        with open(filepath, "wb") as f:
            pickle.dump({
                "n_estimators": self.n_estimators,
                "max_samples": self.max_samples,
                "trees": self.trees,
                "subsample_size": self.subsample_size,
                "c_psi": self.c_psi,
                "bus_baselines": self.bus_baselines,
                "feature_names": self.feature_names
            }, f)

    @classmethod
    def load(cls, filepath: str) -> "IsolationForestClassifier":
        """Loads serialized model."""
        with open(filepath, "rb") as f:
            data = pickle.load(f)
        model = cls(n_estimators=data["n_estimators"], max_samples=data["max_samples"])
        model.trees = data["trees"]
        model.subsample_size = data["subsample_size"]
        model.c_psi = data["c_psi"]
        model.bus_baselines = data["bus_baselines"]
        model.feature_names = data["feature_names"]
        return model
