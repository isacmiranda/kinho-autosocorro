/**
 * Pix "Copia e Cola" (BR Code, EMV MPM) payload builder.
 * Spec: Manual de Padrões para Iniciação do Pix (BCB).
 */

export interface PixPayloadInput {
  chave: string;
  beneficiario: string;
  cidade: string;
  valor?: number | null;
  txid?: string;
  descricao?: string;
}

function field(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

/** Removes accents and characters outside the allowed EMV charset. */
export function sanitizeText(value: string, max: number): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 $%*+\-./:]/g, "")
    .trim()
    .slice(0, max);
}

/** CRC16-CCITT (poly 0x1021, init 0xFFFF), 4 uppercase hex chars. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function normalizePixKey(chave: string): string {
  const trimmed = chave.trim();
  // CPF/CNPJ/phone keys are digits only (phone keeps +55)
  if (/^[\d.\-/ ]+$/.test(trimmed)) return trimmed.replace(/\D/g, "");
  return trimmed;
}

export function buildPixPayload(input: PixPayloadInput): string {
  const key = normalizePixKey(input.chave);
  const gui = field("00", "br.gov.bcb.pix");
  const keyField = field("01", key);
  const desc = input.descricao ? field("02", sanitizeText(input.descricao, 40)) : "";
  const merchantAccount = field("26", gui + keyField + desc);

  const txid = sanitizeText(input.txid ?? "***", 25).replace(/[^A-Za-z0-9*]/g, "") || "***";

  let payload =
    field("00", "01") +
    merchantAccount +
    field("52", "0000") +
    field("53", "986") +
    (input.valor && input.valor > 0 ? field("54", input.valor.toFixed(2)) : "") +
    field("58", "BR") +
    field("59", sanitizeText(input.beneficiario, 25) || "BENEFICIARIO") +
    field("60", sanitizeText(input.cidade, 15) || "SAO PAULO") +
    field("62", field("05", txid));

  payload += "6304";
  return payload + crc16(payload);
}
