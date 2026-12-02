export function navigationLinks(location: { lat: number | null; lng: number | null; endereco: string | null }) {
  const coords = location.lat !== null && location.lng !== null && Number.isFinite(location.lat) && Number.isFinite(location.lng);
  const destination = coords ? `${location.lat},${location.lng}` : location.endereco?.trim();
  if (!destination) return null;
  const encoded = encodeURIComponent(destination);
  return {
    maps: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    waze: `https://waze.com/ul?${coords ? "ll" : "q"}=${encoded}&navigate=yes`,
  };
}