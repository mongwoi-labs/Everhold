<div align="center">

<img src="assets/img/icon.svg" width="96" alt="Everhold" />

# Everhold

**Open-source infrastructure for human continuity.**

*Let what matters carry on.*

[**Open Everhold**](https://mongwoi-labs.github.io/Everhold/) &nbsp;·&nbsp; [Contribute](CONTRIBUTING.md) &nbsp;·&nbsp; [Roadmap](docs/ROADMAP.md)

[![Frontend CI](https://github.com/mongwoi-labs/Everhold/actions/workflows/ci.yml/badge.svg)](https://github.com/mongwoi-labs/Everhold/actions/workflows/ci.yml)
[![Backend CI](https://github.com/mongwoi-labs/Everhold/actions/workflows/backend.yml/badge.svg)](https://github.com/mongwoi-labs/Everhold/actions/workflows/backend.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-17665b)](LICENSE)

</div>

## Purpose

Life can change without warning. The responsibilities we carry, the people who depend on us, and the knowledge that keeps their lives moving should not be lost when we can no longer be there.

Everhold is an open-source initiative to make continuity planning more accessible, portable and humane. It is built around dignity, informed consent and the simple belief that **preparation is an act of care.**

## The workspace

| Capability | What it does |
| :--- | :--- |
| Private vault | Passphrase-encrypted local planning records, backups and explicit passphrase changes |
| Responsibilities | Organize dependents, dated responsibilities, priorities, recurring tasks, calendar, owners, backups and interactive checklists |
| Guardian Circle | Record trusted helpers, intended scope and self-reported consent |
| Action library | Prepare real responsibilities without simulated activation |
| Planning card | Create a non-sensitive printable reference without dedicated medical/contact fields |
| Personal workspace | Track actual task completion, due dates and reviews; lock, restore or delete your plan |

Responsive interface · Light and dark appearance · 32 language choices (partial localization) · Offline-capable application shell.

> [!IMPORTANT]
> **v0.9.9 · Quantum — local encrypted workspace candidate.** Use non-sensitive information only. Independent security review is outstanding. The public app has no accounts, verified guardian access, cloud synchronization or emergency notifications. Everhold is not an emergency service or a substitute for legal or medical professionals.

## Architecture

```mermaid
flowchart LR
    UI["Browser · TypeScript / JavaScript"] --> Local["Encrypted local vault"]
    UI -. "Future authenticated sync" .-> API["Go API · not deployed"]
    API --> DB["PostgreSQL · isolated storage"]
    API --> ID["External identity provider · not configured"]
```

**Go · TypeScript · PostgreSQL · Continuum Protocol**

The browser vault module uses strict TypeScript and Web Crypto. The separately developed Go service provides revision-checked encrypted-envelope storage through a PostgreSQL adapter with forced row-level security. The backend is a review candidate, not a connected production service. Other frontend modules remain JavaScript during migration.

The [Continuum Protocol](docs/PROTOCOL.md) is our draft open specification for portable continuity plans and consent-based coordination.

[Architecture](docs/ARCHITECTURE.md) · [Backend guide](backend/README.md) · [Protocol schema](protocol/continuum.schema.json) · [Security review gate](docs/LOCAL_VAULT_REVIEW.md)

## Getting started

Requires Git and Node.js 20 or newer.

```bash
git clone https://github.com/mongwoi-labs/Everhold.git
cd Everhold
npm ci
npm run build
npm start
```

Open `http://localhost:8080`. Run `npm test` to validate the browser modules. See the [backend guide](backend/README.md) for Go and PostgreSQL setup.

## Build with us

Human continuity is a challenge that no single person, community or discipline can solve alone.

We welcome engineers, designers, translators, security researchers, caregivers and first-time contributors. A thoughtful accessibility fix, a carefully reviewed translation or a clear bug report can make a difference.

[**Explore issues**](https://github.com/mongwoi-labs/Everhold/issues) · [**Fork the project**](https://github.com/mongwoi-labs/Everhold/fork) · [**Contribution guide**](CONTRIBUTING.md) · [**Star Everhold**](https://github.com/mongwoi-labs/Everhold)

Please use fictional information in tests and report vulnerabilities privately through our [security policy](SECURITY.md).

## Project resources

[Roadmap](docs/ROADMAP.md) · [Privacy](PRIVACY.md) · [Threat model](docs/THREAT_MODEL.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Changelog](CHANGELOG.md) · [Code of conduct](CODE_OF_CONDUCT.md)

Core software: [AGPL-3.0-or-later](LICENSE). Draft protocol specification: CC BY 4.0, unless otherwise stated.

---

<div align="center">

**Built in the open. Designed for human continuity.**

*We cannot control every interruption in life. We can choose to prepare for one another.*

</div>

### Post-quantum development
An experimental native WebCrypto hybrid encrypted-package module combines ML-KEM-768 + X25519, AES-256-GCM and ML-DSA-65. It is **not enabled on the public site** and is not independently reviewed. See [PQC security and limitations](docs/PQC_SECURITY.md). Existing encrypted backups remain compatible.
