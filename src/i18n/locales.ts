// Idiomas suportados pela plataforma (feature 008, FR-001). O código aparece no endereço
// (/pt-BR/..., /en-US/...) e no cookie que lembra a escolha do usuário.

export const LOCALES = ["pt-BR", "en-US"] as const;

export type Locale = (typeof LOCALES)[number];

/** Idioma usado quando nada mais indica a preferência do usuário (FR-008). */
export const DEFAULT_LOCALE: Locale = "pt-BR";

/** Cookie que guarda o último idioma usado neste navegador (FR-007). */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Indica se o valor é um dos idiomas suportados (comparação exata, sensível a maiúsculas). */
export function hasLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Converte um valor qualquer (ex.: campo de FormData) em idioma; inválido → idioma padrão. */
export function resolveLocale(value: unknown): Locale {
  return hasLocale(value) ? value : DEFAULT_LOCALE;
}
