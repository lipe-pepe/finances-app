import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FirstDayEmail } from "@/features/closing-emails/components/first-day-email";
import { closingEmailLinks, type ClosingEmailView } from "@/lib/closing-emails";
import { computeClosingResult } from "@/lib/month-closing";
import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";
import { getTestTranslator } from "../../setup/i18n";

// Spec 026 (US1, FR-002 a FR-005, FR-017): o email do primeiro dia, nos dois idiomas.

const TOKEN = "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d";

function render(options: {
  locale?: Locale;
  currency?: Currency;
  view?: ClosingEmailView;
  firstName?: string | null;
  planned: number;
  spent: number;
  subject?: string;
}) {
  const locale = options.locale ?? "pt-BR";
  const view = options.view ?? "individual";
  const links = closingEmailLinks({
    appUrl: "https://duplan.app",
    locale,
    view,
    month: "2026-11-01",
    token: TOKEN,
  });
  return renderToStaticMarkup(
    <FirstDayEmail
      i18n={getTestTranslator({ locale, currency: options.currency })}
      appUrl="https://duplan.app"
      links={links}
      firstName={options.firstName === undefined ? "Ana" : options.firstName}
      view={view}
      subject={options.subject ?? "Novembro fechou! Seu Fechamento está pronto"}
      preview={computeClosingResult({ plannedCents: options.planned, spentCents: options.spent })}
    />,
  );
}

describe("FirstDayEmail", () => {
  it("título, saudação, prévia positiva e linha de apoio (individual)", () => {
    const html = render({ planned: 300_000, spent: 250_000 });
    expect(html).toContain("<title>Novembro fechou! Seu Fechamento está pronto</title>");
    expect(html).toContain("<h1");
    expect(html).toContain("Oi, Ana!");
    expect(html).toContain("Você economizou R$ 500,00");
    expect(html).toContain("✓");
    expect(html).toContain("Planejado R$ 3.000,00 · Gasto R$ 2.500,00");
  });

  it("casal: prévia no plural", () => {
    expect(render({ view: "couple", planned: 300_000, spent: 250_000 })).toContain(
      "Vocês economizaram R$ 500,00",
    );
    expect(render({ view: "couple", planned: 100_000, spent: 100_000 })).toContain(
      "Vocês gastaram exatamente o planejado",
    );
  });

  it("passou do planejado: 'Atenção:' antes e estilo de alerta (a cor não é a única pista)", () => {
    const html = render({ planned: 100_000, spent: 112_345 });
    expect(html).toContain("Atenção:");
    expect(html).toContain("R$ 123,45 além do planejado");
    expect(html).toContain("#b42318");
    expect(html).not.toContain("✓");
  });

  it("exatamente o planejado: sem R$ 0,00", () => {
    const html = render({ planned: 100_000, spent: 100_000 });
    expect(html).toContain("Você gastou exatamente o planejado");
    expect(html).not.toContain("R$ 0,00");
  });

  it("sem primeiro nome: 'Oi!'", () => {
    const html = render({ firstName: null, planned: 100_000, spent: 50_000 });
    expect(html).toContain("Oi!");
    expect(html).not.toContain("Oi, ");
  });

  it("o botão leva ao Fechamento do mês na aba certa, e o rodapé tem o descadastro", () => {
    const html = render({ view: "couple", planned: 100_000, spent: 50_000 });
    expect(html).toContain('href="https://duplan.app/pt-BR/?view=couple&amp;month=2026-11"');
    expect(html).toContain("Ver fechamento");
    expect(html).toContain(`href="https://duplan.app/pt-BR/unsubscribe/${TOKEN}"`);
    expect(html).toContain("Descadastrar");
  });

  it("a logo clara tem alt com o nome do app", () => {
    const html = render({ planned: 100_000, spent: 50_000 });
    expect(html).toContain('src="https://duplan.app/email/logo-bright.png"');
    expect(html).toContain('alt="Duplan"');
  });

  it("não traz nome de gasto, categoria ou parceiro (FR-017)", () => {
    const html = render({ view: "couple", planned: 100_000, spent: 50_000 });
    expect(html).not.toMatch(/Moradia|Mercado|categoria|category/i);
  });

  it("em en-US, valores em USD quando a moeda do perfil é USD", () => {
    const html = render({
      locale: "en-US",
      currency: "USD",
      planned: 300_000,
      spent: 250_000,
      subject: "November is closed! Your Closing is ready",
    });
    expect(html).toContain("Hi, Ana!");
    expect(html).toContain("You saved $500.00");
    expect(html).toContain("Planned $3,000.00 · Spent $2,500.00");
    expect(html).toContain("View closing");
    expect(html).toContain('href="https://duplan.app/en-US/?view=individual&amp;month=2026-11"');
    expect(html).toContain("Unsubscribe");
  });
});
