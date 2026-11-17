import { describe, expect, it } from "vitest";
import { buildPixPayload, crc16, normalizePixKey } from "./pix";

describe("Pix BR Code", () => {
  it("computes the CRC16 of the official BCB example", () => {
    const body =
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
    expect(crc16(body)).toBe("1D3D");
  });

  it("builds the Kinho payload with CNPJ key and order total", () => {
    const payload = buildPixPayload({
      chave: "44239925000165",
      beneficiario: "Franklin Marcondes",
      cidade: "São Paulo",
      valor: 150,
      txid: "KINHO001000",
    });
    expect(payload).toContain("0014br.gov.bcb.pix011444239925000165");
    expect(payload).toContain("540615" + "0.00");
    expect(payload).toContain("5918Franklin Marcondes");
    expect(payload).toContain("6009Sao Paulo");
    const crc = payload.slice(-4);
    expect(crc16(payload.slice(0, -4))).toBe(crc);
  });

  it("omits the amount field when there is no value", () => {
    const payload = buildPixPayload({ chave: "44239925000165", beneficiario: "X", cidade: "SP" });
    expect(payload).not.toMatch(/54\d{2}\d/);
  });

  it("strips punctuation from CNPJ keys", () => {
    expect(normalizePixKey("44.239.925/0001-65")).toBe("44239925000165");
  });
});
