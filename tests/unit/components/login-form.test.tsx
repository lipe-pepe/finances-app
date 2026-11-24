import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const signIn = vi.fn();
vi.mock("@/features/auth/actions", () => ({ signIn: (...args: unknown[]) => signIn(...args) }));
// Mantém o redirect() e o unstable_rethrow reais para criar e reconhecer o erro de navegação
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { LoginForm } from "@/features/auth/components/login-form";
import { renderWithI18n } from "../../setup/i18n";

describe("LoginForm", () => {
  beforeEach(() => {
    signIn.mockReset();
  });

  it("mostra erros por campo sem chamar a action", async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Informe um email válido.")).toBeInTheDocument();
    expect(screen.getByText("Informe a senha.")).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("envia as credenciais e mostra a mensagem genérica quando inválidas", async () => {
    signIn.mockResolvedValue({ ok: false, error: { code: "INVALID_CREDENTIALS" } });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "errada");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    const error = await screen.findByText("Email ou senha inválidos.");
    expect(error).toHaveAttribute("role", "alert");
    expect(error).toHaveClass("bg-danger-soft", "text-destructive");
    expect(signIn).toHaveBeenCalledWith({ email: "ana@exemplo.com", password: "errada" });
  });

  it("desabilita o botão durante o envio", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    signIn.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "123");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByRole("button", { name: "Entrando…" })).toBeDisabled();
    resolve({ ok: false, error: { code: "INVALID_CREDENTIALS" } });
    await waitFor(() => expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled());
  });

  it("com destino de convite, envia o next junto com as credenciais (feature 011)", async () => {
    signIn.mockResolvedValue({ ok: false, error: { code: "INVALID_CREDENTIALS" } });
    const next = `/invite/${"a".repeat(43)}`;
    render(<LoginForm next={next} />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "segredo");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith({ email: "ana@exemplo.com", password: "segredo", next }),
    );
  });

  it("login certo: o redirect() rejeita a action, sem mensagem de erro e com o botão em Entrando… (feature 018)", async () => {
    let redirectError: unknown;
    try {
      redirect("/pt-BR");
    } catch (error) {
      redirectError = error;
    }
    signIn.mockRejectedValue(redirectError);
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "certa123");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(signIn).toHaveBeenCalled());
    // Dá tempo de a promise terminar: o botão segue desabilitado e nada de erro aparece
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrando…" })).toBeDisabled();
  });

  it("falha de conexão mostra a mensagem de conexão e libera o botão", async () => {
    signIn.mockRejectedValue(new Error("rede"));
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "123");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/conex/i);
    expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
  });

  it("o login continua funcionando com a senha visível (feature 018)", async () => {
    signIn.mockResolvedValue({ ok: false, error: { code: "INVALID_CREDENTIALS" } });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "segredo");
    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(signIn).toHaveBeenCalledWith({ email: "ana@exemplo.com", password: "segredo" }));
  });

  it("usa botão de largura total com alvo de toque de 44 px", () => {
    render(<LoginForm />);
    expect(screen.getByRole("button", { name: "Entrar" })).toHaveClass("w-full", "h-11");
  });
});

describe("LoginForm em inglês (feature 008)", () => {
  it("mostra rótulos, botão e erros em inglês", async () => {
    renderWithI18n(<LoginForm />, { locale: "en-US" });
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid email.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
  });
});
