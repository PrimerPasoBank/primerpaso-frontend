import { EsqueletoPantalla } from "@/components/cuenta/piezas";

// Estado de carga de /app. Además de mostrarse al instante al navegar, hace
// que Next prefetchee en parte las secciones dinámicas (el diseño y este
// esqueleto) cuando sus enlaces de la barra lateral entran en pantalla.
export default function Cargando() {
  return <EsqueletoPantalla />;
}
