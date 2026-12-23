# PrimerPaso · Frontend

Web de PrimerPaso: la landing, el registro, la cuenta (inicio, enviar, recibir,
movimientos, perfil), Crédito, el verificador público y el panel del equipo.

Next.js 16 · React 19 · Tailwind 4. Los datos y las operaciones los da
[primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend).

## Cómo habla con el backend

- El navegador llama directo a la API (`NEXT_PUBLIC_API_URL`) con la cookie de
  sesión (`credentials: "include"`). Así el backend ve la IP real de cada
  persona para sus límites de intentos.
- La cookie de Supabase se comparte entre la web y la API:
  - en local, `localhost` la comparte entre puertos;
  - en producción, con la web en `app.tudominio` y la API en `api.tudominio`,
    `NEXT_PUBLIC_COOKIE_DOMAIN` y `COOKIE_DOMAIN` (backend) valen `.tudominio`.
- `proxy.ts` renueva la sesión en cada pantalla y saca a `/ingresar` a quien
  no tiene sesión. Las pantallas le piden el usuario al backend
  (`GET /api/auth/me`) y redirigen según el rol y el registro pendiente.
- El login con Google vuelve a `NEXT_PUBLIC_API_URL/auth/callback`: agregar esa
  dirección en Supabase → Authentication → URL Configuration.

## Uso local

Con el backend corriendo en `http://localhost:3100` (`npm run dev` allá, con
`CORS_ORIGINS=http://localhost:3000` y `FRONTEND_URL=http://localhost:3000`):

```sh
cp .env.example .env.local   # completar los valores (todos son públicos)
npm ci
npm run dev                  # http://localhost:3000
```

## Comprobaciones

```sh
npm run lint
npm run typecheck
npm test          # reglas de la interfaz (montos, crédito, sesión)
npm run build
npm run test:e2e  # Playwright, con respuestas de la API simuladas
```

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/` | Pantallas: `/`, `/ingresar`, `/registro`, `/app/*`, `/panel`, `/verificar/[address]` |
| `components/` | Piezas de cada zona: `landing`, `auth`, `registro`, `cuenta`, `credito`, `panel`, `comun` |
| `lib/comun` | Llamadas a la API y firma con la wallet |
| `lib/sesion` | Usuario de la sesión y a qué pantalla va cada uno |
| `lib/pagos`, `lib/creditos`, `lib/cuenta` | Reglas de la interfaz (copias de las del backend que solo muestran datos) |
| `lib/database.types.ts` | Tipos de la base, copiados del backend (`npm run db:types` allá) |
| `e2e/` | Pruebas de navegador |

## Ramas

- `dev`: aquí se trabaja.
- `main`: lo que está listo. Solo recibe cambios por pull request desde `dev`,
  con las comprobaciones en verde.

## Relación con los demás repos

- [primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend):
  la API que usa esta web.
- [primerpaso-mobile](https://github.com/PrimerPasoBank/primerpaso-mobile): la
  app, que usa la misma API.
- [PrimerPaso](https://github.com/PrimerPasoBank/PrimerPaso): el repo original
  donde empezó el proyecto. Conserva el historial completo de estas pantallas.
