// Caminho do link de convite de parceiro (feature 011), sem o prefixo de idioma. É o único destino
// aceito no `next` do login, para não abrir redirecionamentos para qualquer lugar.

/** 32 bytes aleatórios em base64url = 43 caracteres. */
export const INVITE_TOKEN_LENGTH = 43;

const INVITE_PATH_PATTERN = /^\/invite\/[A-Za-z0-9_-]{43}$/;

/** Ex.: "/invite/abc…". */
export function invitePath(token: string): string {
  return `/invite/${token}`;
}

/** Indica se o valor é exatamente um caminho de convite válido (sem domínio, query ou "..").  */
export function isInvitePath(value: unknown): value is string {
  return typeof value === "string" && INVITE_PATH_PATTERN.test(value);
}

/** Motivos de recusa do convite, usados em `?invite=<código>` (feature 011, research R3). */
export const INVITE_ERRORS = ["invalid", "expired", "own", "already-paired", "inviter-paired"] as const;
export type InviteError = (typeof INVITE_ERRORS)[number];

/** Parâmetro da Home com o código de recusa. */
export const INVITE_ERROR_PARAM = "invite";

/** Lê o código de `?invite=`; qualquer outro valor é ignorado. */
export function parseInviteError(value: unknown): InviteError | null {
  return INVITE_ERRORS.find((code) => code === value) ?? null;
}

/** Chave da mensagem do código (`already-paired` → `couple.errors.alreadyPaired`). */
export function inviteErrorMessageKey(code: InviteError): string {
  return `couple.errors.${code.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())}`;
}
