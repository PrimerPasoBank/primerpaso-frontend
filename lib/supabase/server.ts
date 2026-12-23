// Cliente de Supabase con las cookies de la petición. En el frontend solo se
// usa para cerrar la sesión (/salir); los datos se piden al backend.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { opcionesDeCookie } from "@/lib/supabase/cookies";

export async function supabaseServidor() {
  const store = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: opcionesDeCookie(),
      cookies: {
        getAll: () => store.getAll(),
        setAll: (lista) => {
          try {
            for (const { name, value, options } of lista) store.set(name, value, options);
          } catch {
            // Desde un Server Component no se pueden escribir cookies.
          }
        },
      },
    },
  );
}
