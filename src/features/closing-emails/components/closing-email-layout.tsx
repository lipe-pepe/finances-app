// Layout dos emails de fechamento (feature 026): Server Component sem estado, só HTML de email.
// Layout em tabela e estilos inline, porque os leitores de email não leem classes nem variáveis CSS;
// os valores vêm do email-theme.ts. O `<!doctype html>` é acrescentado por render.ts.

import type { ReactNode } from "react";
import { emailTheme } from "@/features/closing-emails/email-theme";
import type { Locale } from "@/i18n/locales";
import type { Translator } from "@/i18n/translator";
import { APP_NAME } from "@/lib/app-name";
import type { ClosingEmailLinks } from "@/lib/closing-emails";

const { color, space, radius, fontSize, lineHeight } = emailTheme;

/** Caminho da logo clara reduzida, servida por `public/` (research R7). */
export const EMAIL_LOGO_PATH = "/email/logo-bright.png";
export const EMAIL_LOGO_WIDTH = 144;
export const EMAIL_LOGO_HEIGHT = 48;

type ClosingEmailLayoutProps = {
  locale: Locale;
  /** Mesmo texto do assunto, no <title> */
  title: string;
  appUrl: string;
  links: Pick<ClosingEmailLinks, "unsubscribePage" | "settings">;
  t: Translator["t"];
  children: ReactNode;
};

export function ClosingEmailLayout({
  locale,
  title,
  appUrl,
  links,
  t,
  children,
}: ClosingEmailLayoutProps) {
  return (
    <html lang={locale}>
      {/* HTML de email, fora do app: <head> e <img> comuns são o certo aqui */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Sempre o tema claro (FR-012): o leitor não deve inverter as cores */}
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>{title}</title>
      </head>
      <body
        style={{
          margin: 0,
          padding: 0,
          backgroundColor: color.background,
          color: color.text,
          fontFamily: emailTheme.fontFamily,
          fontSize: fontSize.body,
          lineHeight: lineHeight.body,
        }}
      >
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          border={0}
          bgcolor={color.background}
          style={{ backgroundColor: color.background }}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: `${space.lg} ${space.md}` }}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  border={0}
                  style={{ maxWidth: `${emailTheme.maxWidth}px`, width: "100%" }}
                >
                  <tbody>
                    <tr>
                      <td align="left" style={{ paddingBottom: space.lg }}>
                        {/* Com as imagens bloqueadas, o alt mostra o nome do app (FR-016) */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${appUrl}${EMAIL_LOGO_PATH}`}
                          width={EMAIL_LOGO_WIDTH}
                          height={EMAIL_LOGO_HEIGHT}
                          alt={APP_NAME}
                          style={{
                            display: "block",
                            border: 0,
                            color: color.text,
                            fontSize: fontSize.lead,
                            fontWeight: 700,
                          }}
                        />
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          backgroundColor: color.surface,
                          border: `1px solid ${color.border}`,
                          borderRadius: radius.card,
                          padding: space.xl,
                        }}
                      >
                        {children}
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          paddingTop: space.lg,
                          color: color.textMuted,
                          fontSize: fontSize.small,
                          lineHeight: lineHeight.body,
                        }}
                      >
                        <p style={{ margin: `0 0 ${space.xs}` }}>
                          {t("closingEmails.common.footer", { appName: APP_NAME })}
                        </p>
                        <p style={{ margin: 0 }}>
                          <a
                            href={links.unsubscribePage}
                            style={{ color: color.textMuted, textDecoration: "underline" }}
                          >
                            {t("closingEmails.common.unsubscribe")}
                          </a>
                          {" · "}
                          <a
                            href={links.settings}
                            style={{ color: color.textMuted, textDecoration: "underline" }}
                          >
                            {t("closingEmails.common.settings")}
                          </a>
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

/** Botão do email: link com estilos inline e área de toque de pelo menos 44 px de altura. */
export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      style={{
        display: "inline-block",
        backgroundColor: color.brand,
        color: color.brandText,
        fontSize: fontSize.body,
        lineHeight: lineHeight.body,
        fontWeight: 600,
        textDecoration: "none",
        padding: `${space.sm} ${space.lg}`,
        borderRadius: radius.button,
      }}
    >
      {children}
    </a>
  );
}

/** Título do conteúdo do email. */
export function EmailHeading({ children }: { children: ReactNode }) {
  return (
    <h1
      style={{
        margin: `0 0 ${space.md}`,
        fontSize: fontSize.title,
        lineHeight: lineHeight.title,
        fontWeight: 700,
        color: color.text,
      }}
    >
      {children}
    </h1>
  );
}

/** Parágrafo do conteúdo do email. */
export function EmailParagraph({ children }: { children: ReactNode }) {
  return <p style={{ margin: `0 0 ${space.lg}`, color: color.text }}>{children}</p>;
}
