---
title: Kubernetes
category: Infrastructure and delivery
x-claim-provenance:
- claim: A Deployment's rollout is triggered if and only if the Deployment's Pod template (.spec.template) is changed, and other updates, such as scaling the Deployment, do not trigger a rollout; a Deployment's label selector is immutable after creation.
  source: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
- claim: ConfigMaps consumed as environment variables are not updated automatically and require a pod restart; keys projected into a volume are eventually updated; a container using a ConfigMap as a subPath volume mount will not receive ConfigMap updates.
  source: https://kubernetes.io/docs/concepts/configuration/configmap/
- claim: Liveness probes determine when to restart a container; a failing readiness probe removes the Pod's address from the EndpointSlices of matching Services; liveness and readiness probes are not executed until the startup probe succeeds.
  source: https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/
- claim: When a container uses more than its memory limit, the kernel may terminate it; CPU limits are enforced by throttling and containers are not terminated for excessive CPU usage; the scheduler uses requests to decide which node to place a Pod on.
  source: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
- claim: Each controller tries to move the current cluster state closer to the desired state, which an object's spec represents.
  source: https://kubernetes.io/docs/concepts/architecture/controller/
- claim: If a container does not provide a particular probe, the kubelet always considers the result as Success; incorrect implementation of liveness probes can lead to cascading failures; an app with a strict dependency on back-end services can pass its liveness probe when the app itself is healthy and check the back-end services in its readiness probe.
  source: https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/
---

A manifest states a desired state, and controllers move the cluster toward it over time, so applying a manifest successfully says only that the API server accepted it. Whether the workload is running the new version is a separate observation: the rollout's status, the pods' readiness, and their events.

A Deployment rolls out new pods only when its pod template changes. Changing something the template merely refers to, such as the contents of a ConfigMap or Secret, or scaling the Deployment, starts no rollout. A ConfigMap consumed as environment variables is read when the container starts and is not updated afterward; one mounted as a volume is updated eventually, except through a `subPath` mount, which never is. Configuration changes therefore reach running pods on three different schedules depending on how they are consumed.

Some fields cannot be changed in place. A Deployment's label selector is immutable after creation, so a change to it means replacing the object, with whatever interruption that carries. What a field's change does, whether an in-place update, a rolling replacement, or a rejection, belongs to the resource kind and the API version in use.

The three probes answer different questions. A liveness probe decides when a container is restarted, a readiness probe decides whether the pod receives traffic from its Services, and a startup probe holds the other two off until the application has started. A liveness probe that checks a dependency restarts healthy containers when the dependency fails, and a pod with no readiness probe receives traffic as soon as its containers start.

Requests and limits also do different work. The scheduler places a pod by its requests. A container that exceeds its memory limit may be killed by the kernel, while one that reaches its CPU limit is throttled and keeps running slowly. A missing or wrong value shows up as eviction, restarts, or latency rather than as an error at apply time.

What actually runs is the rendered manifest in a particular cluster and namespace: after templating by Helm, Kustomize, or another tool, after defaulting and admission control, and under that cluster's version, quotas, policies, and installed custom resources. Evidence about a change comes from the rendered output and the cluster it targets, and a manifest that is valid for one cluster version or policy set can be rejected or behave differently on another.
