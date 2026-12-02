import { expect, it } from "vitest";
import { navigationLinks } from "./navigation";

it("usa coordenadas válidas, inclusive zero", () => {
  expect(navigationLinks({ lat: 0, lng: 0, endereco: null })?.waze).toBe("https://waze.com/ul?ll=0%2C0&navigate=yes");
});
it("codifica endereço sem permitir parâmetros extras", () => {
  expect(navigationLinks({ lat: null, lng: null, endereco: "Rua A & B, 10" })?.maps).toBe("https://www.google.com/maps/dir/?api=1&destination=Rua%20A%20%26%20B%2C%2010");
});
it("não inventa destino quando não existe localização", () => {
  expect(navigationLinks({ lat: null, lng: null, endereco: " " })).toBeNull();
});