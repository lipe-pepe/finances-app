import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Sans } from "next/font/google";
import { getI18n } from "@/i18n/dictionaries";
import { ToastProvider } from "@/components/toast";
import { I18nProvider } from "@/i18n/i18n-provider";
import { LOCALES } from "@/i18n/locales";
import { buildAppMetadata } from "@/lib/app-metadata";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "../globals.css";

// Fonte da identidade visual (feature 004), servida pela própria aplicação via next/font
const dmSans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Um layout raiz por idioma (feature 008, research R1): /pt-BR/... e /en-US/...
export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return buildAppMetadata(t, locale);
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, dict, currency } = await getI18n();
  return (
    // O idioma da página é anunciado ao navegador e aos leitores de tela (FR-012). O data-theme é
    // trocado pelo script do <head> antes da hidratação, por isso o suppressHydrationWarning.
    <html
      lang={locale}
      data-theme="light"
      suppressHydrationWarning
      className={`${dmSans.variable} h-full antialiased`}
    >
      <head>
        {/* Aplica o tema salvo (ou o do sistema) antes da primeira pintura, sem piscar (feature 022,
            FR-005; guia "Preventing Flash" do Next, seção "Themes") */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <I18nProvider locale={locale} dictionary={dict} currency={currency}>
          <ToastProvider>{children}</ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
