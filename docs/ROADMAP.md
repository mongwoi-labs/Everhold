# Everhold Roadmap

> **Current public release: v0.9.8 Handover.** The public GitHub Pages application is a local-first encrypted planning workspace candidate. It has no production accounts, cloud synchronization, verified guardian access, invitation delivery, emergency notifications or live activation. Independent security, privacy, accessibility and legal reviews remain outstanding. Use non-sensitive information only.

This roadmap is directional, not a promise of dates. Work is gated by evidence, not version numbers. See [Product Direction](PRODUCT_DIRECTION.md) for product principles and release gates.

## Current foundation — v0.9.8
- Passphrase-encrypted browser-local planning records and encrypted backup/restore.
- Responsibility planning, due dates, recurrence, checklists, calendar and bounded completion history.
- Guardian Circle concepts and authenticated staging consent coordination.
- Staging handover request, acknowledgement, return and cancellation, without duty transfer or private-vault access.
- Go API candidate, strict TypeScript vault transport, PostgreSQL adapter and owner-scoped row-level security migrations.
- English and Bangla learner-facing content, with a 32-language selector whose broader localization is incomplete.
- GitHub Pages static deployment and separate Go/PostgreSQL CI validation.

The Go service, PostgreSQL adapter, consent coordination and handover endpoints are development/staging candidates. They are not connected to the public browser workspace and must not be represented as production services.

## Next — v0.9.x product integrity
- Reconcile public documentation, release notes and interface copy with exact implemented capabilities.
- Complete regression coverage for vault creation, unlock, lock, passphrase change, backup, restore, migration, deletion and interrupted storage operations.
- Review service-worker cache coherence and update behavior across the GitHub Pages project subpath.
- Add a documented browser support matrix and repeatable mobile, keyboard and screen-reader smoke tests.
- Improve error recovery and conflict guidance without silently overwriting user data.
- Establish an evidence-based visual and content review for primary user journeys.

## v1.0 — Local-first trust release
A v1.0 local product is possible only after independent cryptographic and application security review; reproducible backup/restore and migration verification; WCAG 2.2 AA audit; usability testing with diverse households; accurate privacy, retention, deletion and support documentation; and human-reviewed localization for each language presented as supported.

A v1.0 label must not imply cloud collaboration, verified guardian identity or approval for sensitive data unless those capabilities separately pass their gates.

## Later — private service staging
Only after local product integrity and service-specific review:
- Configure an identity provider, passkey and recovery policies, session revocation and secure operations.
- Deploy Go and PostgreSQL separately from GitHub Pages, with verified TLS, least-privilege roles, forced RLS and tested backup/restore.
- Connect the browser to the API using authenticated, revision-checked encrypted envelopes.
- Validate isolation, conflict handling, retention, deletion, rate limits and incident response using synthetic data.
- Keep the service inaccessible to real sensitive records until independent review is complete.

## Later — consent-based collaboration
Only after identity, privacy, abuse and jurisdictional review: verified guardian invitations and participant identity; purpose-specific, scoped, expiring consent; reconfirmation and revocation; human-reviewed handover and staged-disclosure policies; false-alarm, coercion, impersonation, collusion and account-recovery safeguards; and audited notifications.

Consent coordination, acknowledgement and handover records must remain distinct from access to encrypted plan contents or legal transfer of responsibility.

## Long-term — interoperable continuity
- Versioned Continuum Protocol specification and public conformance test vectors.
- SDKs, third-party clients, self-hosted deployments and signed country packs.
- Partnerships with institutions only where identity, consent, law and operational responsibility are clear.
- Offline and disaster-resilient synchronization with explicit conflict semantics.
- Optional assistance for drafting and gap detection only under clear user mandates, with auditability and a reliable off switch.

## Non-goals
Everhold will not become a password manager, location tracker, advertising platform, emergency dispatch service or substitute for wills, medical directives, powers of attorney or professional advice. Features that weaken user agency, scoped consent, staged disclosure or data minimization are out of scope.
