// Servidor falso para las pruebas e2e del área del cliente (/app). Hace de
// Supabase Auth (GET /auth/v1/user, que el proxy usa para validar el token
// HS256 de prueba) y del backend (GET /api/auth/me, que pide la página en el
// servidor). Lo que pide el navegador se simula en cada prueba con page.route.
// Solo escucha en 127.0.0.1 y no guarda nada.
import { createServer } from "node:http";

const PUERTO = Number(process.env.PUERTO_FALSO ?? 54321);
const COOKIE = "sb-127-auth-token";

export const USUARIO = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "ana@ejemplo.com",
  fullName: "Ana Rojas",
  handle: "ana",
  role: "personal",
  esStaff: false,
  estudiante: null,
  kycStatus: "approved",
  kycMotivo: null,
  wallet: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  sesion: { aal: "aal1", metodos: [] },
  mfaConfigurado: false,
  congelada: false,
  pasoPendiente: null,
  staff: { ok: true },
  exigirMfa: false,
};

const ESTUDIANTE = { profile_id: USUARIO.id, university_name: "UMSA", career: "Ingeniería de Sistemas", semester: 6 };

const json = (res, status, cuerpo) => {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "http://localhost:3200",
    "access-control-allow-credentials": "true",
  });
  res.end(JSON.stringify(cuerpo));
};

createServer((req, res) => {
  const ruta = (req.url ?? "").split("?")[0];
  const conSesion = (req.headers.cookie ?? "").includes(`${COOKIE}=`);
  if (ruta === "/" || ruta === "/salud") return json(res, 200, { ok: true });
  if (ruta === "/auth/v1/user") {
    const ok = (req.headers.authorization ?? "").startsWith("Bearer ");
    return ok
      ? json(res, 200, { id: USUARIO.id, aud: "authenticated", role: "authenticated", email: USUARIO.email, app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" })
      : json(res, 401, { msg: "sin token" });
  }
  if (ruta === "/api/auth/me") {
    // La prueba de cuenta congelada usa la cookie pp-e2e-congelada; la de
    // pedir un crédito, pp-e2e-estudiante (ya envió sus datos de estudiante).
    const cookies = req.headers.cookie ?? "";
    const congelada = cookies.includes("pp-e2e-congelada=1");
    const estudiante = cookies.includes("pp-e2e-estudiante=1") ? ESTUDIANTE : null;
    return json(res, 200, { user: conSesion ? { ...USUARIO, congelada, estudiante } : null });
  }
  // La vista previa del enlace de un cobro la arma el servidor de la web (e2e/cobros.spec.ts).
  if (ruta === "/api/cobros/Vistapre23") {
    return json(res, 200, {
      cobro: { codigo: "Vistapre23", concepto: "Almuerzo del viernes", stroops: "255000000", estado: "abierto", vence: "2099-01-01T00:00:00Z", cobrador: { nombre: "Ana Rojas", handle: "ana" } },
    });
  }
  return json(res, 404, { error: "No existe en el servidor falso" });
}).listen(PUERTO, "127.0.0.1", () => console.log(`servidor falso en http://127.0.0.1:${PUERTO}`));
