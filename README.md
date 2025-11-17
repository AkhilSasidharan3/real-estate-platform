# Cloud-Based Real Estate Platform

Secure multi-milestone real-estate escrow powered by Solidity contracts, a React dashboard, and an Express/Mongo backend.

## Repo Layout
- `frontend/` – Vite + React UI (wallet connect, documents, notifications, contract actions)
- `backend/` – Express API (uploads, reviews, notifications, auth, event listener)
- `smart-contracts/` – Truffle project for `RealEstateEscrow.sol` with deploy/seed/export scripts
- `docker-compose.yml` – Mongo + Redis for local development (Mongo required for persistence)

## End-to-End Setup
1. **Contracts**
   - `cd smart-contracts && npm install`
   - Local chain: `npm run deploy:dev`
   - Sepolia: set `smart-contracts/.env`, then `npm run deploy:sepolia` (migrate → seed → export ABI/address)
2. **Backend**
   - Copy `backend/.env.example` → `.env` and fill in:
     - `MONGODB_URI`, `RPC_URL`, `CONTRACT_ADDRESS`
     - Auth seed: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_WALLET`
     - Storage guards: `REQUIRE_DB=true`, `MAX_UPLOAD_BYTES`, `ALLOWED_UPLOAD_MIME`
   - `cd backend && npm install && npm start`
   - Event listener (optional): `npm run listener` (exits if Mongo is unavailable when `REQUIRE_DB=true`)
3. **Frontend**
   - `frontend/.env`: set `VITE_API_BASE_URL`, `VITE_RPC_URL`, `VITE_CONTRACT_ADDRESS`
   - `cd frontend && npm install && npm run dev`

## Auth & Roles
- API exposes `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- A default admin is auto-seeded using `ADMIN_EMAIL`/`ADMIN_PASSWORD` when Mongo is live.
- JWTs (returned on register/login) must be sent as `Authorization: Bearer <token>` when Mongo/auth are enabled; routes fall back to open demo mode only when no DB is connected.
- CLI helper: `cd backend && npm run user -- create --email user@example.com --password secret --role buyer` to add users, and `npm run user -- token --email user@example.com --password secret` to print a JWT without using curl/UI.
- Admin UI (“Admin View” tab) includes a “Create Platform User” form so you can provision buyer/seller/arbitrator logins without using the CLI.

## Storage & Notifications
- `REQUIRE_DB=true` forces Mongo-backed persistence for documents, notifications, reviews, and admin activity. Endpoints return `503 database_required` instead of silently reading demo data if Mongo is down.
- Document uploads enforce file-size/type caps (`MAX_UPLOAD_BYTES`, `ALLOWED_UPLOAD_MIME`). Local uploads are deleted on failure; S3 uploads store MIME + storage metadata for downstream lifecycle policies.
- The on-chain listener refuses to run without Mongo when `REQUIRE_DB=true`, ensuring admin/notification feeds remain durable.

## Health Check
`GET /api/health` reports DB status, whether auth is enabled, contract address, storage mode, and the active upload limit to assist with monitoring.
