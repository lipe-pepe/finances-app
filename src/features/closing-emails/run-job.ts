import "server-only";
import {
  claimDelivery,
  markFailed,
  markSent,
} from "@/features/closing-emails/deliveries";
import { ensureUnsubscribeToken } from "@/features/closing-emails/preferences";
import {
  listClosingEmailRecipients,
  type ClosingEmailRecipient,
} from "@/features/closing-emails/recipients";
import type { EmailSender } from "@/features/closing-emails/sender";
import {
  closingEmailLinks,
  type ClosingEmailJob,
  type ClosingEmailKind,
  type ClosingEmailLinks,
} from "@/lib/closing-emails";
import type { ClosingEmailsEnv } from "@/lib/server-env";

// Executa um job de emails de fechamento (feature 026, contracts/endpoints.md §1): para cada pessoa
// elegível, reserva o envio, monta o email do tipo e entrega, registrando o resultado.

/** Pausa entre envios: o plano grátis do Resend aceita 2 requisições por segundo (plan.md). */
export const SEND_INTERVAL_MS = 600;

export type BuiltEmail = { subject: string; html: string; text: string };

export type BuildEmailInput = {
  recipient: ClosingEmailRecipient;
  /** Dia 1 do mês de referência do job */
  month: string;
  appUrl: string;
  links: ClosingEmailLinks;
};

/** Monta o email de um tipo para uma pessoa. */
export type EmailBuilder = (input: BuildEmailInput) => Promise<BuiltEmail>;

export type RunJobResult = {
  kind: ClosingEmailKind;
  month: string;
  sent: number;
  failed: number;
  skipped: number;
};

export type RunJobDeps = {
  job: ClosingEmailJob;
  env: ClosingEmailsEnv;
  sender: EmailSender;
  /** Mapa tipo → montagem do email (a US1 e a US2 preenchem as duas entradas) */
  builders: Record<ClosingEmailKind, EmailBuilder>;
  /** Pausa entre envios; os testes passam 0 */
  intervalMs?: number;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function runClosingEmailJob(deps: RunJobDeps): Promise<RunJobResult> {
  const { job, env, sender, builders } = deps;
  const intervalMs = deps.intervalMs ?? SEND_INTERVAL_MS;
  const result: RunJobResult = { kind: job.kind, month: job.month, sent: 0, failed: 0, skipped: 0 };

  const recipients = await listClosingEmailRecipients(job.month);
  let attempted = 0;

  for (const recipient of recipients) {
    const deliveryId = await claimDelivery({
      userId: recipient.userId,
      kind: job.kind,
      month: job.month,
      view: recipient.view,
    });
    if (!deliveryId) {
      result.skipped += 1;
      continue;
    }

    // Respeita o limite de requisições do provedor entre um envio e o seguinte
    if (attempted > 0 && intervalMs > 0) await sleep(intervalMs);
    attempted += 1;

    try {
      const token = recipient.unsubscribeToken ?? (await ensureUnsubscribeToken(recipient.userId));
      const links = closingEmailLinks({
        appUrl: env.appUrl,
        locale: recipient.locale,
        view: recipient.view,
        month: job.month,
        token,
      });
      const built = await builders[job.kind]({
        recipient,
        month: job.month,
        appUrl: env.appUrl,
        links,
      });
      const outcome = await sender.send({
        to: recipient.email,
        subject: built.subject,
        html: built.html,
        text: built.text,
        headers: {
          "List-Unsubscribe": `<${links.unsubscribeOneClick}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        idempotencyKey: `closing/${job.kind}/${job.month}/${recipient.userId}`,
      });
      if (outcome.ok) {
        await markSent(deliveryId, outcome.id);
        result.sent += 1;
      } else {
        await markFailed(deliveryId, outcome.error);
        result.failed += 1;
      }
    } catch (error) {
      // Falha de uma pessoa não para as outras. Sem email nem valores no log.
      console.error(
        "Falha ao enviar email de fechamento:",
        error instanceof Error ? error.name : "erro desconhecido",
      );
      await markFailed(deliveryId, "unexpected error").catch(() => undefined);
      result.failed += 1;
    }
  }

  return result;
}
