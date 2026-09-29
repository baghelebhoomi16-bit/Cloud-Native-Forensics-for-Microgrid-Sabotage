# Cloud Infrastructure Layer

## Overview
Infrastructure as Code (IaC) specifications for deploying the microgrid forensic prototype to AWS or LocalStack.

## Files
- `template.yaml`: AWS Serverless Application Model (SAM) template defining Lambda handlers, DynamoDB tables, S3 Object Lock bucket, and EventBridge rules.
- `localstack/`: Scripts and configurations for offline development.

## Deployment with AWS SAM
```bash
sam build
sam deploy --guided
```
