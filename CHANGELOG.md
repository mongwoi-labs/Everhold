# Changelog

## v0.9.9 — Quantum
- Add experimental recipient-bound native hybrid ML-KEM-768/X25519 encrypted packages using AES-256-GCM and ML-DSA-65 signatures; no algorithm downgrade. Verify independent public-key fingerprints before encryption or decryption.
- Add mandatory native crypto test workflow, threat model and compatibility gates. Public vault format remains unchanged; no live E2EE sharing or sensitive-data approval.


## v0.9.8 — Handover
- Add participant-controlled handover request, acknowledgment, return and cancellation in Go and PostgreSQL, plus typed transport and staging UI.
- Require active accepted consent, cancel outstanding handovers atomically on revocation, and add database, API and browser regression coverage. No duty transfer, private-data sharing or notifications are enabled.


## v0.9.7 — Circle
- Add a staging-only authenticated Guardian Circle UI with explicit creation, response, revocation, refresh and read-only permissions; real browser regression checks use synthetic accounts.
- Reject duplicate active consent requests and limit outgoing submissions to 20 per rolling 24 hours, including revoked requests. No notification or vault sharing is enabled.


## v0.9.6 — Session
- Authenticated session capability bootstrap and explicit encrypted snapshot review; require confirmation, local backup and remote validation before a download candidate can be applied. Public application remains local-only.
- Use unique Pages deployment artifacts per attempt and verify artifact visibility before deployment.


## v0.9.5 — Integrity
- Bind remote responses to the expected authenticated account and validate typed consent responses, participant membership and action correlation.
- Reject duplicate, missing, unknown and case-variant consent request fields. Add negative-path tests. Live collaboration remains disabled.


## v0.9.4 — Bridge
- Strict TypeScript encrypted-vault transport with bounded reads, conditional updates, explicit conflict errors and opaque consent operations. Staging only; no public sync is enabled.
- Add transport tests, reproducible compilation checks and dedicated-host integration requirements.


## v0.9.3 — Trust
- Add separate authenticated consent-request API and PostgreSQL RLS/transition migration with database lifecycle tests. Staging candidate only; no vault sharing, notifications or real identity-provider connection.
- Change a known vault passphrase using fresh salt and authenticated encryption, with compare-and-write protection; previous backups retain original keys.
- Guard competing deletion, save and lock operations; align local consent expiry and planning warnings. No account recovery or live collaboration claims.


## v0.9.2 — Compass
- Two-week local calendar, priority filters and sorting, explicit recurring task scheduling and bounded completion history. No automated task creation or notifications.
- Clear available/future capability boundaries and local-lock guidance. New planner controls localized in English and Bangla.
- Existing encrypted envelope and schema compatibility retained; no verified collaboration or sensitive-data approval.


## v0.9.1 — Atlas
- Replace scroll-dependent content reveals with always-visible sections; add six practical planning paths and three useful documentation cards with contributor links.
- Display the public release version, align PWA shortcuts and assets, prefer matching fresh online HTML and offer a safe reload on service-worker change.
- Test the deployed GitHub Pages subpath, documentation routes and visible public sections. No live collaboration or sensitive-data approval.


## v0.9.0 — Continuity
- Real action agenda, due dates and review queue, checklist editing, explicit completion and reopening, and task-count progress instead of weighted readiness scoring.
- Strict TypeScript calendar and checklist domain module; existing encrypted format retained. No cloud collaboration or live emergency activation; independent review remains outstanding.


## v0.8.1 — Foundation
- Strict TypeScript vault module compiled and verified before GitHub Pages publication.
- Go PostgreSQL adapter with forced row-level security, transaction-local owner context and conditional updates. Disposable PostgreSQL integration testing in CI; no production database provisioned.
- Fix SHA-256 checkout for backend workflow. Retain local-only Sanctuary interface and independent-review warning.


## v0.8.0 — Sanctuary local workspace candidate
- Add a compiled Go backend candidate with external identity introspection, owner-isolated encrypted envelopes, optimistic concurrency and a dedicated backend validation workflow. Not deployed or connected to the browser.
- Passphrase-derived AES-GCM encrypted local plan storage, explicit lock, encrypted backups and restore. Legacy plaintext remains separate unless explicitly migrated or removed.
- Remove sample-family insertion and activation simulation from public UI. Consent is owner-recorded only; no actual notification, identity verification or sharing.
- Restrict deployment artifacts and reference-server static files to public application content. Refine the locked dashboard and action library.
- Independent security, legal and accessibility review remains outstanding; sensitive information is out of scope.


## Documentation website refinement
- Replace raw Markdown project links with three responsive, branded documentation pages, shared appearance preference, cross-navigation and offline caching.
- Keep canonical repository Markdown and link to it from each public reading page; add browser and link regression checks.


## v0.7.2 — Spectrum
- Seven workspace accent palettes, coordinated light and dark surfaces, differentiated dashboard cards, sculpted SVG logo and dimensional text wordmark.
- Compact navigation and all existing planning controls preserved. Release-versioned brand assets and browser checks for palette variety and wordmark depth.


## v0.7.1 — Compact interface and release coherence
- Compact icon navigation and one-click theme switch, searchable 32-language library with expanded translated controls and labels.
- Versioned HTML entry assets and module dependencies prevent stale cached scripts from mixing with new markup.
- Browser interaction checks for theme, language selection, persistence, mobile navigation and offline reload. Full long-form and sensitive-content translations remain outstanding.


## v0.7.0 — Horizon
- New symbolic logo, persistent light/dark/system appearance, dimensional readiness gauge and milestone cards.
- Searchable language library with 32 choices and 30 navigation-only translation previews, English fallback.
- Professional planning copy, expanded bilingual guide and FAQ; preserve explicit privacy and fictional-data-only scope.
- Added language migration and offline asset tests. Full translations and browser/accessibility/security reviews remain outstanding.


## v0.6.0 — Daybreak light identity
- Replaced dark appearance with warm ivory, white, evergreen and botanical accents across all workspaces, dialogs and PWA branding.
- Refined serif headlines, readable text, icon-led responsive navigation, form and card contrast.
- Added bilingual mission, detailed Start here workspace, seven practical steps, and linked example scenario.
- Retained demo limits, data schema and continuity logic; added design and guide routing checks, refreshed offline cache.


## v0.5.1 — Focused workspaces and reliability
- Dedicated hash-routed workspaces, back navigation and keyboard heading focus.
- Fix blank record IDs and stage ceiling checks; require accepted owners and backups.
- Confirm demo replacement, removal and guardian consent/revocation actions.
- Localize readiness checks and status labels; add storage failure notices and native completion meter.
- Limit offline cache to public app shell; preserve it when deleting plan data.
- Add regression tests. Browser, complete localization and independent security review remain outstanding.


## v0.5.0 — Harbor experience (proposed)
- New held-thread logo, slate and seafoam design tokens, clearer cards and forms.
- Responsive navigation stays available on phones and tablets; location indicator follows hash navigation.
- Plan-completion wording and explicit unencrypted fictional-demo warning in English and Bangla.
- Offline cache revision; preserved schema and core simulation logic.
- Full-suite CI requested for the checked-out revision; browser and accessibility review still required.


All notable changes to Everhold are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Until 1.0.0, minor
versions may include breaking changes to the local data format; migrations are
noted explicitly.

## [0.4.0] — Unreleased

### Changed

- Complete visual redesign: matte-black editorial identity replacing the
  previous gradient/glass/orbit interface. Faint human-continuity symbols,
  hairline rules, numbered sections, and restrained pale-gold accent.
- New minimal Everhold logo: an open continuity circle held by three
  horizontal lines, forming an E, with a single pale-gold point.
- Removed orbit rings, floating chips, card tilt, gradient text, and the
  light theme; the signature appearance is completely dark.
- Service-worker cache upgraded to `everhold-v6`.

## [0.3.0] — Unreleased

### Changed

- Premium Everhold guardian-ring logo and transparent logo mark.
- Realistic layered 3D interface: glass depth, orbiting continuity visual,
  tactile cards, pointer tilt/parallax on suitable devices, section reveals,
  and a more premium Emergency Passport.
- Service-worker cache upgraded to `everhold-v5` so returning visitors receive
  the new design instead of an older cached page.

## [0.2.0] — Unreleased

A substantial upgrade of the local-first demo. Still browser-only: no accounts,
backend, notifications, or encryption, and real sensitive data must not be
entered in the public demo.

### Added

- Premium responsive interface with a dashboard showing readiness, gaps, and a
  suggested next action.
- Guided scenario onboarding for eight starting points: parent, caregiver,
  migrant worker, chronic illness, small business, pet owner, disaster
  household, and solo traveler.
- Dependents management.
- Guardian Circle with scoped permissions and disclosure stages.
- Richer responsibilities with search, filters, and warnings for incomplete or
  unassigned items.
- Nine continuity playbooks and an activation simulation with false-alarm
  cancellation.
- Emergency Passport with print and wallet-sized views.
- Substantial English/Bangla interface coverage.
- Accessibility improvements across core flows (see
  [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)).
- Undo for destructive actions.
- Public documentation set: security and privacy policies, contributing and
  governance guides, roadmap, architecture, accessibility, localization,
  activation, and legal-readiness documents.

### Changed

- Local data format upgraded to version 2, with migration of earlier demo data
  on load and on import.
- Export/import updated for the version 2 format; exported files remain plain,
  unencrypted JSON.

## [0.1.0]

### Added

- Initial local-first GitHub Pages demo: readiness score, dependents and
  responsibilities, Guardian Circle, playbooks, activation simulation,
  Emergency Passport print view, English/Bangla headline toggle, dark mode,
  local browser storage, JSON export/import, audit history, and offline PWA
  shell.
- Draft Continuum Protocol and initial project documentation.
