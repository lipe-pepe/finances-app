import "server-only";
import { createHash, randomBytes } from "node:crypto";

// Convite de parceiro (feature 011, research R2): o token vai só no link; o banco guarda o hash.

/** Validade do convite (clarificação: 7 dias, uso único). */
export const INVITE_TTL_DAYS = 7;

/** 32 bytes aleatórios em base64url (43 caracteres). */
export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Hash guardado no banco; o token em claro nunca é gravado nem logado. */
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Data de expiração a partir de agora. */
export function inviteExpiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
}
