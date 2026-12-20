# Post-quantum encrypted package — experimental review candidate

This is a client-side, single-recipient offline transfer module, not a deployed messaging protocol. It uses native WebCrypto (no hand-written cryptographic primitives or CDN dependencies). Existing encrypted vault v1 is unchanged and remains readable.

## Suite

- Hybrid KEM: MLKEM768-X25519 (X-Wing, ML-KEM-768 + X25519); ML-KEM is standardized in NIST FIPS 203.
- Payload encryption: AES-256-GCM with a fresh 96-bit random nonce and 128-bit tag; native KEM encapsulation imports the shared secret directly as a nonextractable AES key.
- Sender signature: ML-DSA-65 (NIST FIPS 204), signing canonical ciphertext and all routing/algorithm fields.
- Identity: SHA-512 fingerprint of the canonical public-key bundle, independently verified by participants through an authenticated channel. Never trust a fingerprint obtained solely from the same untrusted message.
- Strict size, algorithm, identity, canonical encoding and signature checks. Verify before decapsulation. Unsupported native crypto fails closed.

## Threat model and limits

A relay does not receive plaintext or private keys. This candidate uses a custom package framing, not standardized HPKE/MLS and not FIPS-validated software. It requires independent cryptographic review and cross-runtime interoperability checks. Recipient keys are temporary, nonextractable handles held in memory only; ending the session makes old packages inaccessible if no key remains. Disposal blocks subsequent operations but cannot guarantee immediate memory erasure. JavaScript strings cannot be reliably zeroized. A compromised endpoint or malicious website script defeats client-side encryption. No authenticated key directory, device enrollment, persistent key recovery, replay detection, forward secrecy against later recipient-key compromise, group rekeying or metadata protection is provided. A signed package is not legal consent and does not grant vault access. Do not use real personal data. No automatic key fallback or migration.

Existing passphrase vault uses PBKDF2-SHA256 (600,000 iterations) and AES-256-GCM. Its security also depends on passphrase entropy. Adding an asymmetric KEM does not strengthen a weak passphrase. Cloud synchronization remains disabled; the new module is intentionally outside public Pages assets.

## References

- https://csrc.nist.gov/pubs/fips/203/final
- https://csrc.nist.gov/pubs/fips/204/final
- https://developer.chrome.com/docs/modern-web-guidance/guides/security/client-side-encryption
- https://nodejs.org/download/release/v26.11.1/docs/api/webcrypto.html

Native crypto CI is separate from Node 22 application CI and must pass before release. No emulated algorithms.
