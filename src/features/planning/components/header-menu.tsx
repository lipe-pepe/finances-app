"use client";
// Client Component: painel lateral interativo do cabeçalho no celular (feature 024, FR-022).

import { Menu } from "lucide-react";
import { useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { HeaderLinks, type AppHeaderSection } from "@/features/planning/components/header-nav";
import { useIsNarrow } from "@/hooks/use-is-narrow";
import { LanguageSwitcher } from "@/i18n/components/language-switcher";
import { useI18n } from "@/i18n/i18n-provider";

export function HeaderMenu({ current }: { current: AppHeaderSection | null }) {
  const { t } = useI18n();
  const narrow = useIsNarrow();
  const [open, setOpen] = useState(false);
  // Tela alargada com o menu aberto: ele fecha (os links voltam para o cabeçalho)
  if (open && !narrow) setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("nav.openMenu")} className="size-11 tablet:hidden">
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" aria-describedby={undefined} className="gap-6 p-4">
        <SheetTitle className="flex min-h-11 items-center">{t("nav.menu")}</SheetTitle>
        <HeaderLinks
          current={current}
          className="flex flex-col"
          linkClassName="w-full"
          onNavigate={() => setOpen(false)}
        />
        <div className="flex flex-col gap-2 border-t pt-4">
          <div className="flex items-center justify-between gap-3 px-3">
            <span>{t("nav.language")}</span>
            <LanguageSwitcher />
          </div>
          <div className="flex items-center justify-between gap-3 px-3">
            <span>{t("nav.theme")}</span>
            <ThemeToggle />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
