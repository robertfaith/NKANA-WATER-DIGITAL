# Customer API contract (what the mobile app calls)

Base URL = `EXPO_PUBLIC_API_URL`, which includes the version prefix, e.g. `http://192.168.1.20:1999/api/v1`.
All endpoints except the three `auth` ones below need `Authorization: Bearer <customer token>`.
The account is ALWAYS taken from the token. The app never sends an account id or account number.

Errors are `{ "message": string, "code"?: string }`.
- 401: token missing/invalid/expired, or the user has no link to the account. The app signs the user out.
- 403: the link is pending or revoked, or the role may not do this. The app shows the message and stays signed in.
- 422/400: validation or a wrong code. **Never 401 for a wrong code on a signed-in action.**
- 501 `NOT_AVAILABLE`: the feature has no backend yet. The app shows the message, never a fake success.

## Public (no token) - exist in your API already; check them against this
| Method | Path | Body | Response |
|---|---|---|---|
| POST | /auth/lookup | `{ meterOrAccount }` | `{ accountNumber, maskedPhone \| null }` |
| POST | /auth/otp/request | `{ accountNumber, method: "registered"\|"update"\|"tenant", phone? }` | `{ ok: true }` |
| POST | /auth/otp/verify | `{ accountNumber, method, phone?, code }` | `{ status: "approved", token }` or `{ status: "pending" }`. Wrong code: 401. |

Requirements: the code is never returned or logged; the token comes from `signCustomerToken`; no token is issued for pending members.

## Signed in
| Method | Path | Role | Request | Response (mobile type) |
|---|---|---|---|---|
| GET | /auth/me | owner, tenant | | `{ userId, phone, accountNumber, customerName, role }` |
| GET | /account/profile | owner, tenant | | `Customer` (types/services.types.ts, includes `role`) |
| GET | /account/dashboard | owner, tenant | | `DashboardData` (types/dashboard.types.ts) |
| GET | /account/bills | owner, tenant | | `Bill[]`, newest first |
| GET | /account/transactions | owner, tenant | | `PaymentRecord[]` |
| GET | /account/consumption?period=day\|week\|month&offset=0 | owner, tenant | | `ConsumptionSummary` (types/consumption.types.ts). The app only asks for `month` until meters send daily readings |
| POST | /account/profile | owner | `{ email, address }` | `Customer` |
| POST | /account/profile/phone/otp | owner | `{ phone }` (9 digits) | `{ ok: true }`. Sends a code to the NEW number. |
| POST | /account/profile/phone/verify | owner | `{ phone, code }` | `Customer`. Wrong code: 422 `INVALID_CODE`. |
| POST | /payments | owner | `{ amount, method: "mtn"\|"airtel"\|"zamtel"\|"bank", kind: "bill"\|"credit", payerNumber? }` | `PaymentResult` with `status: "completed"\|"pending"\|"failed"`. Only "completed" after the provider confirms. |
| GET | /notifications | owner, tenant | | `AppNotification[]` |
| POST | /notifications/read-all | owner, tenant | | any 2xx JSON |
| POST | /notifications/preferences | owner, tenant | `{ category, enabled }` | any 2xx JSON |
| POST | /notifications/:id/read, /delete, /restore | owner, tenant | | any 2xx JSON. Another account's id: 404. |
| POST | /complaints | owner, tenant | multipart: `category, subject, description, contactNumber, photo?` | `{ reference, submittedAt }` |
| POST | /leak-reports | owner, tenant | multipart: `leakType, location, description, contactNumber, latitude, longitude, accuracyMetres, photo` (photo and GPS required, accuracy at most 50 m) | `{ reference, submittedAt }` |
| POST | /sewer-reports | owner, tenant | multipart: `problemType, location, description, contactNumber, overflowing ("true"/"false"), latitude, longitude, accuracyMetres, photo` (photo and GPS required, accuracy at most 50 m) | `{ reference, submittedAt }` |
| POST | /applications | owner | multipart: `fullName, nrc, phone, email, propertyAddress, applicationType, documents[]` (max 3) | `{ reference, submittedAt }` |

Roles are defined in one place: `services/api/src/customer/permissions.ts`. The owner/tenant split above is an
ASSUMPTION to confirm with Nkana Water.

## Data the API must have (no migration is included: your Prisma schema was not visible)
Account membership (user, account, role, status active/pending/revoked), bills with line items, payments/transactions
(with provider reference and status), meter readings (for consumption), notifications (per user, with read/deleted
state and preferences), complaints, leak reports (+ stored photo), applications (+ stored documents), and a short-lived
store for phone-change codes (hashed, expiring, attempt-limited). Check which of these your schema already has.
