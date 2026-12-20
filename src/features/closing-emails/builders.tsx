import "server-only";
import { FirstDayEmail, greeting, previewSentence } from "@/features/closing-emails/components/first-day-email";
import { LastDayEmail, lastDayBody } from "@/features/closing-emails/components/last-day-email";
import { getClosingPreview } from "@/features/closing-emails/preview";
import { renderClosingEmail } from "@/features/closing-emails/render";
import type { BuildEmailInput, BuiltEmail, EmailBuilder } from "@/features/closing-emails/run-job";
import { loadDictionary } from "@/i18n/load-dictionary";
import type { Locale } from "@/i18n/locales";
import { createTranslator, type Translator } from "@/i18n/translator";
import { APP_NAME } from "@/lib/app-name";
import { getToday } from "@/lib/calendar";
import type { ClosingEmailKind, ClosingEmailLinks } from "@/lib/closing-emails";
import { monthInSentence } from "@/lib/planning-month";

// Montagem dos emails de cada tipo (feature 026, contracts/emails.md). Usa o tradutor do idioma e a
// moeda de quem recebe, sem depender do I18nProvider (não há requisição de página aqui).

async function translatorFor(input: BuildEmailInput): Promise<Translator> {
  const dictionary = await loadDictionary(input.recipient.locale);
  return createTranslator(input.recipient.locale, dictionary, input.recipient.currency);
}

/** Primeira letra maiúscula, para o começo da frase ("Novembro fechou!"). */
function upperFirst(text: string, locale: Locale): string {
  return `${text.charAt(0).toLocaleUpperCase(locale)}${text.slice(1)}`;
}

/** Rodapé em texto puro: o mesmo texto do HTML, com as URLs por extenso. */
function footerLines(i18n: Translator, links: ClosingEmailLinks): string[] {
  return [
    i18n.t("closingEmails.common.footer", { appName: APP_NAME }),
    `${i18n.t("closingEmails.common.unsubscribe")}: ${links.unsubscribePage}`,
    `${i18n.t("closingEmails.common.settings")}: ${links.settings}`,
  ];
}

/** "Primeiro dia do mês": prévia do Fechamento do mês que acabou de fechar (FR-002 a FR-005). */
export const buildFirstDayEmail: EmailBuilder = async (input): Promise<BuiltEmail> => {
  const { recipient, month, appUrl, links } = input;
  const i18n = await translatorFor(input);
  const preview = await getClosingPreview(recipient.userId, month, recipient.view, getToday(new Date()));
  if (!preview) {
    throw new Error("Sem prévia: o planejamento do mês não está mais confirmado");
  }
  const subject = i18n.t("closingEmails.firstDay.subject", {
    month: upperFirst(monthInSentence(month, recipient.locale), recipient.locale),
  });
  const { html, text } = renderClosingEmail(
    <FirstDayEmail
      i18n={i18n}
      appUrl={appUrl}
      links={links}
      firstName={recipient.firstName}
      view={recipient.view}
      subject={subject}
      preview={preview}
    />,
    [
      subject,
      "",
      greeting(i18n, recipient.firstName),
      "",
      `${preview.kind === "over" ? `${i18n.t("closingEmails.firstDay.alertPrefix")} ` : preview.kind === "saved" ? "✓ " : ""}${previewSentence(i18n, recipient.view, preview)}`,
      i18n.t("closingEmails.firstDay.support", {
        planned: i18n.formatMoney(preview.plannedCents),
        spent: i18n.formatMoney(preview.spentCents),
      }),
      "",
      `${i18n.t("closingEmails.firstDay.button")}: ${links.closing}`,
      "",
      ...footerLines(i18n, links),
    ],
  );
  return { subject, html, text };
};

/** "Último dia do mês": lembrete de registrar os ganhos do mês que está acabando (FR-001). */
export const buildLastDayEmail: EmailBuilder = async (input): Promise<BuiltEmail> => {
  const { recipient, month, appUrl, links } = input;
  const i18n = await translatorFor(input);
  const monthName = monthInSentence(month, recipient.locale);
  const subject = i18n.t("closingEmails.lastDay.subject", { month: monthName });
  const body = lastDayBody(i18n, recipient.view, monthName);
  const { html, text } = renderClosingEmail(
    <LastDayEmail
      i18n={i18n}
      appUrl={appUrl}
      links={links}
      firstName={recipient.firstName}
      view={recipient.view}
      subject={subject}
      body={body}
    />,
    [
      subject,
      "",
      greeting(i18n, recipient.firstName),
      "",
      body,
      "",
      `${i18n.t("closingEmails.lastDay.button")}: ${links.registerIncome}`,
      "",
      ...footerLines(i18n, links),
    ],
  );
  return { subject, html, text };
};

export const closingEmailBuilders: Record<ClosingEmailKind, EmailBuilder> = {
  first_day: buildFirstDayEmail,
  last_day: buildLastDayEmail,
};
