import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ClosingEmailLayout,
  EMAIL_LOGO_HEIGHT,
  EMAIL_LOGO_WIDTH,
} from "@/features/closing-emails/components/closing-email-layout";
import { closingEmailLinks } from "@/lib/closing-emails";
import { getTestTranslator } from "../../setup/i18n";

// Spec 026 (US4, FR-016, FR-024, SC-007): a logo clara do email e a estrutura do layout.

const LOGO_FILE = resolve(__dirname, "../../../public/email/logo-bright.png");

function render() {
  const i18n = getTestTranslator();
  return renderToStaticMarkup(
    <ClosingEmailLayout
      locale="pt-BR"
      title="Assunto"
      appUrl="https://duplan.app"
      links={closingEmailLinks({
        appUrl: "https://duplan.app",
        locale: "pt-BR",
        view: "individual",
        month: "2026-11-01",
        token: "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d",
      })}
      t={i18n.t}
    >
      <p>conteúdo</p>
    </ClosingEmailLayout>,
  );
}

describe("ClosingEmailLayout", () => {
  it("a logo aponta para a cópia clara em URL absoluta, com tamanho e alt", () => {
    const html = render();
    expect(html).toContain('src="https://duplan.app/email/logo-bright.png"');
    expect(html).toContain(`width="${EMAIL_LOGO_WIDTH}"`);
    expect(html).toContain(`height="${EMAIL_LOGO_HEIGHT}"`);
    expect(html).toContain('alt="Duplan"');
  });

  it("o arquivo da logo existe, é PNG de 288 × 96 px e leve", () => {
    expect(existsSync(LOGO_FILE)).toBe(true);
    const bytes = readFileSync(LOGO_FILE);
    // Assinatura PNG e o IHDR com a largura e a altura
    expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(EMAIL_LOGO_WIDTH * 2);
    expect(bytes.readUInt32BE(20)).toBe(EMAIL_LOGO_HEIGHT * 2);
    expect(bytes.length).toBeLessThan(30 * 1024);
  });

  it("sempre o tema claro: color-scheme e fundos explícitos", () => {
    const html = render();
    expect(html).toContain('<meta name="color-scheme" content="light"/>');
    expect(html).toContain('<meta name="supported-color-schemes" content="light"/>');
    expect(html).toContain("background-color:#fafaf8");
    expect(html).toContain("background-color:#ffffff");
  });

  it("largura máxima de 600 px e fluida", () => {
    expect(render()).toContain("max-width:600px");
  });

  it("não usa variáveis CSS nem classes (os leitores de email não as leem)", () => {
    const html = render();
    expect(html).not.toContain("var(--");
    expect(html).not.toContain("class=");
  });
});
