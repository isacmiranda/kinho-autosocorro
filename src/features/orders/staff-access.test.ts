import { describe, expect, it } from "vitest";
import { canAccessStaffOrder } from "./staff-access";

describe("fotos e IA restritas à equipe do chamado", () => {
  it("permite administrador", () => expect(canAccessStaffOrder(true, null, null)).toBe(true));
  it("permite mecânico atribuído", () => expect(canAccessStaffOrder(false, "mecanico-1", "mecanico-1")).toBe(true));
  it("bloqueia outro mecânico", () => expect(canAccessStaffOrder(false, "mecanico-2", "mecanico-1")).toBe(false));
  it("bloqueia cliente mesmo em chamado sem mecânico", () => expect(canAccessStaffOrder(false, null, null)).toBe(false));
});