import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { renderWithI18n } from "../../setup/i18n";

function Probe() {
  const { t, formatMoney, currencySymbol, formatMonth } = useI18n();
  const localized = useLocalizedPath();
  return (
    <p>
      {t("planning.title")}|{formatMoney(150000)}|{currencySymbol()}|{formatMonth("2026-11-13")}|
      {localized("/profile")}|{t("chave.inexistente")}
    </p>
  );
}

describe("I18nProvider", () => {
  it("entrega textos e formatação em pt-BR com BRL por padrão", () => {
    renderWithI18n(<Probe />);
    expect(screen.getByText(/./).textContent).toBe(
      "Planejamento|R$ 1.500,00|R$|Novembro de 2026|/pt-BR/profile|chave.inexistente",
    );
  });

  it("muda textos e formatação com o idioma e a moeda", () => {
    renderWithI18n(<Probe />, { locale: "en-US", currency: "EUR" });
    expect(screen.getByText(/./).textContent).toBe(
      "Planning|€1,500.00|€|November 2026|/en-US/profile|chave.inexistente",
    );
  });
});
