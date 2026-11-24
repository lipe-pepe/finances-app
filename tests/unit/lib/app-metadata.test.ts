import { describe, expect, it } from "vitest";
import { buildAppMetadata } from "@/lib/app-metadata";
import { getTestTranslator } from "../../setup/i18n";

// Metadados do app (feature 019, contracts/metadata.md)

describe("buildAppMetadata", () => {
  it("pt-BR: título, descrição, nome do app e prévia de link", () => {
    const { t } = getTestTranslator({ locale: "pt-BR" });
    const metadata = buildAppMetadata(t, "pt-BR");
    expect(metadata.title).toBe("Duplan");
    expect(metadata.description).toBe("Planejamento financeiro em casal");
    expect(metadata.applicationName).toBe("Duplan");
    expect(metadata.openGraph).toEqual({
      type: "website",
      siteName: "Duplan",
      title: "Duplan",
      description: "Planejamento financeiro em casal",
      locale: "pt_BR",
    });
  });

  it("en-US: descrição e idioma da prévia em inglês", () => {
    const { t } = getTestTranslator({ locale: "en-US" });
    const metadata = buildAppMetadata(t, "en-US");
    expect(metadata.title).toBe("Duplan");
    expect(metadata.description).toBe("Couple financial planning");
    expect(metadata.openGraph).toMatchObject({
      description: "Couple financial planning",
      locale: "en_US",
    });
  });

  it("não declara imagem nem url na prévia, nos dois idiomas", () => {
    for (const locale of ["pt-BR", "en-US"] as const) {
      const { t } = getTestTranslator({ locale });
      const openGraph = buildAppMetadata(t, locale).openGraph as Record<string, unknown>;
      expect(openGraph).not.toHaveProperty("images");
      expect(openGraph).not.toHaveProperty("url");
    }
  });
});
