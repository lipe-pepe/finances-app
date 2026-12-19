import "server-only";

// Variáveis de ambiente só do servidor para os emails de fechamento (feature 026, research R12).
// Nunca expor em NEXT_PUBLIC_* nem registrar em log.

export type ClosingEmailsEnv = {
  /** Endereço público do app, sem barra no fim (links e logo dos emails) */
  appUrl: string;
  resendApiKey: string;
  /** Remetente, ex.: "Duplan <fechamento@dominio>" */
  emailFrom: string;
  /** Segredo esperado no cabeçalho Authorization da rota do cron */
  cronSecret: string;
};

/** Lê as quatro variáveis; devolve `null` se faltar alguma (a rota responde 500 "misconfigured"). */
export function getClosingEmailsEnv(): ClosingEmailsEnv | null {
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim();
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!appUrl || !resendApiKey || !emailFrom || !cronSecret) return null;
  return { appUrl, resendApiKey, emailFrom, cronSecret };
}
