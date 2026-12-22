import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BatteryCharging, MapPin, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isOnboardingDone, setOnboardingDone } from "@/lib/local-store";
import { Logo } from "./Logo";

const steps = [
  { icon: BatteryCharging, title: "Atendimento especializado", text: "Bateria arriou? Escolha atendimento no local ou retirada na oficina e encontre o serviço de que precisa." },
  { icon: MapPin, title: "Acompanhe ao vivo", text: "Veja quando o mecânico aceitou, quando está a caminho e quando chegou." },
  { icon: ReceiptText, title: "Recibo claro", text: "Cada item cobrado aparece no recibo. Pague com Pix, cartão ou dinheiro no local." },
];

export function Onboarding() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!isOnboardingDone()) setOpen(true);
  }, []);
  if (!open) return null;
  const close = () => {
    setOnboardingDone();
    setOpen(false);
  };
  const step = steps[i];
  const Icon = step.icon;
  return (
    <div role="dialog" aria-modal="true" aria-label="Introdução" className="fixed inset-0 z-50 flex flex-col bg-background bg-header-glow">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 pb-8 pt-10">
        <div className="flex items-center justify-between">
          <Logo className="h-14 w-14" />
          <button onClick={close} className="tap min-h-12 px-2 text-sm font-semibold text-link">
            Pular introdução
          </button>
        </div>
        <div className="flex flex-1 flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-primary text-primary-foreground shadow-glow">
                <Icon className="h-12 w-12" aria-hidden />
              </div>
              <h2 className="mt-8 text-4xl">{step.title}</h2>
              <p className="mt-3 text-lg text-muted-foreground">{step.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-2" aria-hidden>
          {steps.map((_, k) => (
            <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-primary" : "w-3 bg-border"}`} />
          ))}
        </div>
        <Button size="xl" variant="hero" className="mt-6 w-full" onClick={() => (i < steps.length - 1 ? setI(i + 1) : close())}>
          {i < steps.length - 1 ? "Continuar" : "Começar"}
        </Button>
      </div>
    </div>
  );
}
