# Authentication Implementation Details

## Cryptographic JWT Specifications
- **Algorithm**: HMAC-SHA256 (`HS256`)
- **Key Storage**: Environment variable `JWT_SECRET_KEY`
- **Expiry Window**: 12 hours
- **Claims Schema**:
  ```json
  {
    "sub": "operator",
    "role": "operator",
    "exp": 1700043200
  }
  ```

## FastAPI Dependency Injection
Endpoints are protected via FastAPI dependencies:
```python
from auth.jwt_auth import require_role

@router.post("/nodes/{id}/isolate", dependencies=[Depends(require_role(["operator", "admin"]))])
async def isolate_node(id: str):
    ...
```
