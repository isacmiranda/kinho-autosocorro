import { expect, it } from "vitest";
import { registerMechanicSchema } from "./access-schema";
const registration = { nome: "Mecânico", telefone: "11999999999", email: "mecanico@example.com", regiao: "", equipamento: "", password: "senha-inicial", role: "mecanico" };
it("permite perfil comum e administrador explicitamente", () => {
  expect(registerMechanicSchema.safeParse(registration).success).toBe(true);
  expect(registerMechanicSchema.safeParse({ ...registration, role: "admin" }).success).toBe(true);
});
it("exige senha de oito caracteres no cadastro", () => expect(registerMechanicSchema.safeParse({ ...registration, password: "1234567" }).success).toBe(false));
it("não aceita perfil fora dos dois permitidos", () => expect(registerMechanicSchema.safeParse({ ...registration, role: "superadmin" }).success).toBe(false));
