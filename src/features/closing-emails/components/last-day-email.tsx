// Email "Último dia do mês" (feature 026, contracts/emails.md): lembrete de registrar os ganhos. Sem
// nenhum valor em dinheiro (FR-017). Server Component sem estado.

import {
  ClosingEmailLayout,
  EmailButton,
  EmailHeading,
  EmailParagraph,
} from "@/features/closing-emails/components/closing-email-layout";
import { greeting } from "@/features/closing-emails/components/first-day-email";
import type { Translator } from "@/i18n/translator";
import type { ClosingEmailLinks, ClosingEmailView } from "@/lib/closing-emails";

type LastDayEmailProps = {
  i18n: Translator;
  appUrl: string;
  links: ClosingEmailLinks;
  firstName: string | null;
  view: ClosingEmailView;
  /** Assunto e título já montados */
  subject: string;
  /** Texto do lembrete já montado (individual ou do casal) */
  body: string;
};

export function LastDayEmail({
  i18n,
  appUrl,
  links,
  firstName,
  subject,
  body,
}: LastDayEmailProps) {
  const { t } = i18n;
  return (
    <ClosingEmailLayout locale={i18n.locale} title={subject} appUrl={appUrl} links={links} t={t}>
      <EmailHeading>{subject}</EmailHeading>
      <EmailParagraph>{greeting(i18n, firstName)}</EmailParagraph>
      <EmailParagraph>{body}</EmailParagraph>
      <EmailButton href={links.registerIncome}>{t("closingEmails.lastDay.button")}</EmailButton>
    </ClosingEmailLayout>
  );
}

/** Texto do lembrete conforme a aba (FR-002: no casal, "de vocês"). */
export function lastDayBody(
  i18n: Pick<Translator, "t">,
  view: ClosingEmailView,
  month: string,
): string {
  return i18n.t(view === "couple" ? "closingEmails.lastDay.couple" : "closingEmails.lastDay.individual", {
    month,
  });
}
