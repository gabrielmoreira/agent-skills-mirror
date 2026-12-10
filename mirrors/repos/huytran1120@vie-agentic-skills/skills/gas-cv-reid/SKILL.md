---
name: gas-cv-reid
description: Use for /gas-cv-reid. Use when matching appearance embeddings across cameras for products or vehicles, or for people only under the same limits as face recognition.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Re-identification

An embedding that says "this crop looks like that crop." It is not a detector (`gas-cv-detection`) and not a single-camera tracker (`gas-cv-tracking`).

## Limits

Default subject is a product or a vehicle the operator is allowed to match.

People are in scope only when `gas-cv-faces` already allows an identity purpose: a stated use, no covert following, no gallery of a private individual, no join to plates (`gas-cv-recipe-traffic`) or a site camera (`gas-cv-recipe-site-camera`) to name someone. If that purpose is missing, stop. Do not build the embedding anyway.

Do not store the raw crop in the index when a feature vector is enough, and do not keep a face crop "for debugging" on a person project.

## Measure

Query and gallery are different images. The same photo in both is a leak. Identities in the query must be the protocol you name (open-set means gallery ids the classifier never trained as classes).

L2-normalize embeddings. Rank by cosine. Report mAP and rank-1 (CMC). A closed-set accuracy on train ids is the wrong number.

Split identities so a person or SKU is not memorized from near-duplicate photos (`gas-cv-video-data`).

## Checklist

- [ ] Subject is a product or vehicle, or the faces skill's limits are met
- [ ] Query image is not in the gallery
- [ ] Cosine on normalized embeddings
- [ ] mAP and rank-1 on a held-out identity split
