import { unsubscribeByToken } from "@/features/closing-emails/preferences";

// Descadastro de um clique dos leitores de email, RFC 8058 (feature 026, contracts/endpoints.md §2).
// O botão de descadastro do Gmail e do Outlook faz um POST aqui com `List-Unsubscribe=One-Click`.
// Sem sessão e sem corpo: o token é o único identificador. Fora do segmento [lang] e do proxy (R11).

export async function POST(
  _request: Request,
  context: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await context.params;
  const result = await unsubscribeByToken(token);
  // 404 para token inexistente ou fora do formato: nada muda e nada é revelado
  return new Response(null, { status: result.ok ? 200 : 404 });
}
