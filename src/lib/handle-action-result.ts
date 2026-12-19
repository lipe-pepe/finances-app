import { unstable_rethrow } from "next/navigation";
import type { ActionError, ActionResult } from "@/lib/action-result";
import { LOGIN_PATH } from "@/lib/auth-redirect";

// Tratamento padronizado do retorno das Server Actions no cliente (formulários e slider)

// Chaves das mensagens gerais (errors.*), traduzidas na tela com useI18n().t (feature 008, R7)
export const CONNECTION_ERROR_MESSAGE = "errors.connection";
export const GENERIC_ERROR_MESSAGE = "errors.generic";
export const INVALID_CREDENTIALS_MESSAGE = "errors.invalidCredentials";
export const MONTH_CHANGED_MESSAGE = "couplePlanning.errors.monthChanged";
export const ALREADY_CONFIRMED_MESSAGE = "errors.ALREADY_CONFIRMED";
export const HAS_COUPLE_MESSAGE = "errors.HAS_COUPLE";
export const INCOME_REQUIRED_MESSAGE = "errors.INCOME_REQUIRED";
// Lista de desejos (feature 021)
export const LIST_ITEM_ALREADY_PLANNED_MESSAGE = "errors.LIST_ITEM_ALREADY_PLANNED";
export const LIST_ITEM_NOT_FOUND_MESSAGE = "errors.LIST_ITEM_NOT_FOUND";
// Mês fechado é somente leitura (feature 025)
export const CLOSED_MONTH_MESSAGE = "errors.closedMonth";

type RouterLike = { push(href: string): void };

export type RunActionOptions<T> = {
  router: RouterLike;
  onSuccess?: (data: T) => void;
  onValidationError?: (fieldErrors: Record<string, string[]>) => void;
  /**
   * Chamado com o código de qualquer erro de ação (feature 015). Serve para a tela reagir a um
   * código específico, como levar ao fluxo certo em HAS_COUPLE e ALREADY_CONFIRMED.
   */
  onErrorCode?: (code: ActionError["code"]) => void;
};

/**
 * Resultado para a UI: `messageKey` é a chave do texto a exibir (errors.*), ou null quando não há
 * o que exibir.
 */
export type RunActionOutcome = {
  ok: boolean;
  messageKey: string | null;
  /** `true` quando a action redirecionou e o Next já está navegando; nunca tem mensagem */
  navigating?: boolean;
};

/**
 * Reconhece o erro interno que o Next usa para redirect() e notFound(). No cliente, uma Server
 * Action que redireciona rejeita a promise com esse erro depois de iniciar a navegação.
 * `unstable_rethrow` relança só esses erros, então o relançamento indica navegação.
 */
function isNavigationError(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch (rethrown) {
    // Só conta se for o próprio erro relançado (qualquer outra falha não é navegação)
    return rethrown === error;
  }
}

/**
 * Executa uma Server Action e traduz o resultado:
 * - redirect() da action (erro de navegação do Next) → `navigating`, sem mensagem
 * - outra exceção (ex.: falha de rede) → aviso de conexão
 * - UNAUTHENTICATED (sessão expirada) → redireciona para /login
 * - VALIDATION → repassa os erros por campo
 * - MONTH_CHANGED → aviso de que o mês mudou (planejamento do casal)
 * - ALREADY_CONFIRMED / HAS_COUPLE / INCOME_REQUIRED → mensagem própria (planejamento individual)
 * - LIST_ITEM_ALREADY_PLANNED / LIST_ITEM_NOT_FOUND → mensagem própria (lista de desejos)
 * - CLOSED_MONTH → mês fechado não pode ser alterado (feature 025)
 * - NOT_FOUND / UNKNOWN → mensagem genérica
 */
export async function runAction<T>(
  action: () => Promise<ActionResult<T>>,
  options: RunActionOptions<T>,
): Promise<RunActionOutcome> {
  let result: ActionResult<T> | undefined;
  try {
    result = await action();
  } catch (error) {
    // Uma action que chamou redirect() rejeita com o erro de navegação: o Next já está navegando
    if (isNavigationError(error)) {
      return { ok: true, messageKey: null, navigating: true };
    }
    return { ok: false, messageKey: CONNECTION_ERROR_MESSAGE };
  }

  // Sem valor de retorno não há o que mostrar (a action não devolveu resultado)
  if (!result) {
    return { ok: true, messageKey: null };
  }

  if (result.ok) {
    options.onSuccess?.(result.data);
    return { ok: true, messageKey: null };
  }

  options.onErrorCode?.(result.error.code);
  switch (result.error.code) {
    case "UNAUTHENTICATED":
      options.router.push(LOGIN_PATH);
      return { ok: false, messageKey: null };
    case "VALIDATION":
      options.onValidationError?.(result.error.fieldErrors);
      return { ok: false, messageKey: null };
    case "INVALID_CREDENTIALS":
      return { ok: false, messageKey: INVALID_CREDENTIALS_MESSAGE };
    case "MONTH_CHANGED":
      return { ok: false, messageKey: MONTH_CHANGED_MESSAGE };
    case "ALREADY_CONFIRMED":
      return { ok: false, messageKey: ALREADY_CONFIRMED_MESSAGE };
    case "HAS_COUPLE":
      return { ok: false, messageKey: HAS_COUPLE_MESSAGE };
    case "INCOME_REQUIRED":
      return { ok: false, messageKey: INCOME_REQUIRED_MESSAGE };
    case "LIST_ITEM_ALREADY_PLANNED":
      return { ok: false, messageKey: LIST_ITEM_ALREADY_PLANNED_MESSAGE };
    case "LIST_ITEM_NOT_FOUND":
      return { ok: false, messageKey: LIST_ITEM_NOT_FOUND_MESSAGE };
    case "CLOSED_MONTH":
      return { ok: false, messageKey: CLOSED_MONTH_MESSAGE };
    default:
      return { ok: false, messageKey: GENERIC_ERROR_MESSAGE };
  }
}

/** Aplica erros de validação do servidor nos campos do React Hook Form. */
export function applyFieldErrors<TField extends string>(
  fieldErrors: Record<string, string[]>,
  setError: (field: TField, error: { type: string; message: string }) => void,
): void {
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (messages[0]) {
      setError(field as TField, { type: "server", message: messages[0] });
    }
  }
}
