# Helusic Backend
<!-- Updated -->
Express + MongoDB API for the Helusic music platform.

## 1. Install
```bash
npm install
```

Copy `.env.example` to `.env`, then set:
- `MONGO_URI`: your MongoDB Atlas connection string (replace placeholders)
- `JWT_SECRET`: long random secret
- `CLIENT_URL`: comma-separated frontend/admin origins
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: initial admin account
- SMTP settings to enable email sending

## 2. Run
```bash
npm run dev
```
API runs on `http://localhost:4000`.

Create or reset admin:
```bash
npm run create-admin
```

## API overview
All paths below are prefixed with `/api`.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register |
| POST | `/auth/login` | Public | Login |
| GET | `/auth/me` | User | Current account |
| GET/PUT | `/users/profile` | User | Profile |
| PUT | `/users/password` | User | Change password |
| GET | `/users/membership` | User | Membership history |
| GET | `/ads` | Public | Active ads; active premium users receive an empty list |
| POST/PUT/DELETE | `/ads` | Admin | Manage ads; `durationDays` auto-calculates expiry |
| GET | `/plans` | Public | Active plans |
| GET/POST/PUT/DELETE | `/plans` | Admin | Manage plans |
| GET | `/memberships/me` | User | Current membership |
| PATCH | `/memberships/users/:userId` | Admin | Grant membership |
| POST | `/feedback` | User | Send feedback |
| GET | `/feedback/mine` | User | Own feedback |
| GET/PATCH | `/feedback` | Admin | View/update feedback |
| POST | `/email/send` | Active paid user | Send email subject to plan email limit |
| GET | `/email/history` | Active paid user | Email history |
| GET | `/admin/stats` | Admin | Dashboard stats |
| GET | `/admin/users` | Admin | Users list |
| DELETE | `/admin/users/:userId` | Admin | Delete user |
| PATCH | `/admin/users/:userId/membership` | Admin | Grant membership |
| POST | `/admin/emails/send` | Admin | Admin email |

### Important notes
- This backend does **not** include a payment gateway. `/memberships/activate` deliberately rejects direct activation; connect a payment provider and verify its server-side webhook before activating paid plans. Admin can grant memberships for testing/support.
- A plan's `emailLimit` controls premium email allowance. `0` means unlimited.
- Ad placements accepted: `home`, `sidebar`, `player`, `top`, `middle`, `bottom`. Your frontend/admin must use the same placement names.
- Ads expire at `startsAt + durationDays`; expired ads are deactivated when the public ads endpoint is requested.
- Configure Cloudinary or another trusted image host in the admin app if image uploads are required; this backend accepts an `imageUrl` supplied by admin and does not expose an insecure arbitrary file upload endpoint.
- Use HTTPS and a production SMTP provider in production. Never commit `.env`.
