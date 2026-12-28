# Customer mobile: authentication, authorization and demo removal

## What changed
**Mobile (`apps/mobile/src`)**
- `constants/config.ts`: mock data is OFF unless a *development* build sets `EXPO_PUBLIC_USE_MOCK=true`. It cannot be enabled in a production build. No server address fallback outside development.
- `services/api.ts`: one request function. Token in the secure store (device-only, when unlocked). Any 401 on a signed-in call ends the session in one place. 20 s timeout. Public login calls never end a session. Paths no longer contain `/api`; the base URL carries the prefix.
- `services/session.ts` (new): validates the stored token with `GET /auth/me` on launch. 401 or 403 clears the token and signs out. Offline keeps the token and shows a retry screen. `signIn` keeps a token only if `/auth/me` accepts it. `signOut` wipes cached account data.
- `components/common/SessionGate.tsx`, `CustomerDataGate.tsx` (new) and the `(app)` and `service` layouts: every tab and every service route needs a validated session and loaded account data.
- `components/services/OwnerOnly.tsx` (new): tenants see a clear message on owner-only screens (payments, profile, applications). The API enforces this; the screen only explains it.
- `services/customerApi.ts` (new) replaces `simulatedApi.ts` (deleted): payments, complaints, leak reports, applications, profile and phone change are real API calls. No account id is ever sent.
- `services/customerStore.ts`: loads profile, bills and transactions from the API (mock only with the dev flag).
- Payment screen: success is shown only for `completed`; `pending` says it is waiting for confirmation; `failed` shows the reason.
- Removed: `DEMO_OTP`, the demo code line in the OTP dialog, "demonstration/simulated/prototype" notices, the Prepaid/Postpaid demo toggle, the "numbers ending in 00" rule, client-side reference and token generators (`utils/reference.ts`).
- Complaint form: the account number is shown read-only and is not sent.

**API (`services/api/src/customer`) - an ORM-independent authorization layer**
- `tokens.ts`: customer JWTs (HS256 only, issuer, audience, `typ: "customer"`). Staff tokens are rejected.
- `guards.ts`: `requireCustomer` (401 for bad/expired/foreign tokens or a removed link, 403 for pending/revoked), `can(operation)` (role check), `rejectForeignAccount` (403 if a request names another account).
- `permissions.ts`: the owner/tenant policy in one place.
- `routes.ts`, `schemas.ts`: every endpoint in `docs/CUSTOMER_API_CONTRACT.md` with validation and guards.
- `service.ts`: the interface your data layer implements. Default = every method answers **501 "not available yet"**. Nothing pretends to work.

## NOT done (needs your repository)
1. I could not see your repo, Prisma schema or route files. **No existing API file was edited.** The router and guards are new code you mount.
2. `CustomerService` has no implementation. Until each method is written (Prisma, scoped by `ctx.accountId`), the app shows "not available yet" for: profile, dashboard, bills, transactions, consumption, notifications, complaints, leak reports, applications, profile and phone changes, and payments.
3. Online payments need a provider integration (MTN, Airtel, bank), webhooks to confirm, and idempotency. Not built.
4. Your existing `/auth/lookup`, `/auth/otp/request`, `/auth/otp/verify` and `/auth/me` were not changed. Make sure they: issue tokens with `signCustomerToken` (and not for pending members), never log or return the code, send it through your real SMS service, and return the `/auth/me` shape in the contract.
5. File uploads (leak photo, application documents) need a multer-style middleware passed as `upload`, plus safe storage.
6. `npx expo lint` and your own API test/build were not run (no access to your project configuration).
7. Mock data files still ship inside the production bundle (unused). To remove them from the binary, load them with `require` inside an `if (__DEV__)` branch.
8. The tenant/owner rules are my assumption. Confirm them.

## Wire the API (once)
```ts
import { createCustomerRouter } from "./customer";

app.use("/api/v1", createCustomerRouter({
  repo: membershipRepo,            // below
  auth: { secret: process.env.CUSTOMER_JWT_SECRET!, issuer: process.env.CUSTOMER_JWT_ISSUER!, audience: process.env.CUSTOMER_JWT_AUDIENCE! },
  service: customerService,        // your Prisma implementation of CustomerService
  upload: { single: (f) => multerUpload.single(f), array: (f, n) => multerUpload.array(f, n) },
}));
```
Membership repo with Prisma (model and field names are ASSUMPTIONS; match your schema):
```ts
const membershipRepo: MembershipRepo = {
  async findMembership(userId, accountId) {
    const m = await prisma.accountUser.findUnique({
      where: { accountId_userId: { accountId, userId } },
      select: { role: true, status: true, account: { select: { accountNumber: true } } },
    });
    return m ? { role: m.role, status: m.status, accountNumber: m.account.accountNumber } : null;
  },
};
```
Every service method must filter by `ctx.accountId` (and `ctx.userId` for per-user data). Never read an id from the body.

## Environment variables
| Where | Name | Purpose |
|---|---|---|
| API | `CUSTOMER_JWT_SECRET` | At least 32 random bytes. **Different from the staff/employee secret.** |
| API | `CUSTOMER_JWT_ISSUER`, `CUSTOMER_JWT_AUDIENCE` | Token issuer and audience, e.g. `nkana-api`, `nkana-customer-app`. Staff use a different audience. |
| API | `CUSTOMER_JWT_EXPIRES_IN` | Optional, default `12h`. |
| Mobile | `EXPO_PUBLIC_API_URL` | Required for production builds. Includes the prefix, e.g. `https://api.example.com/api/v1`. |
| Mobile | `EXPO_PUBLIC_USE_MOCK` | Development builds only. Leave unset. |

Local development: `EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:1999/api/v1` (a phone cannot use `localhost`).

## Tests
Mobile (`apps/mobile`): `npm i -D vitest` then `npx vitest run` - 23 tests: mock flag off by default and impossible in production, API client (token header, 401 handling, public calls, network errors, missing address), session (restore, expired, 403, offline keeps token, signIn/out).
API (`services/api`): `npm i -D vitest supertest @types/supertest` then `npx vitest run` - 29 tests: missing, garbage, expired, wrong-secret, `alg: none`, wrong-audience, staff and untyped tokens; removed link; pending and revoked members; owner and tenant permissions; another account via query or body; notification ids of another account; wrong and malformed OTP; 501 for unimplemented features.
Not covered: OTP request/verify and `/auth/me` in your existing auth code (add tests there when you wire step 4 above).

Results in my sandbox (Expo 58.1.4, React Native 0.89.1, Node 22): mobile `tsc --noEmit` clean, 23/23; API `tsc` clean, 29/29. The mobile baseline had no failures before my change.

## Search results
| Term | Result |
|---|---|
| `NW-2026-001` | Only in dev-only mock files `data/mockCustomer.ts`, `data/mockDashboardData.ts`, and a comment in `screens/LoginScreen.tsx` (not logic; edit the comment). None in auth code. |
| `presentation-demo-token` | Not present. |
| `DEMO_OTP` | Removed. |
| `simulatedApi` | File deleted; no references. |
| "no real system", "simulated", "prototype" (user-visible) | Removed. |
| "demonstration", "demo" | Removed from the UI. Remain only in comments inside dev-only mock files and one test helper comment. |
| `USE_MOCK_DATA` | `constants/config.ts` (dev opt-in) and 4 services that read it (`customerStore`, `accountService`, `notificationStore`, `consumptionService`) plus tests. All are development-only opt-in. |
