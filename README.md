# PrimerPaso · Frontend

Web de PrimerPaso: la landing, el registro, la cuenta (inicio, enviar, recibir,
movimientos, perfil), Crédito, el verificador público y el panel del equipo.

Next.js 16 · React 19 · Tailwind 4. Los datos y las operaciones los da
[primerpaso-backend](https://github.com/PrimerPasoBank/primerpaso-backend).

> [!IMPORTANT]
> ## 🔑 Para probar el proyecto: variables de entorno y cuentas
>
> **Todo lo necesario está en esta carpeta de Drive:**
> **<https://drive.google.com/drive/folders/10z6VcMzWkpR8wzvzT1bnrTJo89CmB-zS?usp=sharing>**
>
> - `frontend-env-local.txt` → guárdalo como `.env.local` en la raíz de este repo.
> - `backend-env-local.txt` → guárdalo como `.env.local` en la raíz del [backend](https://github.com/PrimerPasoBank/primerpaso-backend).
> - `LEEME.txt` → los pasos para correrlo, las cuentas de prueba y su contraseña.
>
> Todo es de **prueba (Stellar Testnet)**. Los pasos están abajo, en
> [Para evaluar el proyecto](#para-evaluar-el-proyecto).

## Para evaluar el proyecto

Primero levanta el [backend](https://github.com/PrimerPasoBank/primerpaso-backend)
siguiendo su README (sección *Para evaluar el proyecto*): ahí están los
pasos, las cuentas de prueba y qué permite ver cada una. Luego, con Node 22.12
o más:

1. Descarga `frontend-env-local.txt` de la
   [carpeta de Drive](https://drive.google.com/drive/folders/10z6VcMzWkpR8wzvzT1bnrTJo89CmB-zS?usp=sharing)
   y guárdalo como `.env.local` en la raíz de este repo (o copia `.env.example`: con el backend en
   `http://localhost:3100` sus valores ya sirven, porque aquí no hay secretos).
2. Instala, compila y levanta la web:

   ```sh
   npm ci
   npm run build
   npm start                # http://localhost:3000 (o, para desarrollo: npm run dev)
   ```

3. Entra en <http://localhost:3000/ingresar> con el correo y la contraseña
   de una cuenta de prueba. El botón ES | EN cambia el idioma.

## Cómo habla con el backend

- El navegador llama directo a la API (`NEXT_PUBLIC_API_URL`) con la cookie de
  sesión (`credentials: "include"`). Así el backend ve la IP real de cada
  persona para sus límites de intentos.
- El backend administra la sesión y comparte su cookie con la web.
  - en local, `localhost` la comparte entre puertos;
  - en producción, con la web en `app.tudominio` y la API en `api.tudominio`,
    `COOKIE_DOMAIN` en el backend vale `.tudominio`.
- Antes de renderizar una pantalla privada, `proxy.ts` reenvía al navegador
  las cookies que renueva el backend. Las pantallas piden el usuario a
  `GET /api/auth/me` y redirigen según el rol y el registro pendiente.
- El login con Google vuelve a `NEXT_PUBLIC_API_URL/auth/callback`: agregar esa
  dirección en Supabase → Authentication → URL Configuration.

## Uso local

Con el backend corriendo en `http://localhost:3100` (`npm run dev` allá, con
`CORS_ORIGINS=http://localhost:3000` y `FRONTEND_URL=http://localhost:3000`):

```sh
cp .env.example .env.local   # si aún no existe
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
