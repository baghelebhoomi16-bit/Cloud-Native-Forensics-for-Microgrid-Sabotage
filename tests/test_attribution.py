"""
Tests for Physics Rule Engine and ML Attribution Classifier
"""

import pytest
import numpy as np
from attribution.rule_engine import RuleEngine
from attribution.ml_classifier import IsolationForestClassifier


def test_rule_engine_nominal_operation():
    engine = RuleEngine()
    record = {
        "node_id": "node_1",
        "voltage_pu": 1.01,
        "frequency_hz": 60.01,
        "active_power_kw": 100.0,
        "reactive_power_kvar": 20.0,
        "apparent_power_kva": 101.98,
        "power_factor": 0.98,
        "timestamp": 100.0
    }
    result = engine.evaluate(record)
    assert result["has_violation"] is False
    assert result["severity"] == "NOMINAL"
    assert len(result["violations"]) == 0


def test_rule_engine_critical_voltage_violation():
    engine = RuleEngine()
    record = {
        "node_id": "node_3",
        "voltage_pu": 0.84,  # Extreme under-voltage
        "frequency_hz": 60.0,
        "active_power_kw": 50.0,
        "reactive_power_kvar": 5.0,
        "apparent_power_kva": 50.25,
        "power_factor": 0.99,
        "timestamp": 100.0
    }
    result = engine.evaluate(record)
    assert result["has_violation"] is True
    assert result["severity"] == "CRITICAL"
    assert any("ANSI C84.1 CRITICAL" in v for v in result["violations"])


def test_rule_engine_frequency_trip():
    engine = RuleEngine()
    record = {
        "node_id": "node_2",
        "voltage_pu": 1.0,
        "frequency_hz": 60.85,  # > 60.50 Hz
        "active_power_kw": 50.0,
        "reactive_power_kvar": 5.0,
        "apparent_power_kva": 50.25,
        "power_factor": 0.99,
        "timestamp": 100.0
    }
    result = engine.evaluate(record)
    assert result["has_violation"] is True
    assert result["severity"] == "CRITICAL"
    assert any("IEEE 1547 CRITICAL" in v for v in result["violations"])


def test_isolation_forest_classifier_and_policy():
    classifier = IsolationForestClassifier.load("attribution/models/isolation_forest.pkl")
    
    # 1. Nominal record test
    nominal_rec = {
        "bus_id": 1,
        "voltage_pu": 1.015,
        "frequency_hz": 60.01,
        "active_power_kw": 200.0,
        "reactive_power_kvar": 10.0,
        "apparent_power_kva": 200.25,
        "power_factor": 0.99,
        "timestamp": 100.0
    }
    vec = classifier.extract_single_feature_vector(nominal_rec)
    risk_score = classifier.score_vector(vec)
    assert 0.0 <= risk_score <= 100.0

    # 2. Decision policy testing under Rule-Engine Primary Architecture
    decision, reason = classifier.evaluate_policy(risk_score=92.0, rule_severity="NOMINAL")
    assert decision == "HUMAN_REVIEW"  # ML alone cannot trip breaker under Rule-Engine Primary
    assert "Advisory ML anomaly risk" in reason

    decision, reason = classifier.evaluate_policy(risk_score=55.0, rule_severity="NOMINAL")
    assert decision == "HUMAN_REVIEW"

    decision, reason = classifier.evaluate_policy(risk_score=25.0, rule_severity="NOMINAL")
    assert decision == "LOG_ONLY"

    decision, reason = classifier.evaluate_policy(risk_score=25.0, rule_severity="CRITICAL")
    assert decision == "AUTO_ISOLATE"
