# SmartGanga account experience

- Dedicated routes: `/login`, `/signup`, `/account` (authenticated only).
- JWTs expire after TOKEN_EXP_HOURS (24 by default); /auth/me verifies the session against the server. Logout revokes the token. Tokens issued before this redesign must be replaced by signing in again.
- Google sign-in uses Google Auth's verified ID token and the configured client ID. Set GOOGLE_CLIENT_ID on the backend and VITE_GOOGLE_CLIENT_ID on the frontend to the same OAuth client, with authorized web origins; otherwise email/password remains available.
- Set a stable, random SECRET_KEY and a reachable MongoDB database (MONGODB_URI and MONGODB_DB) on the backend. The existing in-memory fallback is for development; accounts, revocations and trial usage do not survive restart in that mode. Do not use the fallback for production accounts.
- Anonymous chat shares a one-question quota across stream and synchronous endpoints, keyed by browser-generated guest ID. Requests without a valid ID use a connection-address fallback. Anonymous identity is not inherently tamper-proof: clearing browser storage, switching browsers or generating a new ID can start a new trial. The existing rate limiter remains in place.
- Vercel previews must target a backend running this branch to test the new authentication and quota. Do not point the preview at an unmodified production API and assume the flow is verified.
- Game progress and activity on the profile are explicitly device-local, not synchronized across accounts/devices.
