import {
  BatteryCharging,
  Fuel,
  Sparkles,
  Wrench,
  Package,
  type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  "battery-charging": BatteryCharging,
  fuel: Fuel,
  sparkles: Sparkles,
  wrench: Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name] ?? Package;
  return <Icon className={className} aria-hidden />;
}
