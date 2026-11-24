import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";

type BackLinkProps = {
  /** Endereço da Home (aba certa), já localizado */
  href: string;
};

/**
 * Botão "Voltar" no topo das páginas fora da Home (feature 017, FR-011 a FR-014): é um link para a
 * Home na aba da página, não `router.back()`, por isso não precisa de cliente.
 */
export async function BackLink({ href }: BackLinkProps) {
  const { t } = await getI18n();
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t("common.back")}
    </Link>
  );
}
