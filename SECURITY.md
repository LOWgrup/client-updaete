# Security policy

## Reporting a vulnerability

Report it privately to the maintainers at [CONTACT EMAIL - set before release]. Do not open a public issue for a vulnerability.

## Secrets in this source

- The source contains no private keys, access tokens, or API secrets. A scan for private-key blocks and common token formats found none.
- Refresh tokens are encrypted with Windows DPAPI (`src-tauri/src/dpapi.rs`, `accounts.rs`).
- `CURSEFORGE_API_KEY` is read from `.env` at build time. A key compiled into a distributed binary can be extracted, so ship only a key you are allowed to distribute, or leave it empty.
- The upstream invite signing key is not part of LOW CLIENT and must never be added.

## Known gaps (not fixed in this release)

- The Content Security Policy is disabled (`app.security.csp` is null in `tauri.conf.json`). A strict policy needs UI testing first.
- Dependencies have not been audited. `npm audit` and `cargo audit` were not run.
- The Rust backend has not been compiled or tested in this release.

## Supported versions

Only this source snapshot (0.2.0).
