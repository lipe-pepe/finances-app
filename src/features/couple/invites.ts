import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { InviteError } from "@/lib/invite-path";

// Convite de parceiro (feature 011, research R2 e R4): o token vai só no link; o banco guarda o
// hash. O aceite é atômico.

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

export type AcceptInviteResult = { ok: true; coupleId: string } | { ok: false; error: InviteError };

/** Recusa interna que desfaz a transação e vira o código de erro. */
class InviteRejection extends Error {
  constructor(public readonly code: InviteError) {
    super(code);
  }
}

/** Violação de chave única/primária do Prisma (P2002). */
function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/**
 * Aceita o convite de `token` em nome de `acceptorId` (feature 011, research R4), numa transação:
 * valida o convite, marca-o `accepted` (só se ainda `pending`) e cria o casal com os dois membros.
 * A PK de `couple_members` garante um casal por pessoa mesmo com aceites simultâneos.
 */
export async function acceptPartnerInvite(acceptorId: string, token: string): Promise<AcceptInviteResult> {
  try {
    const coupleId = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const invite = await tx.partnerInvite.findUnique({ where: { tokenHash: hashInviteToken(token) } });
      if (!invite || invite.status !== "pending") throw new InviteRejection("invalid");
      if (invite.expiresAt <= now) throw new InviteRejection("expired");
      if (invite.inviterId === acceptorId) throw new InviteRejection("own");

      const paired = await tx.coupleMember.findMany({
        where: { userId: { in: [acceptorId, invite.inviterId] } },
        select: { userId: true },
      });
      if (paired.some((member) => member.userId === acceptorId)) throw new InviteRejection("already-paired");
      if (paired.length > 0) throw new InviteRejection("inviter-paired");

      const claimed = await tx.partnerInvite.updateMany({
        where: { id: invite.id, status: "pending" },
        data: { status: "accepted", acceptedBy: acceptorId, acceptedAt: now },
      });
      // Outro aceite venceu a corrida
      if (claimed.count === 0) throw new InviteRejection("invalid");

      const couple = await tx.couple.create({
        data: { members: { create: [{ userId: invite.inviterId }, { userId: acceptorId }] } },
        select: { id: true },
      });
      return couple.id;
    });
    return { ok: true, coupleId };
  } catch (error) {
    if (error instanceof InviteRejection) return { ok: false, error: error.code };
    if (isUniqueViolation(error)) return { ok: false, error: "already-paired" };
    throw error;
  }
}
