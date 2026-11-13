"use client";
// Client Component: menu suspenso interativo (foco, teclado) que lê o endereço atual no navegador
// para trocar só o idioma, mantendo caminho, aba e parte (feature 008, FR-002/FR-003).

import { Languages } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n/i18n-provider";
import { switchLocalePath } from "@/i18n/locale-routing";
import { saveCarryForLocaleSwitch } from "@/i18n/locale-switch-carry";
import { LOCALES, hasLocale } from "@/i18n/locales";

/** Seletor de idioma do cabeçalho: Português (Brasil) e English (US). */
export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(value: string) {
    if (!hasLocale(value) || value === locale) return;
    // A parte selecionada não fica no endereço; ela segue para a página no outro idioma por aqui
    saveCarryForLocaleSwitch();
    router.push(switchLocalePath(pathname, searchParams.toString(), value));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="min-h-11 min-w-11 gap-1.5 px-2.5"
          aria-label={t("languageSwitcher.label", {
            language: t(`languageSwitcher.options.${locale}`),
          })}
        >
          <Languages aria-hidden="true" />
          <span aria-hidden="true" className="text-sm font-semibold">
            {t(`languageSwitcher.short.${locale}`)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} className="min-w-48">
        <DropdownMenuRadioGroup value={locale} onValueChange={handleChange}>
          {LOCALES.map((option) => (
            // Cada nome fica no próprio idioma, para quem não lê o idioma atual (FR-012)
            <DropdownMenuRadioItem key={option} value={option} lang={option} className="min-h-11">
              {t(`languageSwitcher.options.${option}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
