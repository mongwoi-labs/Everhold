# Everhold Threat Model

**Scope:** Risks relevant to the current local-first application and planned private service. This is not a security certification. Staging-only and future controls must not be presented as production protection.

## Security objectives
- Preserve confidentiality and integrity of a person's continuity plan.
- Keep ownership and control with the plan owner.
- Prevent consent or an account from silently granting another participant access to private records.
- Make changes, exports, restores and permission transitions understandable and auditable.
- Fail safely when storage, identity, network or recovery operations are unavailable.
- Minimize sensitive metadata and avoid exposing plan content through logs, analytics or URLs.

## Assets
| Asset | Examples | Primary concern |
| --- | --- | --- |
| Local plan | Relationships, responsibilities, routines, instructions | Confidentiality and integrity |
| Vault key material | Passphrase-derived key, salt, encrypted envelope | Confidentiality and key lifecycle |
| Backups | Encrypted exports and older plan versions | Confidentiality, rollback and recovery |
| Consent records | Participant references, scope, status, expiry | Integrity, authenticity and coercion |
| Handover records | Request, acknowledgement, return, cancellation | Integrity and misinterpretation |
| Service metadata | Account references, object size, revision, timestamps | Correlation and privacy |
| Release artifacts | Browser code, dependencies, service worker | Supply-chain integrity |

## Threat actors
- Device attacker: malware, browser extensions, shared-device access, stolen unlocked device or malicious local administrator.
- Account attacker: stolen credentials, session theft, recovery abuse or compromised identity provider.
- Coercive person: abusive partner, family member, employer or guardian pressuring an owner to disclose information or approve a request.
- Malicious participant: guardian or recipient who exceeds an intended role, colludes or misrepresents consent.
- Impersonator: person claiming to be a dependent, guardian, institution or emergency contact.
- Insider or operator: person with access to service infrastructure, logs, backups or deployment credentials.
- Supply-chain attacker: compromised dependency, build workflow, maintainer account or deployment artifact.
- Availability attacker: ransomware, denial of service, destructive account activity or storage failure.

## Current controls and limitations

### Public browser workspace
- New plan records and exported backups use browser-side authenticated encryption with a passphrase-derived key.
- The passphrase is not sent to an Everhold server; the owner is responsible for remembering it and protecting the device.
- Local write coordination and revision checks reduce concurrent-write hazards.
- The public workspace does not provide accounts, remote vault sync, verified guardian access or notification delivery.
- Browser encryption does not protect an unlocked or compromised device, weak passphrases, malicious application updates, screenshots, printed records or information voluntarily disclosed by the owner.
- Independent cryptographic and application security review is outstanding. Do not store real sensitive personal, medical, financial, identity, access or legal information.

### Backend and staging candidates
- The Go service candidate derives ownership from verified identity claims and uses owner-scoped storage operations.
- PostgreSQL migrations enforce row-level security; CI uses disposable test infrastructure.
- Consent and handover endpoints are staging candidates. They do not prove real-world identity, deliver invitations, grant access to vault content or transfer legal responsibility.
- No production identity provider, production database, public API deployment or browser synchronization is configured.
- A passing CI run is evidence of tested behavior, not a security audit or production approval.

## Trust boundaries
1. Browser to local storage: browser, origin, extensions, device and operating system are part of the trusted computing base.
2. Browser to service: future authenticated transport must validate identity, audience, scopes, origin, TLS and revision preconditions.
3. Service to database: runtime role must be minimally privileged; row-level security must be forced and tested independently of application filters.
4. Owner to participant: consent, invitation, identity and access must be separate explicit states.
5. Build to public release: source review, dependency controls, protected credentials, repeatable checks and deployment provenance are required.

## Required mitigations before production
- Independent review of key derivation, encryption, nonce handling, envelope validation, backup/restore, passphrase change and browser threat assumptions.
- Secure identity, passkey, session revocation and recovery design with abuse-resistant support procedures.
- Verified TLS, secret management, least-privilege database roles, forced RLS, migration review and tested backup restoration.
- Explicit authorization checks for every object and action; no owner identifiers trusted from request bodies.
- Rate limits, replay protection, idempotency and safe conflict handling.
- Data minimization, retention and deletion policy covering logs, backups, metadata and derived records.
- Security monitoring that avoids sensitive plaintext; documented incident response and disclosure process.
- Dependency and build provenance review, protected release credentials and rollback procedures.
- Usability testing for coercion, mistaken sharing, account recovery and false alarms.
- Independent privacy, accessibility and jurisdiction-specific legal review before real sensitive data is permitted.

## Residual risks
Encryption cannot prevent coercion, screenshots, disclosure by an authorized person, compromised endpoints or legal compulsion. Guardian collaboration can introduce family conflict, impersonation and collusion. Recovery can become an attack path. Metadata can reveal relationships or activity even when content remains encrypted. These risks require product, operational and human safeguards; cryptography alone is insufficient.

## Reporting
Follow the repository SECURITY.md for private vulnerability reporting. Do not include real personal or sensitive continuity records in bug reports, issues, screenshots or test fixtures.
