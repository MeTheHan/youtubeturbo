# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `5.x` | ✅ Active |
| `< 5.0` | ❌ Upgrade to latest |

## Privacy & Security Guarantees

YouTube Turbo is designed with a minimal-privilege, zero-telemetry architecture:
- **100% local execution** — no external servers, no analytics, no remote code execution.
- **Minimal Manifest V3 permissions** — only `storage` (local preferences & benchmark baseline) and `declarativeNetRequest` (static C++ network-layer blocking rules).
- **No credential or cookie access** — YouTube Turbo never reads cookies, auth tokens, or personal watch history.

## Reporting a Vulnerability

If you discover a security issue (such as an XSS vector in the popup, unintended permission escalation, or an unsafe DOM/script hook):

1. **Do not** open a public issue with exploit details.
2. Report it privately using [GitHub Security Advisories](https://github.com/MeTheHan/youtubeturbo/security/advisories/new).
3. Include reproduction steps, browser version, and YouTube Turbo version.

We aim to acknowledge reports within **48 hours** and release a fix as soon as possible.
