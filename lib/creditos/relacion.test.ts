import { describe, expect, it } from "vitest";
import { relacionSolicitud } from "@/lib/creditos/relacion";

// Los permisos sobre los préstamos los decide el backend (y los prueba allá).
// Aquí solo cómo se muestra cada solicitud.
describe("relación con una solicitud", () => {
  it("separa las solicitudes propias de las que respalda", () => {
    expect(relacionSolicitud({ student_id: "ana", guarantor_id: "rosa" }, "ana")).toBe("propia");
    expect(relacionSolicitud({ student_id: "carlos", guarantor_id: "ana" }, "ana")).toBe("respaldo");
    expect(relacionSolicitud({ student_id: "carlos", guarantor_id: "rosa" }, "ana")).toBeNull();
  });
});
