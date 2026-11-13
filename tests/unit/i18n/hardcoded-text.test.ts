import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { findHardcodedTexts, findTextViolations } from "./scan-hardcoded-text";

// Nenhum texto de interface escrito direto no código (feature 008, FR-004/FR-005).

describe("varredura de textos fixos", () => {
  it("detecta texto JSX e atributos de texto escritos à mão", () => {
    expect(findTextViolations("<span>Salvar</span>")).toHaveLength(1);
    expect(findTextViolations('<Input placeholder="Ex.: Salário" />')).toHaveLength(1);
    expect(findTextViolations('<nav aria-label="Seções">')).toHaveLength(1);
    expect(findTextViolations("<span>{t(\"common.save\")}</span>")).toHaveLength(0);
    expect(findTextViolations('<span aria-hidden="true">·</span>')).toHaveLength(0);
  });

  it("não encontra textos fixos nos componentes", () => {
    expect(findHardcodedTexts()).toEqual([]);
  });

  it("mensagens de schemas e labels são chaves do dicionário", () => {
    const files = [
      "src/lib/validation.ts",
      "src/features/incomes/schemas.ts",
      "src/features/expenses/schemas.ts",
      "src/features/goals/schemas.ts",
      "src/features/control/schemas.ts",
      "src/features/allocation/schemas.ts",
      "src/features/auth/schemas.ts",
      "src/features/profile/schemas.ts",
      "src/lib/currency.ts",
    ];
    for (const file of files) {
      const source = readFileSync(resolve(__dirname, "../../..", file), "utf8");
      // Mensagens do Zod: segundo argumento string ou { error: "..." }
      const messages = [
        ...source.matchAll(/(?:error:\s*|message:\s*|\.(?:min|max|int|pipe)\([^,()]*,\s*)"([^"]+)"/g),
      ].map((match) => match[1]);
      for (const message of messages) {
        expect(message, `${file}: ${message}`).toMatch(/^(validation|errors)\.[A-Za-z.]+$/);
      }
    }
  });
});
