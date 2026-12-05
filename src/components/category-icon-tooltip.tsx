"use client";
// Client Component: o tooltip é controlado por estado para abrir também ao toque (o Radix só abre
// com hover e foco).

import { useRef, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/i18n/i18n-provider";
import { categoryDisplayName } from "@/lib/category-style";

type CategoryIconTooltipProps = {
  /** Nome da categoria; `null` para gasto sem categoria */
  categoryName: string | null;
};

/**
 * Ícone da categoria que mostra o nome num tooltip (feature 017, FR-015 e FR-016): abre com o mouse,
 * com o foco do teclado e com o toque, e o nome acessível do botão é o da categoria. Alvo de 44 px.
 */
export function CategoryIconTooltip({ categoryName }: CategoryIconTooltipProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // O Radix fecha o tooltip já no pointerdown; por isso o estado de antes do toque é guardado aqui
  const pointer = useRef<{ type: string; wasOpen: boolean } | null>(null);
  const name = categoryDisplayName(t, categoryName);

  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={name}
            // Não é clicável: só mostra o nome, então sem cursor de mão (feature 022, FR-028)
            className="flex size-11 shrink-0 cursor-default items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onPointerDown={(event) => {
              pointer.current = { type: event.pointerType, wasOpen: open };
            }}
            onClick={(event) => {
              // Evita o fechamento automático do Radix; o mouse já abre por hover
              event.preventDefault();
              const last = pointer.current;
              pointer.current = null;
              if (last?.type === "mouse") return;
              setOpen(last ? !last.wasOpen : !open);
            }}
          >
            <CategoryIcon categoryName={categoryName} />
          </button>
        </TooltipTrigger>
        <TooltipContent>{name}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
