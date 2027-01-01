# PrimerPaso · Frontend

PrimerPaso web app: the landing page, sign-up, the account (home, send,
receive, transactions, profile), Loans, the public verifier and the team panel.

Next.js 16 · React 19 · Tailwind 4. Data and operations come from
[primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend).

## Run it (for the jury)

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22.12 or newer.
There is nothing to deploy: the database and contracts are already on **Stellar
Testnet**, and all money is test money.

**1. Clone both repos**

```sh
git clone https://github.com/PrimerPasoBank/primerpaso-backend.git
git clone https://github.com/PrimerPasoBank/primerpaso-frontend.git
```

**2. Add the environment files** from this
[Drive folder](https://drive.google.com/drive/folders/10z6VcMzWkpR8wzvzT1bnrTJo89CmB-zS?usp=sharing)

| Download | Save it as |
| --- | --- |
| `backend-env-local.txt` | `primerpaso-backend/.env.local` |
| `frontend-env-local.txt` | `primerpaso-frontend/.env.local` |

The name must be exactly `.env.local`, without `.txt` at the end.

**3. Start the API** (terminal 1)

```sh
cd primerpaso-backend
npm ci
npm run dev
```

**4. Start the web app** (terminal 2)

```sh
cd primerpaso-frontend
npm ci
npm run dev
```

**5. Open <http://localhost:3000/ingresar>** and sign in as
`carlos@primerpaso.test`. The password is in `README.txt` in the Drive folder.
The ES | EN button changes the language.

If sign-in fails, check that the API answers at <http://localhost:3100/api/salud>.

More test accounts (customers, operator, admin) are listed in the
[backend README](https://github.com/PrimerPasoBank/primerpaso-backend#test-accounts).

## How it talks to the backend

- The browser calls the API directly (`NEXT_PUBLIC_API_URL`) with the session
  cookie (`credentials: "include"`), so the backend sees each person's real IP
  for its rate limits.
- Locally, the backend's `CORS_ORIGINS` and `FRONTEND_URL` must be
  `http://localhost:3000`.
- The backend manages the session and shares its cookie with the web app:
  - locally, `localhost` shares it across ports;
  - in production, with the web at `app.yourdomain` and the API at
    `api.yourdomain`, the backend's `COOKIE_DOMAIN` is `.yourdomain`.
- Before rendering a private screen, `proxy.ts` forwards the cookies the
  backend renews to the browser. Screens fetch the user from
  `GET /api/auth/me` and redirect based on the role and any pending sign-up.
- Google sign-in returns to `NEXT_PUBLIC_API_URL/auth/callback`: add that URL
  in Supabase → Authentication → URL Configuration.

## Checks

```sh
npm run lint
npm run typecheck
npm test          # UI rules (amounts, loans, session)
npm run build
npm run test:e2e  # Playwright, with mocked API responses
```

## Structure

| Folder | Contents |
| --- | --- |
| `app/` | Screens: `/`, `/ingresar`, `/registro`, `/app/*`, `/panel`, `/verificar/[address]` |
| `components/` | Pieces for each area: `landing`, `auth`, `registro`, `cuenta`, `credito`, `panel`, `comun` |
| `lib/comun` | API calls and wallet signing |
| `lib/sesion` | Session user and which screen each one goes to |
| `lib/pagos`, `lib/creditos`, `lib/cuenta` | UI rules (display-only copies of the backend's) |
| `lib/database.types.ts` | Database types, copied from the backend (`npm run db:types` there) |
| `e2e/` | Browser tests |

## Related repos

- [primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend):
  the API this web app uses.
- [primerpaso-mobile](https://github.com/PrimerPasoBank/primerpaso-mobile): the
  mobile app, which uses the same API.
- [PrimerPaso](https://github.com/PrimerPasoBank/PrimerPaso): the original repo
  where the project started. It keeps the full history of these screens.
