# Personal data register (record of processing)

Follows the privacy principles of ISO/IEC 29100 and the PDPA 2010 (as amended
in 2024). Every row must match the public Privacy Notice (`/legal/privacy/`).
If you add a form, a Firestore collection or a new service, add a row here
**and** update the Privacy Notice (bump `legal.privacy_version`).

Classification: **Public** = anyone can read · **Staff** = signed-in admins with
the right role · **ISC** = ISC officers only.

## Firestore (project `the-legend-of-legiona-the-lol`)

| Store | Personal data | Purpose | Who can read | Class | Kept for |
|---|---|---|---|---|---|
| `applications/{ref}` | IGN, call name, tier, status (no contact) | Citizenship review; public status check by reference | Public `get` by reference; admins `list` | Public by ref | Rejected/withdrawn: ≤ 90 days after decision |
| `applications_private/{ref}` | Discord username or WhatsApp number, admin note, privacy-notice version, consent time | Contact the applicant | `super-admin`, `dept-admin` | Staff | As above; citizens: until 90 days after citizenship ends |
| `citizens_private/{id}` | IGN, tier, wallet, notes, claimed Google UID | National ID register | Admins, the owner, ISC officers (read) | Staff | While citizen; IGN removed on request |
| `citizens_public/{id}`, `citizen_usernames/{name}` | ID number, IGN, status | Public ID verify, IGN-exists check | Public `get` only | Public by key | While citizen |
| `citizens/{id}` (legacy) | Old copy of citizen data | Backup only | Admins | Staff | **Delete once nothing reads it** |
| `citizen_logs/{id}` | Admin e-mail, action, IGN | Audit trail | Admins, ISC officers | Staff | No limit set yet: decide at the next review and add it to the Privacy Notice |
| `admins/{uid}` | Admin e-mail, role | Access control | Admins | Staff | While in role |
| `isc_registry`, `isc_clearance`, `isc_dossiers`, `isc_standing` | IGN-linked notes about in-game events, clearance level, standing | In-game security roleplay and moderation | ISC officers; `isc_standing` (summary only) also gov admins | ISC | Reviewed every 12 months |
| `isc_board/{id}` | Officer e-mail on each entry | ISC intel panels | ISC officers | ISC | Until edited/removed |
| `paizshop_orders/{id}` | IGN, Discord username, delivery location/coordinates, items | Deliver in-game orders | `paizshop-admin`, super-admin | Staff | 12 months after the order |
| `paizshop_order_status/{id}` | Status only | Customer checks order status | Public `get` by order ID | Public by key | With the order |
| `analytics/*` | None (counts only) | Page statistics | Admins | Staff | Indefinitely |

## Other services

| Service | Personal data | Purpose | Kept for |
|---|---|---|---|
| Formspree → Government inbox | Copy of the citizenship form (IGN, contact) | E-mail notice to the Government | Delete e-mails on the same schedule as `applications` |
| Cloudflare Worker `paiz-orders` → Discord staff channel | Order details | Tell shop staff about new orders | Delete Discord messages 12 months after the order |
| Firebase Authentication | E-mail, Google UID, display name, photo | Sign-in | Until the account is deleted |
| Browser storage (localStorage/sessionStorage) | No personal data: language choice, "counted today" flag, ID-card cache | Remember settings | On the user's device |

## Never collect

Real full name, MyKad / IC or passport number, address, school, date of birth,
bank or payment details, photos of people, health, religion or political
opinion. The WhatsApp log export on the project drive is **private**: never
publish phone numbers, real names, coordinates or keypasses from it.

## Data-subject requests (PDPA)

Answer access, correction and deletion requests within **21 days**. Log each one
privately (same place as the incident log, not in this public repo) with: date
received, type (access / correction / deletion / withdraw consent), date done.
