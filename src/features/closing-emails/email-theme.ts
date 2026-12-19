// Tokens do tema claro para os emails de fechamento (feature 026, Complexity Tracking do plano).
//
// Os leitores de email (Gmail, Outlook, Apple Mail) não leem variáveis CSS nem o globals.css. Por
// isso este é o ÚNICO lugar do projeto com cores e fontes escritas à mão, e só para emails. Os
// valores são os do tema claro de src/app/globals.css; tests/unit/design/email-theme.test.ts confere
// a igualdade e o contraste AA, e a varredura de estilos escritos à mão ignora só este arquivo.

export const emailTheme = {
  color: {
    /** --background */
    background: "#fafaf8",
    /** --card */
    surface: "#ffffff",
    /** --foreground */
    text: "#1c1b19",
    /** --muted-foreground */
    textMuted: "#5f5c55",
    /** --border */
    border: "#e4e2dc",
    /** --brand: fundo do botão */
    brand: "#db2777",
    /** --primary-foreground: texto do botão */
    brandText: "#ffffff",
    /** --brand-soft */
    brandSoft: "#fde8f1",
    /** --income-ink: prévia positiva ("economizou") */
    positive: "#166534",
    /** --income-soft */
    positiveSoft: "#dcfce7",
    /** --destructive: prévia de alerta ("além do planejado") */
    alert: "#b42318",
    /** --danger-soft */
    alertSoft: "#fdecea",
  },
  // DM Sans é a fonte do app; nos emails cai para as fontes do sistema, que sempre existem
  fontFamily: "'DM Sans', -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  fontSize: {
    small: "13px",
    body: "16px",
    lead: "18px",
    title: "24px",
    preview: "32px",
  },
  lineHeight: { body: "24px", title: "32px", preview: "40px" },
  space: { xs: "8px", sm: "12px", md: "16px", lg: "24px", xl: "32px" },
  radius: { card: "12px", button: "10px" },
  /** Largura máxima do conteúdo; abaixo disso o email é fluido (SC-006) */
  maxWidth: 600,
} as const;

export type EmailTheme = typeof emailTheme;
