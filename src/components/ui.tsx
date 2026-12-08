import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setShown(true)),
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, shown };
}

export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cn(className)}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "none" : "translateY(30px)",
        transition: `opacity .7s cubic-bezier(.2,.8,.2,1) ${delay}ms, transform .7s cubic-bezier(.2,.8,.2,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export function Section({
  id, kicker, title, sub, children, className,
}: { id?: string; kicker: string; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("relative mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 md:py-24", className)}>
      <Reveal>
        <div className="mb-10 max-w-3xl">
          <div className="mb-3 flex items-center gap-3">
            <span className="h-px w-8 bg-gradient-to-r from-spot to-transparent" />
            <span className="text-[11px] font-semibold tracking-[0.28em] text-spot uppercase">{kicker}</span>
          </div>
          <h2 className="text-3xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">{title}</h2>
          {sub && <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">{sub}</p>}
        </div>
      </Reveal>
      {children}
    </section>
  );
}

export function Panel({ children, className, glow = "spot" }: { children: React.ReactNode; className?: string; glow?: "spot" | "cyan" | "magenta" | "none" }) {
  return (
    <div
      className={cn(
        "glass relative overflow-hidden rounded-3xl p-5",
        glow !== "none" && "shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]",
        className,
      )}
    >
      {glow !== "none" && (
        <div
          className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full blur-3xl"
          style={{
            background:
              glow === "spot" ? "rgba(30,215,96,.16)" : glow === "cyan" ? "rgba(34,211,238,.16)" : "rgba(240,51,140,.16)",
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}

export function Chip({
  active, children, onClick, color, className,
}: { active?: boolean; children: React.ReactNode; onClick?: () => void; color?: string; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-300",
        active
          ? "border-transparent text-ink shadow-[0_10px_30px_-10px_rgba(30,215,96,.8)]"
          : "border-white/12 bg-white/4 text-slate-300 hover:border-white/30 hover:text-white",
        className,
      )}
      style={active ? { background: color ?? "#1ed760" } : undefined}
    >
      {children}
    </button>
  );
}

export function Stat({ value, label, hint, accent = "#1ed760" }: { value: string; label: string; hint?: string; accent?: string }) {
  return (
    <div className="glass glass-hover rounded-2xl px-4 py-4">
      <div className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: accent, textShadow: `0 0 26px ${accent}66` }}>
        {value}
      </div>
      <div className="mt-1 text-[11px] font-semibold tracking-[0.18em] text-slate-400 uppercase">{label}</div>
      {hint && <div className="mt-1 text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}

export function Bar({ v, color, height = 8 }: { v: number; color: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/8" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.max(2, v * 100)}%`, background: `linear-gradient(90deg,${color}55,${color})`, boxShadow: `0 0 14px ${color}88` }}
      />
    </div>
  );
}
