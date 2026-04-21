## Context

Twenty CRM is a multi-package monorepo with a web client, server (NestJS), workers, Docker/Helm deployment assets, and integrations/apps. There is useful documentation spread across packages and external docs, but no consolidated spec set. The goal is to reverse-engineer the product into explicit, test-validated specifications and produce diagrams and deployment guidance that are traceable to source code and observed UI behavior.

## Goals / Non-Goals

**Goals:**
- Produce a complete, navigable specification set aligned to the proposal capabilities.
- Validate key UI behaviors via Vibium automation, with artifacts stored under `test-results/`.
- Generate architecture and deployment diagrams tied to repository structures and docs.
- Produce a deployment plan that is actionable for local, Docker, and Helm/K8s use.

**Non-Goals:**
- Changing product behavior or implementing new features.
- Exhaustive performance benchmarking or security audits beyond observed configurations.
- Rewriting documentation outside the OpenSpec change artifacts.

## Decisions

- **Spec-first consolidation:** Use OpenSpec change artifacts as the single source of truth for the reverse-engineered requirements. This keeps the output structured and actionable.
- **Evidence-backed UI spec:** Use Vibium to capture screenshots, DOM maps, and a11y trees for critical UI flows. This provides concrete evidence for UI/UX behaviors.
- **Diagram scope:** Produce diagrams for system context, container/services, key data flows (API + jobs), and deployment topology. This balances completeness with maintainability.
- **Repository-led tracing:** Prioritize data from repository docs, package structure, and configuration (e.g., Docker/Helm) over external sources.

## Risks / Trade-offs

- **[Risk] Incomplete behavior coverage** → Mitigation: Focus Vibium on representative UI flows and call out unverified areas in `ui-automation-results`.
- **[Risk] Docs drift vs code** → Mitigation: Cross-check config and code where possible; annotate any assumptions.
- **[Risk] Automation instability** → Mitigation: Keep tests resilient (find by text/role) and store evidence for manual review.
- **[Risk] Diagram accuracy** → Mitigation: Base diagrams on concrete repo structures and deployment manifests; label inferred components.
