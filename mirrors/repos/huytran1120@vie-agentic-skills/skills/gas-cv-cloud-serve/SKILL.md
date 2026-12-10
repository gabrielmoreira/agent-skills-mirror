---
name: gas-cv-cloud-serve
description: Use for /gas-cv-cloud-serve. Use when hosting a vision model as a managed endpoint on AWS or Google Cloud.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Cloud endpoint

The process that loads the model is `gas-cv-model-serving` or `gas-cv-triton`. This skill is the managed endpoint.

## Account

Use the account the user already has. SageMaker and Vertex AI both have an endpoint object. Follow that cloud's current SDK page for creating it. Do not invent a boto3 or gcloud argument. Do not commit keys (`gas-cv-license` does not make a credential safe).

Record region, instance type, and the container or model artifact id. GPU instance type must match the engine (`gas-cv-tensorrt` engines are not portable).

## Check

Call the endpoint with the same ten images as local val. Compare scores before you send traffic. Cost of that instance is `gas-cv-infer-cost`. A shadow period still applies (`gas-cv-fm-continuous-training`).

## Checklist

- [ ] SDK calls taken from the current cloud doc
- [ ] No credentials in git
- [ ] Instance type matches the artifact
- [ ] Ten images compared to local val
