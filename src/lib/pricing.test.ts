import { describe, expect, it } from "vitest";
import { clampTravelFee, subtotal, total, travelFee } from "./pricing";

describe("pricing rules", () => {
  it("adds R$ 80 travel fee to on-site battery charge: 70 + 80 = 150", () => {
    const lines = [
      { quantidade: 1, valor_unitario: 70 },
      { quantidade: 1, valor_unitario: travelFee(true, 80) },
    ];
    expect(total(lines)).toBe(150);
  });

  it("does not charge travel fee for workshop services", () => {
    expect(travelFee(false, 80)).toBe(0);
  });

  it("applies discounts and never goes below zero", () => {
    expect(total([{ quantidade: 2, valor_unitario: 9.5 }], 5)).toBe(14);
    expect(total([{ quantidade: 1, valor_unitario: 10 }], 50)).toBe(0);
    expect(subtotal([{ quantidade: 3, valor_unitario: 25 }])).toBe(75);
  });

  it("keeps the travel fee inside admin limits", () => {
    expect(clampTravelFee(250, 0, 200)).toBe(200);
    expect(clampTravelFee(-1, 0, 200)).toBe(0);
  });
});
