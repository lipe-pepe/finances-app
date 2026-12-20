import "server-only";
import { resolveEmailLocale, pickClosingEmailView, type ClosingEmailView } from "@/lib/closing-emails";
import type { Locale } from "@/i18n/locales";
import { DEFAULT_CURRENCY, type Currency, CURRENCIES } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

// Quem recebe os emails de fechamento de um mês (feature 026, research R4).

export type ClosingEmailRecipient = {
  userId: string;
  email: string;
  firstName: string | null;
  locale: Locale;
  currency: Currency;
  /** Aba do email: casal com prioridade (FR-002) */
  view: ClosingEmailView;
  /** Nulo até a pessoa ter uma linha em email_preferences; o job a cria antes de enviar */
  unsubscribeToken: string | null;
};

type RecipientRow = {
  userId: string;
  email: string;
  firstName: string | null;
  currency: string;
  locale: string | null;
  unsubscribeToken: string | null;
  personalConfirmed: boolean;
  coupleConfirmed: boolean;
};

function toCurrency(value: string): Currency {
  return (CURRENCIES as readonly string[]).includes(value) ? (value as Currency) : DEFAULT_CURRENCY;
}

/**
 * Pessoas com planejamento individual confirmado em `month` ("YYYY-MM-01") ou membros de um casal
 * ATIVO com o planejamento do casal confirmado nele, menos quem desligou os emails e quem não tem
 * email confirmado. `auth.users` é só lido. A prévia do casal só sai no casal ativo (research R4).
 */
export async function listClosingEmailRecipients(month: string): Promise<ClosingEmailRecipient[]> {
  const rows = await prisma.$queryRaw<RecipientRow[]>`
    SELECT
      u.id::text AS "userId",
      u.email::text AS email,
      pr.first_name AS "firstName",
      COALESCE(pr.currency::text, 'BRL') AS currency,
      ep.locale::text AS locale,
      ep.unsubscribe_token::text AS "unsubscribeToken",
      (pp.user_id IS NOT NULL) AS "personalConfirmed",
      (cpl.id IS NOT NULL) AS "coupleConfirmed"
    FROM auth.users u
    LEFT JOIN profiles pr ON pr.user_id = u.id
    LEFT JOIN email_preferences ep ON ep.user_id = u.id
    LEFT JOIN personal_plannings pp
      ON pp.user_id = u.id AND pp.month = ${month}::date AND pp.confirmed_at IS NOT NULL
    LEFT JOIN couple_members cm ON cm.user_id = u.id
    LEFT JOIN couple_plannings cpl
      ON cpl.couple_id = cm.couple_id AND cpl.month = ${month}::date AND cpl.confirmed_at IS NOT NULL
    WHERE u.email IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL
      AND COALESCE(ep.closing_emails_enabled, true)
      AND (pp.user_id IS NOT NULL OR cpl.id IS NOT NULL)
    ORDER BY u.created_at, u.id
  `;

  return rows.flatMap((row) => {
    const view = pickClosingEmailView({
      coupleConfirmed: row.coupleConfirmed,
      personalConfirmed: row.personalConfirmed,
    });
    if (!view) return [];
    return [
      {
        userId: row.userId,
        email: row.email,
        firstName: row.firstName?.trim() || null,
        locale: resolveEmailLocale(row.locale),
        currency: toCurrency(row.currency),
        view,
        unsubscribeToken: row.unsubscribeToken,
      },
    ];
  });
}
