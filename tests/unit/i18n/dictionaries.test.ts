import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";

// Paridade dos dicionários (feature 008, FR-004): as mesmas chaves, nenhum texto vazio e os mesmos
// placeholders nos dois idiomas.

function leaves(node: unknown, prefix = ""): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      result.set(path, value);
    } else {
      for (const [childPath, childValue] of leaves(value, path)) {
        result.set(childPath, childValue);
      }
    }
  }
  return result;
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

const pt = leaves(ptBR);
const en = leaves(enUS);

describe("dicionários pt-BR e en-US", () => {
  it("têm exatamente as mesmas chaves", () => {
    expect([...en.keys()].sort()).toEqual([...pt.keys()].sort());
  });

  it("não têm textos vazios", () => {
    for (const [key, value] of [...pt, ...en]) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("usam os mesmos placeholders em cada par", () => {
    for (const [key, value] of pt) {
      expect(placeholders(en.get(key) ?? ""), key).toEqual(placeholders(value));
    }
  });

  it("traduzem de fato os textos (só nomes próprios e símbolos podem coincidir)", () => {
    const allowedEqual = new Set([
      "auth.email",
      "profile.email",
      "parts.splitValue",
      "goals.namePlaceholder",
      "currency.names.EUR",
      // "Menu" e "Pets" são iguais nos dois idiomas (feature 024)
      "nav.menu",
      "categories.pets",
      // "Total" é igual nos dois idiomas (feature 023)
      "lists.goalTotal",
      "home.tabs.individual",
      // "Emails" é igual nos dois idiomas (feature 026)
      "settings.emails.title",
      // Só placeholders ("{name} {percent}% · {amount}")
      "couplePlanning.income.legend",
      // Só placeholders do slider da divisão do casal (feature 020)
      "coupleSettings.split.sliderValue",
      "coupleSettings.split.personPercent",
      // Nomes e siglas dos idiomas ficam sempre no próprio idioma
      "languageSwitcher.options.pt-BR",
      "languageSwitcher.options.en-US",
      "languageSwitcher.short.pt-BR",
      "languageSwitcher.short.en-US",
    ]);
    const equal = [...pt].filter(([key, value]) => en.get(key) === value && !allowedEqual.has(key));
    expect(equal.map(([key]) => key)).toEqual([]);
  });
});
