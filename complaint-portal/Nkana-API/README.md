# Nkana Water Digital API (local development)

Needs Node.js 20+ and PostgreSQL installed on Windows. Run in PowerShell.

## 1. Install
```powershell
cd services\api
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env   # set the database password and SEED_ADMIN_PASSWORD
```
URL-encode symbols such as @ # : / in the DATABASE_URL password.

## 2. Create the database
```powershell
$env:Path += ";C:\Program Files\PostgreSQL\17\bin"   # match your version
psql -U postgres -h localhost -c "CREATE ROLE nkana_dev LOGIN CREATEDB;"
psql -U postgres -h localhost -c "\password nkana_dev"
createdb -U postgres -h localhost -O nkana_dev nkana_water_digital_dev
```
CREATEDB lets Prisma make its temporary shadow database.
**If the database already exists with tables, do not run these or the migration yet.**
`migrate dev` may ask to reset it, which deletes the data.

Keep PostgreSQL private:
```powershell
psql -U postgres -h localhost -c "ALTER SYSTEM SET listen_addresses = 'localhost';"
Restart-Service postgresql*   # PowerShell as Administrator
```

## 3 to 6. Migrate, seed, run, test
```powershell
npm run migrate -- --name init
npm run seed
npm run dev     # restarts on source changes; restart by hand after editing .env
npm test
```
Check http://localhost:1999/api/v1/health. Commit the `prisma/migrations` folder.

## Physical Android phone
1. Run `ipconfig` and note the Wi-Fi IPv4 address, e.g. 192.168.1.20.
2. In the API `.env` set `HOST=0.0.0.0`.
3. In the Expo app's `.env`: `EXPO_PUBLIC_API_URL=http://192.168.1.20:1999/api/v1`, then `npx expo start -c`.
4. Allow the port on Private networks only (Administrator):
```powershell
New-NetFirewallRule -DisplayName "Nkana API dev" -Direction Inbound -Protocol TCP -LocalPort 1999 -Action Allow -Profile Private -RemoteAddress LocalSubnet
```
Phone and PC must be on the same trusted Wi-Fi. Never open port 5432. Set HOST back to 127.0.0.1 afterwards.
Traffic is plain HTTP, so use test accounts only. A standalone Android build may block HTTP.

The mobile app sends `x-client: mobile` at login, then `Authorization: Bearer <token>`.
The employee portal uses cookies: `fetch(url, { credentials: 'include' })`.

## Development vs production
| Setting | Development | Production |
|---|---|---|
| Transport | HTTP | HTTPS required |
| COOKIE_SECURE | false | true |
| CORS_ORIGINS | localhost:5173 | your HTTPS portal |

Production also needs a proxy setting (`trust proxy`) for correct rate limiting and IPs,
a shared rate-limit store if you run several instances, and backups.
SameSite=Lax assumes the portal and API share the same site (e.g. subdomains of one domain).
