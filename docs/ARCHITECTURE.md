# Everhold Architecture

> **Current public release: v0.9.8 Handover.** The public browser workspace uses passphrase-encrypted local planning records and encrypted backups. It has no production accounts, cloud synchronization, verified guardian access, invitation delivery, emergency notifications or live activation. The Go service, PostgreSQL adapter, consent coordination and handover endpoints are development/staging candidates, not connected to the public app. Independent security, privacy, accessibility and legal reviews remain outstanding. Use non-sensitive information only.

This document separates two things that must never be confused: the
**v0.2.0 demo architecture that exists today**, and the **production
architecture principles** a future service would have to meet before real
sensitive data could be trusted to it.

## Historical pre-v0.8 architecture

- **Static, local-first web app** served from GitHub Pages (or locally with
  `npm start`). No Everhold backend, accounts, or database.
- **State in browser local storage** using the version 2 data format. Earlier
  demo data is migrated on load; imports of older exports are migrated too.
- **Core objects:** plan owner profile, dependents, guardians (with scoped
  permissions and disclosure stage), responsibilities, playbooks, Emergency
  Passport fields, and an audit history of local changes. Object definitions
  follow the draft [Continuum Protocol](PROTOCOL.md).
- **Derived views:** the dashboard computes readiness, gaps, and a suggested
  next action from local state; responsibilities support search, filters, and
  completeness warnings; the Emergency Passport renders print and wallet
  views from user-selected fields only.
- **Activation is a simulation.** It walks the staged-disclosure states
  locally (see [ACTIVATION.md](ACTIVATION.md)) and sends nothing to anyone.
- **Import/export** is plain JSON, unencrypted, under the user's control.
  Delete removes local data; undo restores recent local changes.
- **Interface:** responsive English/Bangla UI with light and dark appearance options, and an
  offline-capable PWA shell. Accessibility approach is documented in
  [ACCESSIBILITY.md](ACCESSIBILITY.md); language approach in
  [LOCALIZATION.md](LOCALIZATION.md).

Because storage is unencrypted and device-bound, the demo is for fictional
data only. See [../PRIVACY.md](../PRIVACY.md) and
[../SECURITY.md](../SECURITY.md).

## Production principles (future, not yet built)

- Local-first where possible; offline-first clients.
- End-to-end encryption for sensitive packets, with zero-knowledge server
  design for packet contents and minimized metadata.
- Explicit activation state machine; every transition records actor, time,
  reason, and evidence reference.
- Scoped, expiring guardian permissions with threshold approval for sensitive
  release.
- Tamper-evident audit events that never contain sensitive plaintext.
- Export, deletion, and self-hosting from day one.
- Modular monolith first; boring, proven technology; scale infrastructure only
  when needed.

A production stack would likely include typed web/mobile clients, an API
service, a relational database, encrypted blob storage, and a notification
provider abstraction (push, email, SMS, voice, webhooks) — but no stack choice
substitutes for the security and legal gates in [SECURITY.md](SECURITY.md) and
[LEGAL_READINESS.md](LEGAL_READINESS.md).

## Data classification

| Class | Examples | Handling |
| --- | --- | --- |
| Public | Documentation, protocol, templates without personal data | Publishable |
| Internal | Aggregate metrics, operations | Access-controlled |
| Confidential | Names, contacts, relationships, schedules | Encrypted in transit and at rest in production |
| Highly sensitive | Medical instructions, child routines, home access, financial inventory, legal documents, final messages, precise location, identity documents | End-to-end encrypted packets in production; never in the public demo |

## Activation states (production model)

```text
draft → concern_reported → notifying_user → waiting_period →
evidence_review → guardian_approval → stage_1_released …
stage_4_released → closed_completed
```

Terminal alternatives include `cancelled_false_alarm`, `closed_rejected`, and
`expired`. The demo simulates these states locally; a production system must
enforce them server-side with the safeguards in
[ACTIVATION.md](ACTIVATION.md).

## Go service candidate (not deployed)

A separate strongly typed service in [backend/](../backend/README.md) implements account-isolated encrypted vault storage and RFC 7662 token introspection. The browser remains a local-first client; there is no network synchronization or configured provider. The initial single-node Linux file adapter uses random revisions, atomic replacement and exclusive ownership of its volume. PostgreSQL and identity integration remain deployment gates, not completed features. This component intentionally excludes guardian access and emergency activation.

## Foundation v0.8.1: TypeScript + Go + PostgreSQL

The browser's vault encryption module is authored in strict TypeScript. The Pages workflow compiles it and runs tests before publishing the static artifact. Other UI modules remain JavaScript while migration proceeds. Go now exposes a storage interface implemented by the existing single-node file adapter and a PostgreSQL adapter using pgx. The PostgreSQL migration forces owner-scoped RLS; the service authenticates each request and uses transaction-local owner context, parameterized SQL and random revision checks. Database configuration must use verified TLS and a dedicated minimally privileged runtime role. The CI workflow provisions a disposable PostgreSQL 17 database and tests isolation and concurrent updates. Neither the database nor the Go service is hosted by GitHub Pages; public browsing remains device-local. No live account, sync or guardian access is claimed.

## Compass planner
Calendar dates, month-end recurrence and checklist operations reside in strict TypeScript. Recurrence is explicitly scheduled after completion, from the previous due date; monthly schedules retain their day-of-month anchor. Completion history is bounded to 200 events per responsibility and is stored inside the encrypted plan. The local UI does not send notifications or grant access. No schema version bump is required; older plans receive safe defaults.
