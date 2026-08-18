# NEURA — AI Interview Platform

## Run locally
1. Install Node.js 18+.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Generate a bcrypt hash for your admin password and place it in `ADMIN_PASSWORD_HASH`.
6. Set a long random `JWT_SECRET`.
7. Run `npm start`.
8. Open `http://localhost:3000`.

### Demo student
- ID: `student001`
- Password: `Student@123`

For a real deployment, move students, attempts, roles, questions and interview results into a database. Never hard-code production credentials. Use HTTPS, secure HttpOnly cookies, CSRF protection where applicable, strong password hashing (bcrypt/Argon2), rate limiting, validation, audit logs and server-side authorization.

## AI integration
`POST /api/evaluate` is intentionally a deterministic hackathon fallback. Replace its internals with your preferred server-side LLM provider. Keep the provider API key only on the server, never in `public/` or browser JavaScript.

## 3D robot
The hero robot is procedurally constructed with Three.js primitives. Scrolling changes its 3D rotation, so it visually rotates as the page moves.
