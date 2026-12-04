import { describe, expect, it } from "vitest";
import { buildAppMetadata } from "@/lib/app-metadata";
import { APP_NAME } from "@/lib/app-name";
import { getTestTranslator } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/019-app-metadata/spec.md (Princípio II): um cenário de
// cada história de usuário.

describe("Spec 019 — Nome e descrição do app (Duplan)", () => {
  it("US1: o nome é Duplan e o título das Configurações (antigo Perfil, feature 020) o usa nos dois idiomas", () => {
    expect(APP_NAME).toBe("Duplan");
    expect(getTestTranslator({ locale: "pt-BR" }).t("settings.pageTitle", { app: APP_NAME })).toBe("Configurações · Duplan");
    expect(getTestTranslator({ locale: "en-US" }).t("settings.pageTitle", { app: APP_NAME })).toBe("Settings · Duplan");
  });

  it("US2: a descrição e a prévia de link seguem o idioma, sem imagem", () => {
    const pt = buildAppMetadata(getTestTranslator({ locale: "pt-BR" }).t, "pt-BR");
    const en = buildAppMetadata(getTestTranslator({ locale: "en-US" }).t, "en-US");
    expect(pt.title).toBe("Duplan");
    expect(pt.description).toBe("Planejamento financeiro em casal");
    expect(en.description).toBe("Couple financial planning");
    for (const metadata of [pt, en]) {
      expect(metadata.openGraph).toMatchObject({ siteName: "Duplan", title: "Duplan", type: "website" });
      expect(metadata.openGraph).not.toHaveProperty("images");
    }
  });
});
