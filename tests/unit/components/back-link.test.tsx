import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { BackLink } from "@/components/back-link";
import { serverI18nState } from "../../setup/i18n";

// Botão Voltar das páginas fora da Home (feature 017, US4)

describe("BackLink", () => {
  it("é um link Voltar para o endereço recebido, com alvo de 44 px", async () => {
    render(await BackLink({ href: "/pt-BR?view=couple" }));
    const link = screen.getByRole("link", { name: "Voltar" });
    expect(link).toHaveAttribute("href", "/pt-BR?view=couple");
    expect(link).toHaveClass("min-h-11");
  });

  it("a seta é decorativa", async () => {
    render(await BackLink({ href: "/pt-BR" }));
    expect(screen.getByRole("link").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("em inglês, diz Back", async () => {
    serverI18nState.locale = "en-US";
    try {
      render(await BackLink({ href: "/en-US" }));
      expect(screen.getByRole("link", { name: "Back" })).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});
