# LocalStack AWS Emulation

## Overview
Provides zero-cost local AWS cloud emulation for development, allowing developers to test DynamoDB, S3 with Object Lock, and EventBridge locally without burning cloud budgets.

## Initialization
When running via Docker Compose, `init-aws.sh` automatically provisions:
1. DynamoDB table: `microgrid-telemetry-events`
2. S3 bucket with Object Lock: `microgrid-forensics-evidence-vault`
3. EventBridge event bus: `MicrogridForensicsEventBus`
