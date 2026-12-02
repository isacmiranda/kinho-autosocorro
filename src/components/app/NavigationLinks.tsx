import { MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navigationLinks } from "@/lib/navigation";

export function NavigationLinks({ location }: { location: { lat: number | null; lng: number | null; endereco: string | null } }) {
  const links = navigationLinks(location);
  if (!links) return null;
  return <div className="flex flex-wrap gap-2">
    <Button variant="outline" size="sm" asChild><a href={links.maps} target="_blank" rel="noopener noreferrer"><MapPin className="h-4 w-4" />Google Maps</a></Button>
    <Button variant="outline" size="sm" asChild><a href={links.waze} target="_blank" rel="noopener noreferrer"><Navigation className="h-4 w-4" />Waze</a></Button>
  </div>;
}