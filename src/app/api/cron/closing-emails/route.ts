import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { closingEmailBuilders } from "@/features/closing-emails/builders";
import { runClosingEmailJob } from "@/features/closing-emails/run-job";
import { createResendSender } from "@/features/closing-emails/sender";
import { getToday, isValidCalendarDate } from "@/lib/calendar";
import { resolveClosingEmailJob } from "@/lib/closing-emails";
import { getClosingEmailsEnv } from "@/lib/server-env";

// Rota chamada pelo Supabase Cron (pg_net) de hora em hora, das 9h às 18h de Brasília (feature 026,
// contracts/endpoints.md §1). Decide pelo dia de hoje qual email sai, para quem, e entrega pelo
// Resend. Fora do segmento [lang] e do proxy (research R11); protegida pelo CRON_SECRET.

// Um envio sequencial com pausa de 600 ms leva alguns minutos para centenas de pessoas
export const maxDuration = 300;

const bodySchema = z.object({
  // Só para testes e reenvio manual; sem ela vale o dia de hoje no fuso do app
  today: z.string().refine(isValidCalendarDate, "invalid date").optional(),
});

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

/** Compara o segredo em tempo constante. */
function secretMatches(received: string | null, expected: string): boolean {
  const prefix = "Bearer ";
  if (!received?.startsWith(prefix)) return false;
  const given = Buffer.from(received.slice(prefix.length));
  const wanted = Buffer.from(expected);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export async function POST(request: Request): Promise<Response> {
  const env = getClosingEmailsEnv();
  if (!env) {
    console.error("Emails de fechamento: faltam variáveis de ambiente (APP_URL, RESEND_API_KEY, EMAIL_FROM, CRON_SECRET).");
    return json({ error: "misconfigured" }, 500);
  }
  if (!secretMatches(request.headers.get("authorization"), env.cronSecret)) {
    return json({ error: "unauthorized" }, 401);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return json({ error: "invalid_body" }, 400);
  }

  const today = parsed.data.today ?? getToday(new Date());
  const job = resolveClosingEmailJob(today);
  if (!job) {
    return new Response(null, { status: 204 });
  }

  const result = await runClosingEmailJob({
    job,
    env,
    sender: createResendSender({ apiKey: env.resendApiKey, from: env.emailFrom }),
    builders: closingEmailBuilders,
  });
  return json(result, 200);
}
