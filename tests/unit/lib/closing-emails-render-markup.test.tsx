import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Fragment } from "react";
import { FirstDayEmail } from "@/features/closing-emails/components/first-day-email";
import { LastDayEmail, lastDayBody } from "@/features/closing-emails/components/last-day-email";
import { escapeHtml, renderNode } from "@/features/closing-emails/render-markup";
import { closingEmailLinks } from "@/lib/closing-emails";
import { computeClosingResult } from "@/lib/month-closing";
import { getTestTranslator } from "../../setup/i18n";

// O Next não deixa usar react-dom/server nos emails; o renderizador próprio precisa dar o mesmo HTML
// (feature 026, research R6). Aqui o `renderToStaticMarkup` só serve de referência.

// Diferenças esperadas: os nomes de atributo em HTML não diferenciam maiúsculas (o renderizador
// escreve em minúsculas) e o react-dom/server acrescenta `<link rel="preload">` para a imagem, que
// não serve num email
const normalize = (html: string) =>
  html
    .replace(/<link rel="preload"[^>]*\/>/g, "")
    .replace(/charSet=/g, "charset=")
    .replace(/cellPadding=/g, "cellpadding=")
    .replace(/cellSpacing=/g, "cellspacing=");

describe("renderNode", () => {
  it("escapa texto e atributos", () => {
    expect(renderNode(<p title={'a"b'}>{"<b>&'"}</p>)).toBe(
      '<p title="a&quot;b">&lt;b&gt;&amp;&#x27;</p>',
    );
    expect(escapeHtml("<&>")).toBe("&lt;&amp;&gt;");
  });

  it("elementos vazios fecham com />, e nulos e booleanos somem", () => {
    expect(renderNode(<div>{null}{false}{undefined}<br /><input name="a" /></div>)).toBe(
      '<div><br/><input name="a"/></div>',
    );
  });

  it("estilo em camelCase vira CSS; número ganha px, menos em line-height", () => {
    expect(renderNode(<p style={{ fontSize: 16, lineHeight: 1.5, margin: 0, backgroundColor: "#fff" }} />)).toBe(
      '<p style="font-size:16px;line-height:1.5;margin:0;background-color:#fff"></p>',
    );
  });

  it("componentes de função, fragmentos e listas", () => {
    const Item = ({ name }: { name: string }) => <li>{name}</li>;
    expect(
      renderNode(
        <ul>
          <Fragment>
            <Item name="a" />
            {["b", "c"].map((name) => (
              <Item key={name} name={name} />
            ))}
          </Fragment>
        </ul>,
      ),
    ).toBe("<ul><li>a</li><li>b</li><li>c</li></ul>");
  });

  it("os nomes de atributo do React viram os do HTML", () => {
    expect(renderNode(<meta charSet="utf-8" />)).toBe('<meta charset="utf-8"/>');
    expect(renderNode(<td colSpan={2} />)).toBe('<td colspan="2"></td>');
  });

  it("o email do primeiro dia sai igual ao do react-dom/server", () => {
    const i18n = getTestTranslator();
    const links = closingEmailLinks({
      appUrl: "https://duplan.app",
      locale: "pt-BR",
      view: "couple",
      month: "2026-11-01",
      token: "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d",
    });
    for (const spent of [50_000, 100_000, 150_000]) {
      const element = (
        <FirstDayEmail
          i18n={i18n}
          appUrl="https://duplan.app"
          links={links}
          firstName="Ana & <Bruno>"
          view="couple"
          subject="Novembro fechou! Seu Fechamento está pronto"
          preview={computeClosingResult({ plannedCents: 100_000, spentCents: spent })}
        />
      );
      expect(renderNode(element)).toBe(normalize(renderToStaticMarkup(element)));
    }
  });

  it("o email do último dia sai igual ao do react-dom/server", () => {
    const i18n = getTestTranslator();
    const links = closingEmailLinks({
      appUrl: "https://duplan.app",
      locale: "pt-BR",
      view: "individual",
      month: "2026-12-01",
      token: "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d",
    });
    const element = (
      <LastDayEmail
        i18n={i18n}
        appUrl="https://duplan.app"
        links={links}
        firstName={null}
        view="individual"
        subject="Último dia de dezembro! Hora de fechar o mês"
        body={lastDayBody(i18n, "individual", "dezembro")}
      />
    );
    expect(renderNode(element)).toBe(normalize(renderToStaticMarkup(element)));
  });
});
