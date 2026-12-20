// Email "Primeiro dia do mês" (feature 026, contracts/emails.md): prévia do Fechamento. Server
// Component sem estado; cores só do email-theme.ts. A cor nunca é a única pista (FR-005): o
// positivo tem o ✓ e o texto, o alerta tem "Atenção:".

import {
  ClosingEmailLayout,
  EmailButton,
  EmailHeading,
  EmailParagraph,
} from "@/features/closing-emails/components/closing-email-layout";
import { emailTheme } from "@/features/closing-emails/email-theme";
import type { Translator } from "@/i18n/translator";
import type { ClosingEmailLinks, ClosingEmailView } from "@/lib/closing-emails";
import type { ClosingResult } from "@/lib/month-closing";

const { color, space, radius, fontSize, lineHeight } = emailTheme;

type FirstDayEmailProps = {
  i18n: Translator;
  appUrl: string;
  links: ClosingEmailLinks;
  firstName: string | null;
  view: ClosingEmailView;
  /** Assunto e título já montados */
  subject: string;
  preview: ClosingResult;
};

/** Frase da prévia no idioma e na moeda de quem recebe, sem o ✓ nem o "Atenção:". */
export function previewSentence(
  i18n: Pick<Translator, "t" | "formatMoney">,
  view: ClosingEmailView,
  preview: ClosingResult,
): string {
  const amount = i18n.formatMoney(preview.amountCents);
  const couple = view === "couple";
  switch (preview.kind) {
    case "saved":
      return i18n.t(couple ? "closingEmails.firstDay.savedCouple" : "closingEmails.firstDay.savedIndividual", { amount });
    case "over":
      return i18n.t("closingEmails.firstDay.over", { amount });
    case "exact":
      return i18n.t(couple ? "closingEmails.firstDay.exactCouple" : "closingEmails.firstDay.exactIndividual");
  }
}

export function FirstDayEmail({
  i18n,
  appUrl,
  links,
  firstName,
  view,
  subject,
  preview,
}: FirstDayEmailProps) {
  const { t } = i18n;
  const sentence = previewSentence(i18n, view, preview);
  const tone =
    preview.kind === "saved"
      ? { text: color.positive, background: color.positiveSoft }
      : preview.kind === "over"
        ? { text: color.alert, background: color.alertSoft }
        : { text: color.text, background: color.background };

  return (
    <ClosingEmailLayout locale={i18n.locale} title={subject} appUrl={appUrl} links={links} t={t}>
      <EmailHeading>{subject}</EmailHeading>
      <EmailParagraph>{greeting(i18n, firstName)}</EmailParagraph>
      <div
        style={{
          backgroundColor: tone.background,
          color: tone.text,
          borderRadius: radius.card,
          padding: `${space.md} ${space.lg}`,
          margin: `0 0 ${space.sm}`,
          fontSize: fontSize.lead,
          lineHeight: lineHeight.title,
          fontWeight: 700,
        }}
      >
        {preview.kind === "saved" && <span aria-hidden="true">✓ </span>}
        {preview.kind === "over" && <>{t("closingEmails.firstDay.alertPrefix")} </>}
        {sentence}
      </div>
      <p
        style={{
          margin: `0 0 ${space.lg}`,
          color: color.textMuted,
          fontSize: fontSize.small,
        }}
      >
        {t("closingEmails.firstDay.support", {
          planned: i18n.formatMoney(preview.plannedCents),
          spent: i18n.formatMoney(preview.spentCents),
        })}
      </p>
      <EmailButton href={links.closing}>{t("closingEmails.firstDay.button")}</EmailButton>
    </ClosingEmailLayout>
  );
}

/** "Oi, Ana!" ou "Oi!" sem nome. */
export function greeting(i18n: Pick<Translator, "t">, firstName: string | null): string {
  if (!firstName) return i18n.t("closingEmails.common.greetingNoName");
  return i18n.t("closingEmails.common.greeting", { name: firstName });
}
