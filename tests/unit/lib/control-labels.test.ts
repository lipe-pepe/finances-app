import { describe, expect, it } from "vitest";
import { dateHint, overLimitMessage, usedLabel } from "@/lib/control-labels";
import { getTestTranslator } from "../../setup/i18n";

const pt = getTestTranslator();
const en = getTestTranslator({ locale: "en-US", currency: "CAD" });

describe("control-labels", () => {
  it("define os rótulos da navegação e do dashboard", () => {
    expect(pt.t("nav.planning")).toBe("Planejamento");
    expect(pt.t("nav.control")).toBe("Controle");
    expect(pt.t("control.allCategories")).toBe("Todos");
    expect(pt.t("control.empty")).toBe("Nenhum gasto registrado");
    expect(pt.t("control.summary.available")).toBe("Disponível");
    expect(pt.t("control.chartLimit")).toBe("Limite");
    expect(pt.t("control.registerButton")).toBe("Registrar gasto");
    expect(pt.t("control.editSheetTitle")).toBe("Editar gasto");
  });

  it("monta as mensagens com valores na moeda do usuário", () => {
    expect(overLimitMessage(pt, 10000)).toBe("Acima do limite em R$ 100,00");
    expect(overLimitMessage(en, 10000)).toBe("Above the limit by CA$100.00");
  });

  it("mostra o percentual usado ou travessão", () => {
    expect(usedLabel(88)).toBe("88%");
    expect(usedLabel(null)).toBe("—");
  });

  it("monta a dica da data com o mês no idioma", () => {
    expect(dateHint(pt, "2026-11-13")).toBe("Somente dias de novembro de 2026.");
    expect(dateHint(en, "2026-11-13")).toBe("Only days in November 2026.");
  });
});
