import "server-only";

// Entrega dos emails (feature 026, contracts/endpoints.md §6). A rota só conhece a interface
// `EmailSender`; a implementação real fala com a API REST do Resend por `fetch` (research R2) e os
// testes usam a falsa, então nenhum teste manda email de verdade.

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** List-Unsubscribe e List-Unsubscribe-Post */
  headers: Record<string, string>;
  /** closing/<kind>/<month>/<userId>: uma nova tentativa não duplica o email */
  idempotencyKey: string;
};

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; error: string; retryable: boolean };

export interface EmailSender {
  send(email: OutgoingEmail): Promise<SendResult>;
}

const RESEND_URL = "https://api.resend.com/emails";

/** Tira endereços de email de uma mensagem de erro: o registro de falhas não guarda dados pessoais. */
function stripEmails(text: string): string {
  return text.replace(/[^\s<>"',;]+@[^\s<>"',;]+/g, "[email]").slice(0, 500);
}

type FetchFn = typeof fetch;

export function createResendSender(options: {
  apiKey: string;
  from: string;
  fetchFn?: FetchFn;
}): EmailSender {
  const fetchFn = options.fetchFn ?? fetch;
  return {
    async send(email) {
      let response: Response;
      try {
        response = await fetchFn(RESEND_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${options.apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": email.idempotencyKey,
          },
          body: JSON.stringify({
            from: options.from,
            to: [email.to],
            subject: email.subject,
            html: email.html,
            text: email.text,
            headers: email.headers,
          }),
        });
      } catch (error) {
        // Erro de rede: tenta de novo na próxima execução
        const reason = error instanceof Error ? error.message : "network error";
        return { ok: false, error: stripEmails(`network: ${reason}`), retryable: true };
      }

      if (response.ok) {
        const body = (await response.json().catch(() => null)) as { id?: unknown } | null;
        return { ok: true, id: typeof body?.id === "string" ? body.id : "" };
      }

      const message = await response
        .json()
        .then((body: { message?: unknown } | null) =>
          typeof body?.message === "string" ? body.message : "",
        )
        .catch(() => "");
      const retryable = response.status === 429 || response.status >= 500;
      return {
        ok: false,
        error: stripEmails(`resend ${response.status}${message ? `: ${message}` : ""}`),
        retryable,
      };
    },
  };
}

/** Remetente falso dos testes: guarda as mensagens e falha sob demanda. */
export type FakeEmailSender = EmailSender & {
  sent: OutgoingEmail[];
  /** Decide, por mensagem, se falha (devolve o resultado de erro) ou entrega (undefined) */
  failWhen?: (email: OutgoingEmail) => Extract<SendResult, { ok: false }> | undefined;
};

export function createFakeSender(
  failWhen?: FakeEmailSender["failWhen"],
): FakeEmailSender {
  const sender: FakeEmailSender = {
    sent: [],
    failWhen,
    async send(email) {
      const failure = sender.failWhen?.(email);
      if (failure) return failure;
      sender.sent.push(email);
      return { ok: true, id: `fake-${sender.sent.length}` };
    },
  };
  return sender;
}
