"use client";
// Client Component: o botão troca a lista da etapa na tela (sem ida ao servidor) e mostra o aviso
// de "sem dados" no próprio bloco.

import { Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { monthInSentence } from "@/lib/planning-month";

type CopyPreviousButtonProps<T> = {
  /** Itens do mês anterior já carregados com a página (research R8) */
  items: T[];
  /** Mês anterior ("YYYY-MM-01"), para o aviso "Não há dados de <mês> para copiar." */
  previousMonth: string;
  /** Recebe os itens anteriores; quem chama substitui a lista (não soma, FR-026) */
  onCopy: (items: T[]) => void;
};

/** "Copiar dados anteriores": só texto e ícone, sem borda, alvo ≥ 44 px (feature 012, FR-026). */
export function CopyPreviousButton<T>({ items, previousMonth, onCopy }: CopyPreviousButtonProps<T>) {
  const { t, locale } = useI18n();
  const [empty, setEmpty] = useState(false);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          if (items.length === 0) {
            setEmpty(true);
            return;
          }
          setEmpty(false);
          onCopy(items);
        }}
      >
        <Copy aria-hidden="true" />
        {t("couplePlanning.actions.copyPrevious")}
      </Button>
      {empty && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("couplePlanning.copy.empty", { month: monthInSentence(previousMonth, locale) })}
        </p>
      )}
    </div>
  );
}
