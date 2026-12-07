import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import {
  ALREADY_CONFIRMED_MESSAGE,
  CONNECTION_ERROR_MESSAGE,
  HAS_COUPLE_MESSAGE,
  INCOME_REQUIRED_MESSAGE,
  LIST_ITEM_ALREADY_PLANNED_MESSAGE,
  LIST_ITEM_NOT_FOUND_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  MONTH_CHANGED_MESSAGE,
  runAction,
} from "@/lib/handle-action-result";

function createRouter() {
  return { push: vi.fn() };
}

describe("runAction", () => {
  it("chama onSuccess com os dados em caso de sucesso", async () => {
    const router = createRouter();
    const onSuccess = vi.fn();
    const result = await runAction(async () => ({ ok: true as const, data: { id: "1" } }), {
      router,
      onSuccess,
    });
    expect(result).toEqual({ ok: true, messageKey: null });
    expect(onSuccess).toHaveBeenCalledWith({ id: "1" });
  });

  it("mostra aviso de conexão quando a action lança exceção", async () => {
    const result = await runAction(
      async () => {
        throw new TypeError("Failed to fetch");
      },
      { router: createRouter() },
    );
    expect(result).toEqual({ ok: false, messageKey: CONNECTION_ERROR_MESSAGE });
  });

  it("redirect() da action (erro de navegação do Next) não vira mensagem (feature 018)", async () => {
    // Cria o erro de redirecionamento real, como o Next faz ao rejeitar a promise da action
    let redirectError: unknown;
    try {
      redirect("/pt-BR");
    } catch (error) {
      redirectError = error;
    }
    const result = await runAction(
      async () => {
        throw redirectError;
      },
      { router: createRouter() },
    );
    expect(result).toEqual({ ok: true, messageKey: null, navigating: true });
  });

  it("uma rejeição comum continua virando o aviso de conexão, sem navigating", async () => {
    const result = await runAction(
      async () => {
        throw new Error("rede");
      },
      { router: createRouter() },
    );
    expect(result).toEqual({ ok: false, messageKey: CONNECTION_ERROR_MESSAGE });
  });

  it("redireciona para /login quando a sessão expirou", async () => {
    const router = createRouter();
    const result = await runAction(
      async () => ({ ok: false as const, error: { code: "UNAUTHENTICATED" as const } }),
      { router },
    );
    expect(router.push).toHaveBeenCalledWith("/login");
    expect(result).toEqual({ ok: false, messageKey: null });
  });

  it("repassa os erros de validação por campo", async () => {
    const onValidationError = vi.fn();
    const fieldErrors = { name: ["Informe o nome."] };
    const result = await runAction(
      async () => ({ ok: false as const, error: { code: "VALIDATION" as const, fieldErrors } }),
      { router: createRouter(), onValidationError },
    );
    expect(onValidationError).toHaveBeenCalledWith(fieldErrors);
    expect(result).toEqual({ ok: false, messageKey: null });
  });

  it("usa mensagem genérica para NOT_FOUND e UNKNOWN", async () => {
    for (const code of ["NOT_FOUND", "UNKNOWN"] as const) {
      const result = await runAction(async () => ({ ok: false as const, error: { code } }), {
        router: createRouter(),
      });
      expect(result).toEqual({ ok: false, messageKey: GENERIC_ERROR_MESSAGE });
    }
  });

  it("usa a mensagem genérica de login para INVALID_CREDENTIALS", async () => {
    const result = await runAction(
      async () => ({ ok: false as const, error: { code: "INVALID_CREDENTIALS" as const } }),
      { router: createRouter() },
    );
    expect(result).toEqual({ ok: false, messageKey: INVALID_CREDENTIALS_MESSAGE });
  });

  it("trata retorno vazio (action que redirecionou) como sucesso", async () => {
    const result = await runAction(async () => undefined as never, { router: createRouter() });
    expect(result).toEqual({ ok: true, messageKey: null });
  });
});

describe("mensagens como chaves (feature 008, research R7)", () => {
  it("as mensagens gerais são chaves errors.* do dicionário", () => {
    expect(CONNECTION_ERROR_MESSAGE).toBe("errors.connection");
    expect(GENERIC_ERROR_MESSAGE).toBe("errors.generic");
    expect(INVALID_CREDENTIALS_MESSAGE).toBe("errors.invalidCredentials");
  });

  it("usa a mensagem do mês que mudou para MONTH_CHANGED", async () => {
    const result = await runAction(
      async () => ({ ok: false as const, error: { code: "MONTH_CHANGED" as const } }),
      { router: createRouter() },
    );
    expect(result).toEqual({ ok: false, messageKey: MONTH_CHANGED_MESSAGE });
  });

  it("traduz os códigos do planejamento individual em mensagens próprias e avisa onErrorCode", async () => {
    const cases = [
      ["ALREADY_CONFIRMED", ALREADY_CONFIRMED_MESSAGE],
      ["HAS_COUPLE", HAS_COUPLE_MESSAGE],
      ["INCOME_REQUIRED", INCOME_REQUIRED_MESSAGE],
    ] as const;
    for (const [code, messageKey] of cases) {
      const onErrorCode = vi.fn();
      const result = await runAction(async () => ({ ok: false as const, error: { code } }), {
        router: createRouter(),
        onErrorCode,
      });
      expect(result).toEqual({ ok: false, messageKey });
      expect(onErrorCode).toHaveBeenCalledWith(code);
    }
  });

  it("traduz os códigos da lista de desejos em mensagens próprias (feature 021)", async () => {
    const cases = [
      ["LIST_ITEM_ALREADY_PLANNED", LIST_ITEM_ALREADY_PLANNED_MESSAGE],
      ["LIST_ITEM_NOT_FOUND", LIST_ITEM_NOT_FOUND_MESSAGE],
    ] as const;
    for (const [code, messageKey] of cases) {
      const onErrorCode = vi.fn();
      const result = await runAction(async () => ({ ok: false as const, error: { code } }), {
        router: createRouter(),
        onErrorCode,
      });
      expect(result).toEqual({ ok: false, messageKey });
      expect(messageKey).toBe(`errors.${code}`);
      expect(onErrorCode).toHaveBeenCalledWith(code);
    }
  });
});
