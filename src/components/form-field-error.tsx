"use client";
// Client Component: traduz a mensagem-chave com o idioma e a moeda do I18nProvider.

import { useI18n } from "@/i18n/i18n-provider";
import { translateMessage } from "@/i18n/messages";

type FormFieldErrorProps = {
  id: string;
  /** Chave da mensagem (ex.: "validation.nameRequired"), vinda do Zod ou do servidor */
  message?: string;
};

/** Mensagem de erro de um campo de formulário, ligada ao input via aria-describedby. */
export function FormFieldError({ id, message }: FormFieldErrorProps) {
  const i18n = useI18n();
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {translateMessage(i18n, message)}
    </p>
  );
}
