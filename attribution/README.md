# Attribution Layer

## Overview
The Attribution Layer processes incoming microgrid telemetry through a two-tiered detection and classification pipeline:
1. **Rule Engine (`rule_engine.py`)**: Fast-path deterministic physics checks (ANSI C84.1, IEEE 1547, RoCoF, power conservation).
2. **ML Classifier (`ml_classifier.py`)**: Unsupervised Isolation Forest (Liu, Ting, Zhou 2008) producing an empirical **Anomaly Risk Score (0–100)**.
3. **Decision Policy Engine**: Blends physics rule severity with the anomaly risk index to issue operational recommendations.

## Documented Caveat
The **Anomaly Risk Score (0–100)** is an empirical tree-depth isolation heuristic, **not a statistically calibrated Bayesian probability**. It reflects how quickly an observed multi-node state vector can be partitioned away from nominal operational clusters.

## Decision Policy Matrix
| Condition | Decision Recommendation | Operational Action |
| :--- | :--- | :--- |
| Risk Score $> 85$ OR Rule `CRITICAL` | `AUTO_ISOLATE` | Dispatches high-severity alert + isolation recommendation to SOC |
| Risk Score $40 - 85$ OR Rule `WARNING` | `HUMAN_REVIEW` | Queues event in SOC alert feed for operator triage |
| Risk Score $< 40$ AND Rule `NOMINAL` | `LOG_ONLY` | Records telemetry in rolling buffer without operator disruption |
