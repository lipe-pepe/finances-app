import {
  BookOpen,
  Briefcase,
  Car,
  CircleEllipsis,
  Heart,
  House,
  PawPrint,
  Plane,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Star,
  Target,
  TrendingUp,
  Utensils,
  Zap,
} from "lucide-react";
import { describe, expect, it } from "vitest";
import {
  OTHER_CATEGORY_NAME,
  categoryDisplayName,
  getCategoryStyle,
} from "@/lib/category-style";
import { getTestTranslator } from "../../setup/i18n";

describe("getCategoryStyle", () => {
  it.each([
    ["Alimentação", "food", Utensils],
    ["Moradia", "housing", House],
    ["Transporte", "transport", Car],
    ["Saúde", "health", Heart],
    ["Lazer", "leisure", Star],
    ["Reserva de Emergência", "emergency", ShieldCheck],
    ["Viagem", "travel", Plane],
    ["Educação", "education", BookOpen],
    ["Contas e Serviços", "bills", Zap],
    ["Investimentos", "investments", TrendingUp],
    ["Vestuário", "clothing", Shirt],
    ["Pets", "pets", PawPrint],
    ["Trabalho", "work", Briefcase],
    ["Compras", "shopping", ShoppingBag],
    ["Outros", "other", CircleEllipsis],
  ])("associa %s ao estilo %s", (name, key, Icon) => {
    expect(getCategoryStyle(name)).toEqual({ key, Icon });
  });

  it("usa o estilo neutro para categoria desconhecida", () => {
    expect(getCategoryStyle("Jardinagem")).toEqual({ key: "neutral", Icon: CircleEllipsis });
  });

  it("usa o alvo para meta sem categoria", () => {
    expect(getCategoryStyle(null)).toEqual({ key: "none", Icon: Target });
  });
});

describe("categoryDisplayName (feature 008, research R9)", () => {
  const pt = getTestTranslator();
  const en = getTestTranslator({ locale: "en-US" });

  it("traduz as categorias do seed pela chave", () => {
    expect(categoryDisplayName(pt.t, "Moradia")).toBe("Moradia");
    expect(categoryDisplayName(en.t, "Moradia")).toBe("Housing");
    expect(categoryDisplayName(en.t, "Reserva de Emergência")).toBe("Emergency Fund");
    // Categoria nova da feature 022 (FR-029)
    expect(categoryDisplayName(pt.t, "Vestuário")).toBe("Vestuário");
    expect(categoryDisplayName(en.t, "Vestuário")).toBe("Clothing");
    // Feature 024
    expect(categoryDisplayName(pt.t, "Trabalho")).toBe("Trabalho");
    expect(categoryDisplayName(en.t, "Trabalho")).toBe("Work");
    expect(categoryDisplayName(en.t, "Compras")).toBe("Shopping");
    expect(categoryDisplayName(en.t, "Pets")).toBe("Pets");
    expect(categoryDisplayName(en.t, null)).toBe("No category");
  });

  it("mostra o nome do banco para categorias desconhecidas", () => {
    expect(categoryDisplayName(en.t, "Jardinagem")).toBe("Jardinagem");
  });
});

describe("OTHER_CATEGORY_NAME (feature 021, research R4)", () => {
  it("é o nome do seed da categoria Outros, com o estilo 'other'", () => {
    expect(OTHER_CATEGORY_NAME).toBe("Outros");
    expect(getCategoryStyle(OTHER_CATEGORY_NAME).key).toBe("other");
  });
});
