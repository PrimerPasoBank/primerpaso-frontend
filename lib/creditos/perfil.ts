// Perfil crediticio público de una dirección, como lo devuelve el backend en
// GET /api/verificar/[address]. Solo datos on-chain, ningún dato personal.
export type PerfilCrediticio = {
  address: string;
  puntaje: number;
  aTiempo: number;
  atrasadas: number;
  defaults: number;
  prestamosPagados: number;
  credencial: null | {
    emitida: string;
    actualizada: string;
    prestamosPagados: number;
    aTiempo: number;
    atrasadas: number;
    ultimoPrestamo: number;
  };
  contrato: string;
};

export const esDireccionStellar = (a: string) => /^[CG][A-Z2-7]{55}$/.test(a);
