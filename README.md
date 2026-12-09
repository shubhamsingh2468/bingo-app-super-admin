# GOOD BINGO Super Admin

This is a separate Next.js operations dashboard. The Expo player application remains in `../frontend`; the dashboard talks to the existing Express API through its same-origin server-side proxy.

## Local development

1. Start the backend and its MongoDB replica set as described in [`../README.md`](../README.md).
2. Install dashboard dependencies: `npm install`.
3. Copy `.env.example` to `.env.local` and set `BACKEND_API_URL` to the backend API URL. Set `NEXT_PUBLIC_SOCKET_URL` only when the backend Socket.IO service is reachable from browsers.
4. Run `npm run dev`, then open `http://localhost:3000`.
5. Sign in with `SUPER_ADMIN_ACCESS_KEY` from the backend environment. Use the Admin page to create named accounts with per-module permissions.

`BACKEND_API_URL` is server-only. Do not prefix it with `NEXT_PUBLIC_` or expose admin credentials in browser variables. The dashboard session token is held in an HTTP-only cookie and backend REST calls go through `/api/backend/*`.

## Production deployment

Deploy this directory as a Node.js Next.js application (for example, as its own Vercel project with the project root set to `super-admin/`). Configure:

- `BACKEND_API_URL`: HTTPS URL of the backend API (for example, `https://api.example.com/api`).
- `NEXT_PUBLIC_SOCKET_URL`: optional public WSS/HTTPS Socket.IO origin for live room updates.

The backend must accept the dashboard origin in its CORS configuration and be reachable by the Next.js server. Configure production `JWT_SECRET` and `SUPER_ADMIN_ACCESS_KEY` only on the backend; use HTTPS for both services. Keep the two deployables separate from the Expo player app.

## Current backend capabilities and limitations

- Dashboard, player lookup/status, named admin accounts and permissions, game-room monitoring/stake updates, ledger transactions, deposit/withdrawal review, security alerts/audit logs, fairness thresholds, notification campaigns, and ad inventory use persisted backend APIs.
- Payment reviews require a MongoDB replica set because wallet and ledger updates use transactions. A payment gateway is not integrated; settlement for withdrawals must be performed externally and its reference recorded.
- Notifications are stored in player in-app inboxes. Push delivery is not configured.
- Ad records are inventory only; player-facing placements are not connected.
- Bot participation is disabled. No bot controls, statistics, or actions are available.
- Only fairness thresholds are editable in Settings. Game timing and supported stakes are read-only environment/backend configuration.
- Room resets and forced starts are intentionally unavailable because the backend does not implement those operations.

Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment.
