# Incident response and data-breach plan

For anything that threatens the sites or the people who use them: a leaked
password or token, someone else getting into an admin account, personal data
shown where it should not be, a defaced page, a fake site pretending to be us.
Ideas follow ISO/IEC 27035 (incident management). The legal duties come from
the PDPA 2010 as amended in 2024 (section 12B, data breach notification) and
the Personal Data Protection Commissioner's guideline on breach notification.

**Check the current PDPA guideline at https://www.pdp.gov.my/ before relying on
the times below.** They are what we understood in December 2026.

## 1. Spot and record (first hour)

- Whoever notices it tells the owner (README) straight away, privately
  (Discord DM or e-mail), not in a public channel.
- Open a private note with: time found (YYYY-MM-DD HH:MM, Malaysia time), who
  found it, what was seen, links/screenshots. Keep it updated.

## 2. Contain (as fast as possible)

| Problem | First move |
|---|---|
| Admin account taken over | Delete that person's `admins/{uid}` doc; disable the user in Firebase Auth; they change their Google password and turn on 2-step verification. |
| Secret leaked (webhook, token, key) | Revoke or rotate it at the provider first, then remove it from the code. A secret in git history stays visible: treat it as public forever. |
| Personal data publicly readable | Tighten the Firestore rule or remove the page, then check what was exposed and since when. |
| Page defaced or wrong content | Revert the commit on `main` (GitHub Pages republishes in minutes). |
| Fake site pretending to be us | Collect the link, warn members on Discord, report it to the host and, if it collects passwords or money, to MCMC / the police. |

## 3. Assess

Decide if **personal data** was involved (see `data-register.md`). If yes, it is
a **personal data breach**. Ask:

- Which data and how many people?
- Could it cause *significant harm*: e.g. contact details (WhatsApp numbers),
  data about players under 18, ISC "offence" records (sensitive under the PDPA),
  account access, or anything that could be used for fraud or harassment?

## 4. Notify

| Who | When | How |
|---|---|---|
| Personal Data Protection Commissioner | For a personal data breach: as soon as practicable, **within 72 hours** of finding it | The breach notification form/channel published on https://www.pdp.gov.my/ |
| The people affected | If significant harm is likely: **without unnecessary delay** (the guideline expects within 7 days of notifying the Commissioner) | Discord DM or the contact they gave us; say what happened, what data, what we did, what they should do (e.g. watch for scam messages) |
| Parents/guardians | If a player under 18 is affected and harm is likely | Through the player |
| Members generally | If the community needs to know (fake site, outage) | Discord announcement |

Notifications are written in English and Bahasa Malaysia.

## 5. Recover and learn

- Fix the root cause, then confirm the fix (re-run the Firestore emulator tests
  if rules changed).
- Within 2 weeks, write a short "what happened / why / what we changed" in
  the log below. Update `controls.md` if a control was missing.
- Keep breach records (no unnecessary personal data in them) for at least
  2 years.

## Incident log

**This repository is public.** Keep the real incident log in a private place
the owner controls (for example a private sheet in the master Google Drive),
never here: an open incident written in a public repo tells attackers where to
look. Columns to keep:

| Date found | Summary | Personal data? | Commissioner notified (date) | People notified (date) | Root cause fixed | Closed |
|---|---|---|---|---|---|---|
