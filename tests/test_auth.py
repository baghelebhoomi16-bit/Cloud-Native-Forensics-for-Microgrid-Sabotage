"""
Tests for JWT Authentication and RBAC
"""

import pytest
from auth.jwt_auth import (
    authenticate_user,
    create_access_token,
    verify_password,
    require_role,
    DEMO_USERS
)
from fastapi import HTTPException


def test_password_verification():
    assert verify_password("operator123", DEMO_USERS["operator"]["hashed_password"]) is True
    assert verify_password("wrongpass", DEMO_USERS["operator"]["hashed_password"]) is False


def test_authenticate_user():
    user = authenticate_user("operator", "operator123")
    assert user is not None
    assert user["role"] == "operator"

    invalid_user = authenticate_user("nonexistent", "pass")
    assert invalid_user is None


def test_jwt_token_generation():
    token = create_access_token({"sub": "auditor", "role": "auditor"})
    assert isinstance(token, str)
    assert len(token) > 20


def test_require_role():
    import asyncio
    checker = require_role(["operator", "admin"])
    
    # Valid role
    valid_res = asyncio.run(checker(current_user={"username": "test_op", "role": "operator"}))
    assert valid_res["role"] == "operator"

    # Admin always allowed
    admin_res = asyncio.run(checker(current_user={"username": "super_admin", "role": "admin"}))
    assert admin_res["role"] == "admin"

    # Unauthorized role raises 403
    with pytest.raises(HTTPException) as exc:
        asyncio.run(checker(current_user={"username": "guest", "role": "auditor"}))
    assert exc.value.status_code == 403
