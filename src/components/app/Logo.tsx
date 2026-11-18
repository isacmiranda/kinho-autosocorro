import logo from "@/assets/kinho-mecanica-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src={logo.url}
      alt="Kinho Mecânica: Baterias e Auto Socorro"
      className={cn("h-12 w-12 rounded-full object-cover", className)}
      width={48}
      height={48}
    />
  );
}

export const logoUrl = logo.url;
