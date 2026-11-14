import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { getAuthEmail } from "@/features/couple/auth-email";
import { getDisplayName, getInitials } from "@/lib/initials";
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

/** Prévia do convite para a tela de confirmação (research R10): sem foto de quem convidou. */
export type InvitePreview =
  | { ok: true; inviter: { displayName: string; initials: string } }
  | { ok: false; error: InviteError };

type InviteRow = { id: string; inviterId: string };
type Db = Prisma.TransactionClient | typeof prisma;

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
 * Checagens do convite, na ordem de research R4 (passos 1–3), sem escrever nada. Lança
 * `InviteRejection` com o motivo; devolve o convite quando ele vale para `userId`.
 */
async function checkInvite(db: Db, userId: string, token: string, now: Date): Promise<InviteRow> {
  const invite = await db.partnerInvite.findUnique({
    where: { tokenHash: hashInviteToken(token) },
    select: { id: true, inviterId: true, status: true, expiresAt: true },
  });
  if (!invite || invite.status !== "pending") throw new InviteRejection("invalid");
  if (invite.expiresAt <= now) throw new InviteRejection("expired");
  if (invite.inviterId === userId) throw new InviteRejection("own");

  const paired = await db.coupleMember.findMany({
    where: { userId: { in: [userId, invite.inviterId] } },
    select: { userId: true },
  });
  if (paired.some((member) => member.userId === userId)) throw new InviteRejection("already-paired");
  if (paired.length > 0) throw new InviteRejection("inviter-paired");
  return { id: invite.id, inviterId: invite.inviterId };
}

/**
 * Prévia do convite para quem abriu o link (feature 011, FR-008): só lê. Com convite válido,
 * devolve o nome (ou email) e as iniciais de quem convidou; nas recusas, nada de quem convidou é
 * lido.
 */
export async function previewPartnerInvite(viewerId: string, token: string): Promise<InvitePreview> {
  let invite: InviteRow;
  try {
    invite = await checkInvite(prisma, viewerId, token, new Date());
  } catch (error) {
    if (error instanceof InviteRejection) return { ok: false, error: error.code };
    throw error;
  }

  const [profile, email] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId: invite.inviterId },
      select: { firstName: true, lastName: true },
    }),
    getAuthEmail(invite.inviterId),
  ]);
  const names = { firstName: profile?.firstName ?? null, lastName: profile?.lastName ?? null, email };
  return { ok: true, inviter: { displayName: getDisplayName(names), initials: getInitials(names) } };
}

/**
 * Aceita o convite de `token` em nome de `acceptorId` (feature 011, research R4), numa transação:
 * refaz as checagens, marca o convite `accepted` (só se ainda `pending`) e cria o casal com os dois
 * membros. A PK de `couple_members` garante um casal por pessoa mesmo com aceites simultâneos.
 */
export async function acceptPartnerInvite(acceptorId: string, token: string): Promise<AcceptInviteResult> {
  try {
    const coupleId = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const invite = await checkInvite(tx, acceptorId, token, now);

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
