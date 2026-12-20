import "server-only";
import {
  CLOSING_EMAIL_MAX_ATTEMPTS,
  CLOSING_EMAIL_PENDING_STALE_MINUTES,
  type ClosingEmailKind,
  type ClosingEmailView,
} from "@/lib/closing-emails";
import { prisma } from "@/lib/prisma";

// Registro dos envios (feature 026, research R5): no máximo um email por pessoa, tipo e mês, e
// novas tentativas só para quem falhou ou ficou preso.

/**
 * Reserva o envio. Devolve o id do registro só para quem reservou; `null` se já foi enviado, se está
 * em andamento há pouco tempo ou se chegou ao máximo de tentativas. Atômico: duas execuções ao mesmo
 * tempo nunca reservam o mesmo envio (FR-014).
 */
export async function claimDelivery(input: {
  userId: string;
  kind: ClosingEmailKind;
  month: string;
  view: ClosingEmailView;
}): Promise<string | null> {
  const { userId, kind, month, view } = input;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    INSERT INTO closing_email_deliveries (user_id, kind, month, view, status, attempts, updated_at)
    VALUES (${userId}::uuid, ${kind}::closing_email_kind, ${month}::date, ${view}::closing_view,
            'pending', 0, now())
    ON CONFLICT (user_id, kind, month) DO UPDATE
      SET status = 'pending',
          view = EXCLUDED.view,
          -- Um pending parado conta como tentativa perdida
          attempts = closing_email_deliveries.attempts
            + CASE WHEN closing_email_deliveries.status = 'pending' THEN 1 ELSE 0 END,
          updated_at = now()
      WHERE closing_email_deliveries.attempts < ${CLOSING_EMAIL_MAX_ATTEMPTS}::int
        AND (
          closing_email_deliveries.status = 'failed'
          OR (
            closing_email_deliveries.status = 'pending'
            AND closing_email_deliveries.updated_at
                < now() - make_interval(mins => ${CLOSING_EMAIL_PENDING_STALE_MINUTES}::int)
          )
        )
    RETURNING id::text AS id
  `;
  return rows[0]?.id ?? null;
}

/** Registra a entrega concluída. */
export async function markSent(id: string, providerMessageId: string): Promise<void> {
  await prisma.closingEmailDelivery.update({
    where: { id },
    data: {
      status: "sent",
      providerMessageId: providerMessageId || null,
      sentAt: new Date(),
      lastError: null,
    },
  });
}

/** Registra a falha (uma tentativa a mais); a mensagem não deve ter dados pessoais. */
export async function markFailed(id: string, error: string): Promise<void> {
  await prisma.closingEmailDelivery.update({
    where: { id },
    data: { status: "failed", attempts: { increment: 1 }, lastError: error.slice(0, 500) },
  });
}
