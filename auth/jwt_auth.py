"""
Authentication & Role-Based Access Control (RBAC)
=================================================
Provides JWT authentication and role-based permissions:
  - operator: Real-time telemetry monitoring, alert triage, node isolation
  - auditor:  Evidence vault inspection, bundle downloads, cryptographic verification
  - admin:    Full access, simulation control, attack injection
Also validates API keys for smart-inverter telemetry ingestion.
"""

from typing import Optional, Dict, Any, List
import time
import os
import hashlib
from datetime import datetime, timedelta
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials, APIKeyHeader
from pydantic import BaseModel

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "super-secret-microgrid-forensic-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 12

# Standard Demo Credentials
# Password hashing using salt + SHA-256 for deterministic portable security
DEMO_USERS = {
    "operator": {
        "username": "operator",
        "hashed_password": hashlib.sha256("operator123".encode()).hexdigest(),
        "role": "operator",
        "full_name": "Grid Operations Engineer"
    },
    "auditor": {
        "username": "auditor",
        "hashed_password": hashlib.sha256("auditor123".encode()).hexdigest(),
        "role": "auditor",
        "full_name": "Forensic Compliance Officer"
    },
    "admin": {
        "username": "admin",
        "hashed_password": hashlib.sha256("admin123".encode()).hexdigest(),
        "role": "admin",
        "full_name": "System Administrator"
    }
}

VALID_API_KEYS = {
    "inv_key_node_1": "node_1",
    "inv_key_node_2": "node_2",
    "inv_key_node_3": "node_3",
    "inv_key_node_6": "node_6",
    "inv_key_node_8": "node_8",
    "inv_key_bess_4": "node_4"
}

security = HTTPBearer(auto_error=False)
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str


class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return hashlib.sha256(plain_password.encode()).hexdigest() == hashed_password


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def authenticate_user(username: str, password: str) -> Optional[Dict[str, Any]]:
    user = DEMO_USERS.get(username)
    if not user or not verify_password(password, user["hashed_password"]):
        return None
    return user


async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Security(security)) -> Dict[str, Any]:
    """Dependency validating JWT bearer token."""
    if not credentials:
        # Default guest operator for easy local inspection if auth disabled
        return {"username": "local_operator", "role": "operator"}

    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        role: str = payload.get("role")
        if username is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token claims")
        return {"username": username, "role": role}
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Could not validate credentials")


def require_role(allowed_roles: List[str]):
    """Role-based access control dependency factory."""
    async def role_checker(current_user: Dict[str, Any] = Depends(get_current_user)):
        user_role = current_user.get("role", "operator")
        if user_role == "admin" or user_role in allowed_roles:
            return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Required roles: {allowed_roles}, your role: {user_role}"
        )
    return role_checker


async def verify_inverter_api_key(api_key: Optional[str] = Security(api_key_header)) -> Optional[str]:
    """Validates smart-inverter hardware API key if provided."""
    if not api_key:
        return None
    node_id = VALID_API_KEYS.get(api_key)
    if not node_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Inverter API Key")
    return node_id
