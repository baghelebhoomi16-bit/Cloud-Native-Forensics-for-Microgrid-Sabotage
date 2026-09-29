# Authentication & Authorization Layer

## Overview
This module secures microgrid forensics endpoints using JSON Web Tokens (JWT) and Role-Based Access Control (RBAC).

## Roles & Permissions
1. **`operator`**:
   - Access live telemetry feed and microgrid topology.
   - Inspect and triage active alerts.
   - Issue node isolation remediation actions.
2. **`auditor`**:
   - Inspect the immutable evidence vault.
   - Download sealed evidence bundles.
   - Execute independent cryptographic verification tool.
3. **`admin`**:
   - Unrestricted administrative access across all endpoints.
   - Invert attack injection controls.

## Inverter Authentication
Hardware smart inverters authenticate via `X-API-Key` headers matching registered device identifiers.
