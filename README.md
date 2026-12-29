# PrimerPaso · Frontend

PrimerPaso web app: the landing page, sign-up, the account (home, send,
receive, transactions, profile), Loans, the public verifier and the team panel.

Next.js 16 · React 19 · Tailwind 4. Data and operations come from
[primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend).

> [!IMPORTANT]
> ## 🔑 To test the project: environment variables and accounts
>
> **Everything you need is in this Google Drive folder:**
> **<https://drive.google.com/drive/folders/10z6VcMzWkpR8wzvzT1bnrTJo89CmB-zS?usp=sharing>**
>
> - `frontend-env-local.txt` → save it as `.env.local` in the root of this repo.
> - `backend-env-local.txt` → save it as `.env.local` in the root of the [backend](https://github.com/PrimerPasoBank/primerpaso-backend).
> - `README.txt` → how to run it, the test accounts and their password.
>
> Everything is **test data (Stellar Testnet)**. The steps are below, in
> [How to evaluate the project](#how-to-evaluate-the-project).

## How to evaluate the project

First start the [backend](https://github.com/PrimerPasoBank/primerpaso-backend)
following its README (section *How to evaluate the project*): it has the
steps, the test accounts and what each one shows. Then, with Node 22.12 or
newer:

1. Download `frontend-env-local.txt` from the
   [Drive folder](https://drive.google.com/drive/folders/10z6VcMzWkpR8wzvzT1bnrTJo89CmB-zS?usp=sharing)
   and save it as `.env.local` in the root of this repo (or copy
   `.env.example`: with the backend at `http://localhost:3100` its values
   already work, because there are no secrets here).
2. Install, build and start the web app:

   ```sh
   npm ci
   npm run build
   npm start                # http://localhost:3000 (or, for development: npm run dev)
   ```

3. Go to <http://localhost:3000/ingresar> and sign in with the email and
   password of a test account. The ES | EN button switches the language.

## How it talks to the backend

- The browser calls the API directly (`NEXT_PUBLIC_API_URL`) with the session
  cookie (`credentials: "include"`), so the backend sees each person's real IP
  for its rate limits.
- The backend manages the session and shares its cookie with the web app:
  - locally, `localhost` shares it across ports;
  - in production, with the web at `app.yourdomain` and the API at
    `api.yourdomain`, the backend's `COOKIE_DOMAIN` is `.yourdomain`.
- Before rendering a private screen, `proxy.ts` forwards the cookies the
  backend renews to the browser. Screens fetch the user from
  `GET /api/auth/me` and redirect based on the role and any pending sign-up.
- Google sign-in returns to `NEXT_PUBLIC_API_URL/auth/callback`: add that URL
  in Supabase → Authentication → URL Configuration.

## Local development

With the backend running at `http://localhost:3100` (`npm run dev` there, with
`CORS_ORIGINS=http://localhost:3000` and `FRONTEND_URL=http://localhost:3000`):

```sh
cp .env.example .env.local   # if it doesn't exist yet
npm ci
npm run dev                  # http://localhost:3000
```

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

## Branches

- `dev`: day-to-day work.
- `main`: what is ready. It only receives changes through pull requests from
  `dev`, with all checks passing.

## Related repos

- [primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend):
  the API this web app uses.
- [primerpaso-mobile](https://github.com/PrimerPasoBank/primerpaso-mobile): the
  mobile app, which uses the same API.
- [PrimerPaso](https://github.com/PrimerPasoBank/PrimerPaso): the original repo
  where the project started. It keeps the full history of these screens.
