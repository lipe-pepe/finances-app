import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LastDayEmail, lastDayBody } from "@/features/closing-emails/components/last-day-email";
import { closingEmailLinks, type ClosingEmailView } from "@/lib/closing-emails";
import type { Locale } from "@/i18n/locales";
import { getTestTranslator } from "../../setup/i18n";

// Spec 026 (US2, FR-001, FR-002, FR-017): o email do último dia, nos dois idiomas.

const TOKEN = "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d";

function render(locale: Locale, view: ClosingEmailView, firstName: string | null = "Ana") {
  const i18n = getTestTranslator({ locale });
  const monthName = locale === "pt-BR" ? "dezembro" : "December";
  const subject = i18n.t("closingEmails.lastDay.subject", { month: monthName });
  return renderToStaticMarkup(
    <LastDayEmail
      i18n={i18n}
      appUrl="https://duplan.app"
      links={closingEmailLinks({
        appUrl: "https://duplan.app",
        locale,
        view,
        month: "2026-12-01",
        token: TOKEN,
      })}
      firstName={firstName}
      view={view}
      subject={subject}
      body={lastDayBody(i18n, view, monthName)}
    />,
  );
}

describe("LastDayEmail", () => {
  it("assunto, título, saudação e lembrete individual", () => {
    const html = render("pt-BR", "individual");
    expect(html).toContain("<title>Último dia de dezembro! Hora de fechar o mês</title>");
    expect(html).toContain("<h1");
    expect(html).toContain("Oi, Ana!");
    expect(html).toContain(
      "Antes de dezembro acabar, confira se todos os seus ganhos do mês estão registrados. Assim o seu Fechamento sai completo.",
    );
  });

  it("casal: 'os ganhos de vocês' e 'o Fechamento de vocês'", () => {
    const html = render("pt-BR", "couple");
    expect(html).toContain("os ganhos de vocês");
    expect(html).toContain("o Fechamento de vocês");
  });

  it("botão 'Registrar ganhos' leva ao Planejamento na aba Receita, na aba do email", () => {
    expect(render("pt-BR", "couple")).toContain(
      'href="https://duplan.app/pt-BR/planning?view=couple&amp;tab=income"',
    );
    const individual = render("pt-BR", "individual");
    expect(individual).toContain("Registrar ganhos");
    expect(individual).toContain(
      'href="https://duplan.app/pt-BR/planning?view=individual&amp;tab=income"',
    );
  });

  it("logo e rodapé com descadastro e configurações", () => {
    const html = render("pt-BR", "individual");
    expect(html).toContain('src="https://duplan.app/email/logo-bright.png"');
    expect(html).toContain("Você recebe este email porque usa o Duplan para planejar o seu mês.");
    expect(html).toContain(`https://duplan.app/pt-BR/unsubscribe/${TOKEN}`);
    expect(html).toContain("https://duplan.app/pt-BR/settings/profile");
  });

  it("nenhum valor em dinheiro", () => {
    expect(render("pt-BR", "individual")).not.toMatch(/R\$|\$\s?\d/);
  });

  it("em inglês, com as mesmas partes", () => {
    const html = render("en-US", "individual", null);
    expect(html).toContain("Last day of December! Time to close the month");
    expect(html).toContain("Hi!");
    expect(html).toContain("Log income");
    expect(html).toContain("Unsubscribe");
    expect(html).toContain('href="https://duplan.app/en-US/planning?view=individual&amp;tab=income"');
  });
});
