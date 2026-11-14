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
