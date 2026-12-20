# Guardian Circle integration component

This folder is deliberately excluded from GitHub Pages and the reference server public routes. On a separately reviewed staging host, import `mountGuardian` and its stylesheet. Provide the verified result of `connectBridge` from an actual identity-provider session, not a user-supplied account reference or token pasted into a form.

```js
const {session, client} = await connectBridge(trustedOrigin, getAccessToken);
const dispose = mountGuardian(root, session, client);
// On sign-out/account switch: dispose(); invalidate the identity session.
```

Refresh is explicit. The UI handles incoming/outgoing requests, read-only sessions, expiry, confirmation and uncertain outcomes. It sends opaque references only. It never sends an invitation, grants vault access or makes an emergency handover. Dispose prevents subsequent UI updates; already-dispatched network mutations cannot be undone by disposing. Tests use a synthetic session, not a live identity provider. Do not deploy for sensitive records.

## Handover interface
Import mountHandover from handover.js and reuse guardian.css. It accepts the verified host session and Bridge client. It displays participant-specific actions, requires confirmation, and disables stale actions on failure. Use separate root elements for Guardian and Handover components; dispose both on sign-out. The UI records acknowledgment/return only and does not send notifications or grant authority. This component is excluded from public hosting.

## Experimental post-quantum package module
`quantum.js` exposes `createIdentity()`. Its returned object contains a public-key bundle and SHA-512 fingerprint plus seal/open/dispose operations. Private key handles are nonextractable and held in memory only. Verify each participant's fingerprint independently, exchange only public bundles and encrypted packages, and keep the recipient session alive until opening. Do not use real records. No hosted integration, replay prevention or key recovery is included. See [PQC security](../docs/PQC_SECURITY.md).
