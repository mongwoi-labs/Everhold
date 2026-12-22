# Everhold — Product Direction

**Status:** Product direction and release gates. Planned capabilities are not claims of implementation.

## Product promise
Everhold helps a person prepare for continuity: making essential responsibilities understandable, recording what should happen next, and identifying trusted people who may be asked to help. Its purpose is to reduce confusion during disruption while preserving dignity, agency and privacy.

**Let what matters carry on.**

Everhold is not an emergency-response service, a legal instrument, a medical directive, a password manager or a substitute for professional advice.

## Product principles
1. **Human agency first.** The plan owner chooses what to record, who may see it, and when any future sharing may be considered.
2. **Consent is specific and reversible.** A relationship, invitation, acknowledgement or coordination record must never silently become access to private plan content or transfer of responsibility.
3. **Prepare before crisis.** Make ordinary responsibilities, backups, due dates and review habits clear while the owner can make decisions.
4. **Least disclosure.** Reveal only the minimum information required for a defined purpose and stage.
5. **Honest capability boundaries.** Distinguish local functionality, staging experiments, planned services and independently verified production features.
6. **Portable by design.** Users must be able to understand, export, preserve and delete their information without depending on one provider.
7. **Accessible to real households.** Support low-end devices, keyboard and assistive technology, plain language, offline use and complete localization.
8. **Secure by evidence.** Security claims require implementation evidence, independent review and repeatable tests.

## Core product areas

### Private planning workspace
A local-first workspace for the owner's plan, responsibilities, review dates and completion history. The owner controls records and encrypted backups. The current public application is device-local; it does not provide a deployed account or cloud-sync service.

### Responsibilities and continuity map
Help people identify what depends on them, who could act as a backup, what information is needed, when it is needed and how completion is confirmed. Avoid implying that a checklist guarantees a successful handover.

### Guardian Circle
Represent trusted people, intended roles, scope, consent state and expiry. Keep consent records distinct from access grants. Current staging coordination does not verify real-world identity, deliver invitations or grant access to vault contents.

### Playbooks and handover
Provide clear, owner-authored steps for ordinary disruptions and continuity planning. A handover request, acknowledgement or return is a coordination event only; it must not imply legal delegation, automatic duty transfer or emergency activation.

### Data portability and continuity
Support versioned export, encrypted backup and restore, explicit migration, clear deletion behavior and documented protocol semantics. Never silently overwrite a user's current plan during conflict resolution.

### Guidance and country packs
Provide practical guidance with source, jurisdiction, review date and responsible maintainer. Country-specific legal or emergency instructions require qualified local review; generic guidance must not be presented as legal authority.

## Experience direction
The product should feel calm, credible and enduring rather than like a generic admin dashboard or futuristic control panel.

- Use a restrained neutral foundation: warm white, graphite, clear typography and carefully limited sapphire/blue accents.
- Preserve strong contrast, generous spacing, precise hierarchy and quiet motion.
- Keep navigation compact and task-focused. Prefer clear working areas and editorial structure over stacks of decorative cards.
- Make the primary action obvious without turning every element into a call to action.
- Treat light and dark appearances as equally considered experiences.
- Remove placeholder metrics, invented testimonials, fake activity and illustrations that imply unavailable services.
- Design mobile and keyboard flows as first-class experiences.

## Trust and release gates
No release may encourage storage of real sensitive personal, medical, financial, identity, access or legal information until all relevant gates are met.

### Gate A — Local product integrity
- Independent review of encryption and key handling.
- Backup, restore, passphrase change, deletion and migration tested on supported browsers.
- Clear behavior for storage failure, concurrent tabs, interrupted writes and stale backups.
- No sensitive plaintext in logs, analytics, URLs or crash reports.
- Accurate and prominent user-facing limitations.

### Gate B — Accessibility and comprehension
- WCAG 2.2 AA audit of core flows, including dialogs, errors, focus, contrast, zoom and screen readers.
- Plain-language and low-literacy review with representative users.
- Complete, reviewed translations for every language presented as supported.
- Mobile and low-end-device performance evidence.

### Gate C — Service and identity
- Threat model and architecture reviewed against the deployed service.
- Independently assessed identity provider, session lifecycle, recovery and account revocation.
- Verified TLS, least-privilege database roles, enforced row-level security, backup/restore drills and incident response.
- Browser-to-service integration tested end to end using synthetic data.
- No confidential server credentials in client code.

### Gate D — Consent and activation
- Clear, separate consent for each purpose and data category.
- Verified participant identity and safe invitation, reconfirmation and revocation.
- Abuse, coercion, impersonation, false-alarm and guardian-collusion controls.
- Human confirmation, waiting periods, threshold rules and independently reviewed release policies.
- Country-specific legal and privacy review before jurisdiction-dependent workflows.

Passing one gate does not imply that later gates are complete.

## Delivery sequence
1. **Product integrity:** reconcile documentation with the current v0.9.8 implementation, improve test evidence and eliminate misleading or stale claims.
2. **Experience quality:** refine the visual system and navigation, then validate primary flows at desktop and mobile sizes.
3. **Local trust:** independently review the local vault and complete accessibility, usability and recovery testing.
4. **Private service staging:** validate identity, API, PostgreSQL, RLS, operational controls and browser transport with synthetic accounts only.
5. **Consent and handover research:** test comprehension, consent boundaries, revocation and abuse resistance before enabling real collaboration.
6. **Production readiness:** publish transparent security, privacy, jurisdictional and operational review results before changing the sensitive-data restriction.

## What success means
Everhold succeeds when a person can create a clear, current and portable continuity plan; understand exactly what is private and what is shared; confidently review and revoke permissions; and help trusted people understand intended responsibilities without misleading them about legal authority or product capability.
