# Infrastructure Implementation Details

## Serverless Resource Allocation
- **Ingestion Lambda**: Configured with 512 MB memory and 30-second execution timeout. Integrates directly with HTTP API Gateway for low-latency JSON ingestion.
- **DynamoDB Key Schema**:
  - Partition Key: `node_id` (String)
  - Sort Key: `timestamp` (Number)
  - Provides sub-10ms query times for time-series ranges per inverter node.
- **S3 Evidence Bucket**:
  - `ObjectLockEnabled: true`
  - Mode: `COMPLIANCE` (prevents even the AWS root account from deleting or modifying sealed bundles within the 365-day retention period).
