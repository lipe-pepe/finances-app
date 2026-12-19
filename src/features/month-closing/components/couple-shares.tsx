"use client";
// Client Component: lê as traduções e a moeda do contexto; fica dentro da view do Fechamento do casal.

import { CircleCheck, TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { useI18n } from "@/i18n/i18n-provider";
import type { CoupleControlPerson } from "@/lib/couple-control";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

type CoupleSharesProps = {
  people: CoupleControlPerson[];
  /** Quanto cada pessoa pagou nas despesas do casal no mês, em centavos, por usuário */
  paidByUser: Record<string, number>;
};

/**
 * "Cada um na sua parte" (FR-015): para cada pessoa, o primeiro nome com a cor, a porcentagem, quanto
 * pagou, o valor da parte e "R$ X abaixo da parte" ou "R$ X além da parte" (este com ícone de alerta).
 */
export function CoupleShares({ people, paidByUser }: CoupleSharesProps) {
  const { t, formatMoney } = useI18n();
  return (
    <section aria-labelledby="closing-shares-title" className="flex flex-col gap-3">
      <h3 id="closing-shares-title" className="text-lg font-semibold">
        {t("closing.shares.title")}
      </h3>
      <ul className="grid gap-3 sm:grid-cols-2">
        {people.map((person) => {
          const paid = paidByUser[person.userId] ?? 0;
          const above = paid > person.limitCents;
          const Icon = above ? TriangleAlert : CircleCheck;
          const deltaLabel = t(above ? "closing.shares.above" : "closing.shares.below", {
            amount: formatMoney(Math.abs(paid - person.limitCents)),
          });
          return (
            <li key={person.userId} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
              <p className="flex items-center gap-2 font-semibold">
                {/* A cor da pessoa vem sempre com o primeiro nome */}
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 shrink-0 rounded-full", USER_COLOR_BG_CLASSES[person.color])}
                />
                {person.firstName}
                <span className="text-sm font-medium text-muted-foreground">{person.percent}%</span>
              </p>
              <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
                <span>{t("closing.shares.paid", { amount: formatMoney(paid) })}</span>
                <span className="text-muted-foreground">
                  {t("closing.shares.share", { amount: formatMoney(person.limitCents) })}
                </span>
              </p>
              <p
                className={cn(
                  "flex items-center gap-2 text-sm font-semibold",
                  above ? "text-destructive" : "text-income-ink",
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {deltaLabel}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
