# Security controls (statement of applicability, lite)

Based on the 93 controls of ISO/IEC 27002:2022 (published in Malaysia as
MS ISO/IEC 27002). We are a small volunteer community with static websites on
GitHub Pages and a Firebase back end, so many controls (physical offices, HR
screening, data centres) do not apply. The ones that do are below.

Status: ✅ in place · 🟡 partly · ⬜ to do · — not applicable

## Organisational controls

| # | Control | Status | How we do it / what is left |
|---|---|---|---|
| 5.1 | Policies for information security | ✅ | This folder, plus `/legal/` pages. Reviewed every December. |
| 5.2 | Roles and responsibilities | ✅ | Roles in Firestore `admins/{uid}.role`: `super-admin`, `dept-admin`, `isc-officer`, `paizshop-admin`. Owner named in README. |
| 5.3 | Segregation of duties | 🟡 | ISC cannot write Government citizen data and Government admins cannot write ISC clearance. One person holds super-admin: add a second trusted super-admin as a backup. |
| 5.9 | Inventory of information and assets | ✅ | `data-register.md`; repos listed below. |
| 5.10 | Acceptable use | ✅ | Terms of Use, community rules. |
| 5.12 | Classification of information | ✅ | Public / Staff-only / ISC-classified, shown in `data-register.md`. |
| 5.15 | Access control | ✅ | Firestore rules: public `get` by reference only, `list` admin-only; admin pages check role (`auth-guard.js`). |
| 5.17 | Authentication information | 🟡 | Passwords held by Firebase Auth / Google. Every admin should turn on 2-step verification on their Google account. |
| 5.18 | Access rights | 🟡 | Remove the `admins` doc the same day someone leaves a role. Review the `admins` list every December. |
| 5.19–5.23 | Suppliers and cloud services | ✅ | Processors listed in the Privacy Notice (Firebase, Formspree, Cloudflare, Discord, GitHub). Use only well-known providers (PDPA s.129). |
| 5.24–5.28 | Incident management | ✅ | `incident-response.md`. |
| 5.31 | Legal and regulatory requirements | ✅ | PDPA 2010 + 2024 amendments, CMA 1998, Computer Crimes Act 1997, Content Code. See project memory notes and `/legal/`. |
| 5.34 | Privacy and protection of PII | ✅ | Privacy Notice (EN + BM), `applications_private`, retention purge button in the dashboard. |
| 5.36 | Compliance with policies | 🟡 | Yearly review (README). |

## People controls

| # | Control | Status | How |
|---|---|---|---|
| 6.3 | Awareness and training | 🟡 | New admins read this folder and `gov/MAINTENANCE.md` before getting a role. |
| 6.5 | Responsibilities after a role ends | 🟡 | Remove the `admins` doc; rotate any shared secret they knew. |
| 6.6 | Confidentiality | ✅ | ISC records and the private WhatsApp log are never published (phone numbers, real names, coordinates, keypasses). |
| 6.8 | Reporting security events | ✅ | `/legal/#report`, `/legal/security/`, `security.txt`. |

## Physical controls

— Not applicable (no offices or servers of our own). Admins keep their own
devices locked and do not stay signed in on shared computers (7.9, 7.10).

## Technological controls

| # | Control | Status | How / what is left |
|---|---|---|---|
| 8.2 | Privileged access rights | 🟡 | `super-admin` only where needed; ISC officers cannot manage gov admins. Left to do: the Firestore rules still treat an `admins` doc with **no** `role` as `super-admin` (`adminRole()`, `psIsAdmin()`). Give every admins doc an explicit role, then change that default to "no access". |
| 8.3 | Information access restriction | ✅ | Contact details only in `applications_private` (gov admins). |
| 8.4 | Access to source code | ✅ | Repos are public by design; only collaborators can push. No secrets in code. |
| 8.5 | Secure authentication | ✅ | Firebase Auth; login page fixed so credentials can never leak into the URL. |
| 8.8 | Technical vulnerabilities | ✅ | `vulnerability-handling.md`. In the December review, check each repo's GitHub "Security" tab and update the Firebase SDK version the pages load. |
| 8.9 | Configuration management | 🟡 | Firestore rules are not in a repo. Keep the latest reviewed copy somewhere the owner controls and note the date of each publish. |
| 8.10 | Information deletion | ✅ | Dashboard "Purge rejected > 90 days"; shop orders after 12 months (manual: do it in the December review). |
| 8.12 | Data leakage prevention | 🟡 | Secrets have been committed to repos in the past. Every secret that was ever in git history must be treated as public and revoked at its provider; removing it from the code is not enough. |
| 8.13 | Information backup | ⬜ | Export Firestore (or copy key collections) before big changes and every December. |
| 8.15 | Logging | ✅ | `citizen_logs` is append-only (no update/delete). |
| 8.16 | Monitoring | 🟡 | Check Firebase usage and Auth sign-ins monthly for anything odd. |
| 8.20–8.21 | Network security | ✅ | HTTPS only (GitHub Pages enforces it). |
| 8.23 | Web filtering | — | Not applicable. |
| 8.24 | Cryptography | ✅ | HTTPS everywhere; no home-made crypto. |
| 8.25–8.28 | Secure development and coding | ✅ | Escape all user text before putting it in HTML (`esc()` helpers); no `innerHTML` with raw input; validate redirects. |
| 8.29 | Security testing | 🟡 | Firestore rules tested with the emulator before publishing (22 tests, Dec 2026). Run them again after each rules change. |
| 8.32 | Change management | ✅ | All changes go through pull requests and are reviewed before merge. |
| 8.33 | Test information | ✅ | Never use real players' data in tests. |
