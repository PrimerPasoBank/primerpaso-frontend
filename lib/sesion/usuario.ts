// Usuario de la sesión tal como lo devuelve el backend en GET /api/auth/me.
// Solo tipos y reglas de navegación: la sesión la valida el backend.
import type { Enums, Tables } from "@/lib/database.types";

export type Rol = Enums<"user_role">;

export type MetodoAuth = { method: string; timestamp: number };
export type SesionAuth = { aal: string | null; metodos: MetodoAuth[] };

export type CodigoStaff = "STAFF_SIN_GOOGLE" | "SESION_VENCIDA" | "MFA_REQUERIDO";

export type Usuario = {
  id: string;
  email: string;
  fullName: string | null;
  /** @usuario para enviar y recibir dinero. Se elige una sola vez. */
  handle: string | null;
  role: Rol;
  esStaff: boolean;
  estudiante: Tables<"student_profiles"> | null;
  kycStatus: Enums<"kyc_status"> | null;
  kycMotivo: string | null;
  wallet: string | null;
  sesion: SesionAuth;
  mfaConfigurado: boolean;
  /** El equipo congeló la cuenta: puede ver y recibir, no sacar dinero. */
  congelada?: boolean;
};

export type UsuarioDeSesion = Usuario & {
  /** Siguiente paso del registro, o null si ya terminó. */
  pasoPendiente: "usuario" | "llave" | null;
  /** Reglas del staff (12 h, sin Google, MFA). A los clientes siempre ok. */
  staff: { ok: true } | { ok: false; codigo: CodigoStaff };
  exigirMfa: boolean;
};

export type Destino = "/ingresar" | "/registro" | "/panel" | "/app";

/** Pantalla a la que tiene que ir alguien que quiere entrar a `zona`, o null si puede quedarse. */
export function destinoPara(user: UsuarioDeSesion | null, zona: "app" | "panel"): Destino | null {
  if (!user) return "/ingresar";
  if (user.pasoPendiente) return "/registro";
  if (zona === "app" && user.esStaff) return "/panel";
  if (zona === "panel" && !user.esStaff) return "/app";
  return null;
}

/** Error de /ingresar con el que se cierra una sesión de staff que no cumple las reglas, o null. */
export function cierreDeStaff(user: UsuarioDeSesion): "sesion_vencida" | "staff_google" | null {
  if (user.staff.ok || user.staff.codigo === "MFA_REQUERIDO") return null;
  return user.staff.codigo === "SESION_VENCIDA" ? "sesion_vencida" : "staff_google";
}
