import { Lock } from "lucide-react";

type CoupleShareRowProps = {
  /** Nome da linha ("Gastos do Casal"), já traduzido */
  name: string;
  /** Explicação ("Vem do planejamento do casal"), já traduzida */
  hint: string;
  /** Valor já formatado na moeda do usuário */
  amount: string;
};

/**
 * Item bloqueado "Gastos do Casal" (feature 015, FR-018 e FR-019): a parte do usuário nos gastos do
 * casal, calculada na leitura. Sem botões de editar e apagar: o valor vem do planejamento do casal.
 * O cadeado sempre vem com o texto, para a informação não depender só do ícone. Os textos chegam
 * prontos de quem desenha a lista (ExpenseList e GoalList), que já tem o tradutor do servidor.
 */
export function CoupleShareRow({ name, hint, amount }: CoupleShareRowProps) {
  return (
    <li data-testid="couple-share-row" className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
      >
        <Lock className="size-4.5" />
      </span>
      <div className="flex min-w-0 flex-1 basis-40 flex-col">
        <span className="truncate font-semibold">{name}</span>
        <span className="text-sm text-muted-foreground">{hint}</span>
      </div>
      <span className="font-semibold tabular-nums">{amount}</span>
    </li>
  );
}
