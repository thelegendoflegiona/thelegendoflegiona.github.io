# Security & privacy management (internal)

These files are **not published on the website** (`docs` is in `_config.yml` →
`exclude`), but **the repository itself is public**: never write secrets, open
vulnerabilities, incident details or anyone's personal data here. Logs go in a
private place the owner controls.
They are The LoL's lightweight information-security and privacy management
system, modelled on international standards adopted in Malaysia. They are for
the people who run the sites: Government admins, ISC officers and Paiz™ Corp
managers.

> **We are not certified.** Nothing here has been audited by SIRIM QAS
> International or any certification body. Never write "ISO certified",
> "SIRIM certified" or use a certification mark anywhere on the sites.
> The public wording is on `/legal/#standards`.

| File | What it is | Standard it follows |
|---|---|---|
| [controls.md](controls.md) | Which security controls we use, and which are still to do | MS ISO/IEC 27001, MS ISO/IEC 27002 (control numbers from ISO/IEC 27002:2022) |
| [data-register.md](data-register.md) | Every place personal data is stored, why, who can see it, how long it is kept | ISO/IEC 29100, PDPA 2010 (as amended 2024) |
| [incident-response.md](incident-response.md) | What to do when something goes wrong, including PDPA data-breach notification | ISO/IEC 27035 ideas, PDPA s.12B |
| [vulnerability-handling.md](vulnerability-handling.md) | How we handle security reports from outsiders | ISO/IEC 29147, ISO/IEC 30111 |

Public pages that must stay in step with these files:

- `/legal/privacy/` (Privacy Notice), `/legal/terms/`, `/legal/security/`
- `/.well-known/security.txt` (RFC 9116). **Its `Expires:` line must be renewed
  before it passes (it is 2027-12-01).** When you renew it, bump
  `legal.security_updated` in `_config.yml`.
- Firestore security rules (kept outside the repos; latest reviewed copy was
  prepared in Dec 2026).

## Owner and review

- **Owner:** the President / lead super-admin of The LoL Government.
- **Review:** once a year (every December), and after any incident. In the
  review: walk through `controls.md`, check every row of `data-register.md`
  still matches what the sites do, run the accessibility check, renew
  `security.txt`, and purge data that is past its retention date.

## Review log

| Date | By | Notes |
|---|---|---|
| 2026-12-20 | Initial version (Claude Code, for Faiz) | Written with the Malaysian-law and ISO alignment work. |
