# Security Policy

> **v0.8.0 Sanctuary local vault candidate:** New plan records and exported backups are encrypted in the browser using AES-256-GCM and a passphrase-derived PBKDF2-SHA256 key (600,000 iterations). The passphrase is not transmitted to a server and cannot be recovered by Everhold. An unlocked browser, compromised device, malicious software update, weak passphrase or access to printed material can still expose information. Older plaintext records are not silently imported or removed. No accounts, verified guardian collaboration, notifications or live activation are provided. Prior example insertion and simulation controls are removed. Independent security review is outstanding: do not store sensitive personal, medical, financial, identity or access information.

Everhold is intended to protect families during vulnerable moments, so security
reports are treated as a priority — and the current demo's limits are stated
plainly so nobody relies on protections that do not exist yet.

## Supported versions

| Version | Supported |
| --- | --- |
| 0.8.x (local vault candidate) | Yes — candidate security fixes and review |
| 0.1.x and earlier | No — please use the current demo |

There is no production Everhold service yet. The candidate provides local encryption only, not accounts, a shared backend or notifications. It must not be used with sensitive information. See the [security model](docs/SECURITY.md)
for what a production version would require.

## Reporting a vulnerability

Please report vulnerabilities **privately** through
[GitHub Security Advisories](https://github.com/mongwoi-labs/Everhold/security/advisories/new)
for this repository. Do not open a public issue, pull request, or discussion
with exploit details, and do not include real personal data in a report — use
fictional examples.

A useful report includes:

- The affected version, page, or file.
- Steps to reproduce with fictional data.
- The impact you believe it has (for example, data exposure, data loss, or a
  misleading safety claim in the interface or documentation).
- Any suggested fix, if you have one.

Maintainers will acknowledge reports as promptly as volunteer capacity allows,
keep you informed while a fix is prepared, and credit you in the advisory
unless you prefer to remain anonymous. Please give maintainers a reasonable
chance to respond and ship a fix before any public disclosure. There is no bug
bounty programme at this stage.

## Scope

In scope: the demo code in this repository, its local data handling,
import/export, and safety or privacy claims made by the interface and
documentation.

Out of scope: GitHub Pages and other third-party infrastructure (report those
to the provider), social-engineering of maintainers or users, and testing
against real people or real data. Never test against real users, real families,
or anyone else's device or browser profile.

## Historical pre-v0.8 security limits

- Data lives in browser local storage, unencrypted. Anyone with access to the
  device or browser profile can read it.
- Exported JSON files are unencrypted. Treat them as sensitive documents.
- There is no identity verification: names typed into the demo prove nothing
  about real people, and the activation simulation contacts nobody.
- Clearing site data deletes the local plan; export first if you want to keep a
  fictional test plan.

For the threat model and the controls required before any production launch,
see [docs/SECURITY.md](docs/SECURITY.md) and
[docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

## Compass candidate boundaries
Do not store real identity, medical, financial, access or private contact information. Public reference card inputs are limited to a role label, language, general instructions and review date; legacy encrypted records may still contain older fields. A local expiry record is not actual consent enforcement. Report failures in encrypted storage, recovery and access controls privately. Independent security review and live-provider integration remain mandatory before a shared production service.

## Experimental post-quantum packages
The staging-only package module uses native MLKEM768-X25519, AES-256-GCM and ML-DSA-65. It is not a reviewed E2EE service, a standardized HPKE/MLS protocol or a FIPS-validated implementation. No sensitive data; no fallback to weaker encryption. See [PQC security and threat model](docs/PQC_SECURITY.md).
