import "server-only";
import type { AppLocale } from "@/generated/prisma/client";
import { hasLocale, type Locale } from "@/i18n/locales";
import { prisma } from "@/lib/prisma";

// Preferências de email por pessoa (feature 026, data-model.md). Sem linha = emails ligados e idioma
// vazio; a linha nasce sob demanda (upsert). Toda escrita passa pelo servidor.

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Token do link de descadastro: um UUID. Qualquer outra coisa é tratada como inexistente. */
export function isUnsubscribeToken(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function toAppLocale(locale: Locale): AppLocale {
  return locale === "pt-BR" ? "pt_BR" : "en_US";
}

function fromAppLocale(locale: AppLocale | null): Locale | null {
  if (!locale) return null;
  const value = locale === "pt_BR" ? "pt-BR" : "en-US";
  return hasLocale(value) ? value : null;
}

export type EmailPreferenceState = { enabled: boolean; locale: Locale | null };

/** Preferência da pessoa; sem linha, ligada e sem idioma guardado. */
export async function getEmailPreference(userId: string): Promise<EmailPreferenceState> {
  const row = await prisma.emailPreference.findUnique({ where: { userId } });
  return { enabled: row?.closingEmailsEnabled ?? true, locale: fromAppLocale(row?.locale ?? null) };
}

/** Token de descadastro da pessoa, criando a linha se ainda não existir. Estável entre chamadas. */
export async function ensureUnsubscribeToken(userId: string): Promise<string> {
  const row = await prisma.emailPreference.upsert({
    where: { userId },
    create: { userId },
    // Sem mudanças: só garante a linha e devolve o token
    update: {},
    select: { unsubscribeToken: true },
  });
  return row.unsubscribeToken;
}

/** Liga ou desliga os emails de fechamento da pessoa (Configurações › Perfil). */
export async function setClosingEmailsEnabled(userId: string, enabled: boolean): Promise<void> {
  await prisma.emailPreference.upsert({
    where: { userId },
    create: { userId, closingEmailsEnabled: enabled },
    update: { closingEmailsEnabled: enabled },
  });
}

export type UnsubscribeResult = { ok: true; locale: Locale | null } | { ok: false };

/**
 * Descadastro pelo link do email: desliga só a pessoa dona do token (idempotente). Token fora do
 * formato ou inexistente → `{ ok: false }` e nada muda (FR-019).
 */
export async function unsubscribeByToken(token: unknown): Promise<UnsubscribeResult> {
  if (!isUnsubscribeToken(token)) return { ok: false };
  const row = await prisma.emailPreference.findUnique({ where: { unsubscribeToken: token } });
  if (!row) return { ok: false };
  if (row.closingEmailsEnabled) {
    await prisma.emailPreference.update({
      where: { userId: row.userId },
      data: { closingEmailsEnabled: false },
    });
  }
  return { ok: true, locale: fromAppLocale(row.locale) };
}

/** Guarda o último idioma usado no app (FR-025); só grava quando muda. */
export async function saveLastLocale(userId: string, locale: Locale): Promise<void> {
  const appLocale = toAppLocale(locale);
  const current = await prisma.emailPreference.findUnique({
    where: { userId },
    select: { locale: true },
  });
  if (current?.locale === appLocale) return;
  await prisma.emailPreference.upsert({
    where: { userId },
    create: { userId, locale: appLocale },
    update: { locale: appLocale },
  });
}
