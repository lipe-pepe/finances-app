import { DEFAULT_LOCALE, LOCALES, hasLocale, type Locale } from "@/i18n/locales";

// Regras puras de idioma no endereço (feature 008, research R2), usadas pelo proxy, pelos links
// e pelo seletor de idioma. Os caminhos "sem idioma" são os mesmos de antes (/planning, /login).

// Primeiro segmento com cara de código de idioma (ex.: "fr", "fr-FR", "en-us")
const LOCALE_LIKE_SEGMENT = /^[a-z]{2}(?:-[A-Za-z]{2})?$/;

/**
 * Separa o idioma do restante do caminho. Um idioma não suportado (ex.: /fr-FR/control) é
 * removido e tratado como ausente, para o proxy levar à mesma página num idioma válido.
 */
export function splitLocale(pathname: string): { locale: Locale | null; rest: string } {
  const [, first = "", ...others] = pathname.split("/");
  if (!LOCALE_LIKE_SEGMENT.test(first)) {
    return { locale: null, rest: pathname };
  }
  const rest = `/${others.join("/")}`;
  return { locale: hasLocale(first) ? first : null, rest };
}

/** Lista os idiomas do cabeçalho Accept-Language em ordem de preferência (q decrescente). */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((entry, index) => {
      const [tag, ...params] = entry.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return { tag: tag.trim(), q: Number.isNaN(q) ? 0 : q, index };
    })
    .filter(({ tag, q }) => tag !== "" && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map(({ tag }) => tag);
}

/** Idioma suportado correspondente a uma etiqueta do navegador ("en-GB" → "en-US"). */
function matchLanguageTag(tag: string): Locale | null {
  const language = tag.toLowerCase().split("-")[0];
  return LOCALES.find((locale) => locale.toLowerCase().startsWith(`${language}-`)) ?? null;
}

/**
 * Idioma para um endereço sem idioma (FR-007/FR-008): cookie válido → primeiro idioma
 * suportado do navegador → pt-BR.
 */
export function resolvePreferredLocale(
  cookieValue: string | undefined,
  acceptLanguage: string | null | undefined,
): Locale {
  if (hasLocale(cookieValue)) {
    return cookieValue;
  }
  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    const match = matchLanguageTag(tag);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

/** Prefixa um caminho sem idioma (ex.: "/planning?tab=x") com o idioma. "/" vira "/pt-BR". */
export function localizePath(locale: Locale, path: string): string {
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Mesmo endereço (caminho e query) em outro idioma, para o seletor de idioma (FR-003). */
export function switchLocalePath(pathname: string, search: string, target: Locale): string {
  const { rest } = splitLocale(pathname);
  const query = search.startsWith("?") ? search.slice(1) : search;
  return `${localizePath(target, rest)}${query ? `?${query}` : ""}`;
}
