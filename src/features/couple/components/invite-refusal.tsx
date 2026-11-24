import { HeartCrack } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type InviteRefusalProps = {
  /** Aviso já traduzido com o motivo (couple.errors.<código>). */
  message: string;
  homeLabel: string;
  homeHref: string;
};

/**
 * Convite que não vale (feature 011, FR-010): só o aviso com o motivo e o link para a Home, sem
 * botões de aceite e sem nenhum dado de quem convidou. Sem estado: usado pela página (servidor) e
 * pela confirmação (cliente), por isso recebe os textos prontos.
 */
export function InviteRefusal({ message, homeLabel, homeHref }: InviteRefusalProps) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
      >
        <HeartCrack className="size-7" />
      </span>
      <p role="alert" className="text-base font-medium">
        {message}
      </p>
      <Button asChild variant="outline" className="w-full">
        <Link href={homeHref}>{homeLabel}</Link>
      </Button>
    </div>
  );
}
