"""
Tests for Dashboard API Endpoints
"""

import pytest
from fastapi.testclient import TestClient
from dashboard.backend.dashboard_api import app


@pytest.fixture
def client():
    return TestClient(app)


def test_auth_login(client):
    res = client.post("/api/v1/auth/login", json={"username": "operator", "password": "operator123"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "operator"


def test_dashboard_topology(client):
    res = client.get("/api/v1/dashboard/topology")
    assert res.status_code == 200
    data = res.json()
    assert len(data["buses"]) == 14
    assert len(data["lines"]) >= 15


def test_simulation_step_and_telemetry(client):
    # Execute a simulation step
    step_res = client.post("/api/v1/simulation/step")
    assert step_res.status_code == 200

    # Read live telemetry
    live_res = client.get("/api/v1/dashboard/telemetry/live")
    assert live_res.status_code == 200
    data = live_res.json()
    assert "node_1" in data


def test_attack_injection_and_bundle_creation(client):
    # Inject an out-of-band attack on node 3
    res = client.post("/api/v1/simulation/inject?attack_type=OUT_OF_BAND&target_node=node_3&magnitude=0.15&duration_steps=5")
    assert res.status_code == 200

    # Check that alert was generated for node_3
    alt_res = client.get("/api/v1/dashboard/alerts")
    assert alt_res.status_code == 200
    alerts = alt_res.json()
    assert len(alerts) > 0

    node_3_alert = next((a for a in alerts if a["node_id"] == "node_3"), None)
    assert node_3_alert is not None
    assert node_3_alert["node_id"] == "node_3"
    bundle_id = node_3_alert["evidence_bundle_id"]
    assert bundle_id is not None

    # Test in-dashboard cryptographic verification
    verify_res = client.post("/api/v1/dashboard/evidence/verify", json={"bundle_id": bundle_id})
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["is_valid"] is True
    assert verify_data["records_intact"] is True
    assert verify_data["root_matches"] is True
