#!/usr/bin/env bash
set -e

echo "=== Initializing LocalStack AWS Resources ==="

# 1. Create DynamoDB Telemetry Table
awslocal dynamodb create-table \
    --table-name microgrid-telemetry-events \
    --attribute-definitions \
        AttributeName=node_id,AttributeType=S \
        AttributeName=timestamp,AttributeType=N \
    --key-schema \
        AttributeName=node_id,KeyType=HASH \
        AttributeName=timestamp,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST

echo "-> Created DynamoDB table: microgrid-telemetry-events"

# 2. Create S3 Bucket with Object Lock
awslocal s3api create-bucket \
    --bucket microgrid-forensics-evidence-vault \
    --object-lock-enabled-for-bucket

awslocal s3api put-object-lock-configuration \
    --bucket microgrid-forensics-evidence-vault \
    --object-lock-configuration '{
        "ObjectLockRule": {
            "DefaultRetention": {
                "Mode": "COMPLIANCE",
                "Days": 365
            }
        }
    }'

echo "-> Created S3 bucket with Object Lock: microgrid-forensics-evidence-vault"

# 3. Create EventBridge Event Bus
awslocal events create-event-bus \
    --name MicrogridForensicsEventBus

echo "-> Created EventBridge bus: MicrogridForensicsEventBus"

echo "=== LocalStack AWS Initialization Complete ==="
