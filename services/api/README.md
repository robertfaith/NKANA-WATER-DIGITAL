# Nkana Water: login API setup

## 1. Install (in services/api)
    npm i express cors helmet pg jsonwebtoken zod express-rate-limit dotenv
    npm i -D typescript tsx @types/node @types/express @types/cors @types/pg @types/jsonwebtoken

Scripts for package.json:
    "dev":   "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"

## 2. Fix the build output
Your src/ contains server.js, server.d.ts and *.map: tsc is emitting next to the source.
In tsconfig.json set  "rootDir": "src", "outDir": "dist", "esModuleInterop": true,
then delete src/*.js, src/*.d.ts and src/*.map.

## 3. Environment
Move .env OUT of src/ into services/api/ (next to package.json), copy keys from .env.example,
and make sure .env is in .gitignore.

## 4. Database
    psql -d nkana_water -f sql/schema.sql

## 5. Run and test
    npm run dev
    curl -X POST localhost:4000/api/auth/lookup -H "Content-Type: application/json" -d '{"meterOrAccount":"NW-2026-001"}'
    curl -X POST localhost:4000/api/auth/otp/request -H "Content-Type: application/json" -d '{"accountNumber":"NW-2026-001","method":"registered"}'
    # the code is printed in the API console (dev only), then:
    curl -X POST localhost:4000/api/auth/otp/verify -H "Content-Type: application/json" -d '{"accountNumber":"NW-2026-001","method":"registered","code":"123456"}'
