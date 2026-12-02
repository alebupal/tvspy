# Security Policy

## Supported Versions

Only the latest minor release line receives security fixes and dependency updates:

| Version | Supported          |
| ------- | ------------------ |
| 3.2.x   | :white_check_mark: |
| < 3.2.0 | :x:                |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

If you discover a security vulnerability in **TVSPY**, please report it privately using GitHub Security Advisories:

- 👉 **[Report a vulnerability privately](https://github.com/alebupal/tvspy/security/advisories/new)**

*(Reports are welcome in **English** or **Spanish**.)*

### What to Include

To help us investigate and resolve the issue quickly, please include:

- A clear description of the vulnerability and its potential impact.
- Step-by-step reproduction instructions, proof-of-concept request/payload, or affected route/file.
- Your deployment environment (TVSPY version, Docker vs. local Node.js, reverse proxy configuration).
- Any suggested remediation or mitigation, if you have one.

### Response Timeline

- **Acknowledgement:** Within **72 hours** of receiving your report.
- **Triage & Assessment:** Within **7 days**, we will confirm severity and whether the issue is accepted.
- **Fix & Disclosure:** For accepted vulnerabilities, we aim to release a patched version and publish a coordinated advisory as soon as a fix is verified, crediting the reporter if desired.

## Security Architecture Highlights

TVSPY implements the following baseline controls:

- **Input Validation & Parameterized Queries:** SQLite queries use parameterized statements, and IP/URL lookups validate formats (`net.isIP`, `http:`/`https:` schemes) before performing outbound requests.
- **HTTP Security Headers:** Both Nginx and the Express backend set defensive headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`), and disable `X-Powered-By` / `server_tokens`.
- **Optional PIN Lock Screen:** Frontend session lock support (`PinLockScreen`) with configurable expiration for shared environments.
- **Dependency Hygiene:** Automated dependency audits (`npm audit`) and lockfile overrides to keep transitive dependencies patched.

## Self-Hosting Security Recommendations

TVSPY is designed to monitor a local or private TVHeadend server. When deploying TVSPY:

1. **Do not expose TVSPY directly to the public internet without authentication:** Use a reverse proxy (Nginx Proxy Manager, Traefik, Caddy) with HTTPS and an authentication layer (Basic Auth, Authelia, Authentik, or VPN/Tailscale) if accessed remotely.
2. **Protect sensitive credentials:** TVSPY stores TVHeadend, Telegram bot, and webhook credentials in its SQLite database (`tvspy-backend/src/database/file/database.db`). Restrict filesystem permissions to this file and backups.
3. **Keep TVHeadend on a private network:** Avoid exposing TVHeadend ports (`9981`/`9982`) publicly; use internal Docker networking or a private LAN/VPN.
4. **Keep updated:** Update to the latest Docker image / GitHub release (`v3.2.x`) to receive security and dependency patches.
