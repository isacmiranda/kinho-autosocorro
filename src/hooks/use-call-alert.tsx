import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

// Audio is unlocked by an explicit gesture; it is never a background push service.
export function useCallAlert() {
  const audio = useRef<AudioContext | null>(null);
  const enabled = useRef(false);
  const [on, setOn] = useState(false);
  useEffect(() => () => { void audio.current?.close(); }, []);
  const play = useCallback(() => {
    const context = audio.current;
    if (!enabled.current || !context || context.state !== "running") return;
    for (const offset of [0, 0.3, 0.6]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.frequency.value = 880;
      const start = context.currentTime + offset;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      oscillator.start(start); oscillator.stop(start + 0.24);
    }
  }, []);
  const toggle = async () => {
    if (enabled.current) { enabled.current = false; setOn(false); return; }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      enabled.current = true; setOn(true); play();
    } catch { toast.error("Este navegador não liberou o som."); }
  };
  return { play, control: <Button variant={on ? "default" : "outline"} size="sm" aria-pressed={on} onClick={toggle}>{on ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}{on ? "Som ativado" : "Ativar som de chamados"}</Button> };
}