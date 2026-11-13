"use client";
// Client Component: seletor sempre editável que abre o aviso de não conversão assim que outra
// moeda é escolhida e salva sozinho ao confirmar (feature 008, US2) — estado, diálogo e eventos.

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateCurrency } from "@/features/profile/actions";
import { useI18n } from "@/i18n/i18n-provider";
import { CURRENCIES, type Currency } from "@/lib/currency";
import { runAction } from "@/lib/handle-action-result";
import { currencySymbol } from "@/lib/money";

type CurrencySelectProps = {
  /** Moeda salva no perfil (vinda do servidor) */
  currency: Currency;
};

function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value);
}

/**
 * Moeda do perfil, fora do formulário de nome e sobrenome (FR-015). Escolher outra moeda abre na
 * hora o aviso de que nada será convertido (FR-016); confirmar salva, cancelar volta à anterior
 * (FR-017). Estados: data-model.md, "Transições — troca de moeda".
 */
export function CurrencySelect({ currency }: CurrencySelectProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const fieldId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Moeda exibida: a salva, ou a recém-salva até o servidor revalidar a página
  const [shown, setShown] = useState<Currency>(currency);
  // Acompanha a moeda do servidor quando ela muda (ex.: depois da revalidação)
  const [serverCurrency, setServerCurrency] = useState<Currency>(currency);
  if (currency !== serverCurrency) {
    setServerCurrency(currency);
    setShown(currency);
  }
  // Moeda escolhida aguardando confirmação no aviso
  const [pending, setPending] = useState<Currency | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const label = (code: Currency) =>
    `${t(`currency.names.${code}`)} (${currencySymbol(locale, code)})`;

  function handleChange(value: string) {
    if (!isCurrency(value) || value === shown) return;
    setSavedMessage(null);
    setErrorKey(null);
    setPending(value);
  }

  async function confirm() {
    if (!pending) return;
    const next = pending;
    setPending(null);
    setSaving(true);
    const outcome = await runAction(() => updateCurrency(next), {
      router,
      onSuccess: () => {
        setShown(next);
        setSavedMessage(t("profile.currency.saved"));
      },
    });
    setSaving(false);
    // Em qualquer falha a moeda anterior continua valendo (edge case "Falha ao salvar")
    if (!outcome.ok) setErrorKey(outcome.messageKey ?? "errors.generic");
  }

  const selectId = `${fieldId}-currency`;
  const helpId = `${fieldId}-help`;

  return (
    <section aria-labelledby={`${fieldId}-title`} className="flex flex-col gap-3">
      <h2 id={`${fieldId}-title`} className="text-lg font-semibold">
        {t("profile.currency.title")}
      </h2>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={selectId}>{t("profile.currency.field")}</Label>
        <Select value={pending ?? shown} onValueChange={handleChange} disabled={saving}>
          <SelectTrigger
            id={selectId}
            ref={triggerRef}
            aria-describedby={helpId}
            className="min-h-11 w-full sm:w-72"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCIES.map((code) => (
              <SelectItem key={code} value={code} className="min-h-11">
                {label(code)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id={helpId} className="text-sm text-muted-foreground">
          {t("profile.currency.help")}
        </p>
      </div>
      {errorKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey)}
        </p>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {savedMessage}
      </p>

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            // Sem gatilho próprio: o foco volta ao seletor de moeda
            event.preventDefault();
            triggerRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending &&
                t("profile.currency.confirmTitle", { currency: t(`currency.names.${pending}`) })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending &&
                t("profile.currency.confirmDescription", {
                  currency: t(`currency.names.${pending}`),
                })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirm()}>
              {t("profile.currency.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
