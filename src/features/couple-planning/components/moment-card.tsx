"use client";
// Client Component: agrupa os blocos de gastos da etapa, que são formulários interativos
// (useFieldArray) dentro do formulário da etapa.

import { cn } from "cn";
import type { ReactNode } from "react";

/** Momento do planejamento; define a cor da faixa do topo (tokens present/future). */
export type MomentTone = "present" | "future";

const STRIP_CLASSES: Record<MomentTone, string> = {
  present: "bg-present",
  future: "bg-future",
};

type MomentCardProps = {
  tone: MomentTone;
  title: string;
  description: string;
  /** Lugar do botão "Copiar dados anteriores" (à direita do título) */
  action?: ReactNode;
  children: ReactNode;
};

/** Card de um momento (Presente ou Futuro): faixa colorida, título, descrição e os grupos. */
export function MomentCard({ tone, title, description, action, children }: MomentCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div aria-hidden="true" className={cn("h-2", STRIP_CLASSES[tone])} />
      <div className="flex flex-col gap-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-xl font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
