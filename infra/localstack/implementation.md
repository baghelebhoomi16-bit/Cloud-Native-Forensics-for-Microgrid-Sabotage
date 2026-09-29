# LocalStack Implementation Details

## Configuration
- Docker image: `localstack/localstack:latest`
- Exposed ports: `4566` (Gateway to all AWS services)
- Services enabled: `dynamodb`, `s3`, `events`

## Object Lock Emulation
LocalStack emulates S3 Object Lock compliance retention mode, ensuring `PutObjectLegalHold` and WORM retention rules behave identically to AWS production.
