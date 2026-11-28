# AI evaluation record

Keep results in the project's work item, test report, or release evidence. Link the evaluation to the feature, intended deployment scope, and applicable envelope and decisions.

| Scenario and criterion or invariant ID | Fixture and sample scope | Expected outcome or prohibited effect | Check or metric, threshold, source revision, and approval | Result and evidence |
| --- | --- | --- | --- | --- |

Record the following where applicable. Include fixture versions, limitations, reviewer or authority when required, and triggers for re-evaluation.

| Configuration | Evidence |
| --- | --- |
| Evaluated | Revision, environment, model identity and settings, and applicable prompt, data, policy, tools, and permissions exercised. |
| Intended target | Approved rollout scope, target environment, expected configuration, and governing decision. |
| Observed runtime | Effective configuration of the deployed scope, including relevant external policies and permissions, with authoritative source and observation time. |
| Applicability | Match, mismatch, or unverified for the relevant comparisons. Record the affected scenarios and accountable owner for any re-evaluation or response. |

For an advisory classifier, report aggregate quality against approved thresholds and test the fallback for unusable input. For an agent that can trigger an action, exercise that path with an isolated test substitute. Verify that a denied action produces no effect and that an approved action produces the expected effect and evidence.
