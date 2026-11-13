import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

// Varredura de textos de interface escritos direto no código (feature 008, FR-004/FR-005). Todo
// texto visível vem dos dicionários; src/components/ui fica de fora (código do shadcn/ui).

const ROOT = resolve(__dirname, "../../..");
const SCANNED_DIRS = ["src/app", "src/features", "src/components", "src/i18n/components"];
const IGNORED_DIRS = [join("src", "components", "ui")];

// Palavra com ao menos duas letras (inclui acentos)
const WORD = /[A-Za-zÀ-ÿ]{2,}/;

const RULES: { name: string; pattern: RegExp }[] = [
  // Texto entre tags na mesma linha: >Salvar< (ignora expressões {…})
  { name: "texto JSX", pattern: /<\/?[A-Za-z][^<>]*>\s*([^<>{}\s][^<>{}]*)<\// },
  // Atributos que viram texto para o usuário ou para leitores de tela
  {
    name: "atributo de texto",
    pattern: /\b(?:aria-label|placeholder|title|alt|label)="([^"]*[A-Za-zÀ-ÿ]{2,}[^"]*)"/,
  },
];

// Exceções conscientes; cada uma com o motivo
const ALLOWED_TEXTS = new Set<string>([]);

export type TextFinding = { file: string; line: number; rule: string; text: string };

/** Regras que uma linha viola (exportado para testar a própria varredura). */
export function findTextViolations(line: string): { rule: string; text: string }[] {
  const found: { rule: string; text: string }[] = [];
  for (const rule of RULES) {
    const match = rule.pattern.exec(line);
    const text = match?.[1]?.trim();
    if (text && WORD.test(text) && !ALLOWED_TEXTS.has(text)) {
      found.push({ rule: rule.name, text });
    }
  }
  return found;
}

function listFiles(dir: string): string[] {
  const absolute = join(ROOT, dir);
  return readdirSync(absolute).flatMap((entry) => {
    const path = join(dir, entry);
    if (IGNORED_DIRS.includes(path)) return [];
    if (statSync(join(ROOT, path)).isDirectory()) return listFiles(path);
    return entry.endsWith(".tsx") ? [path] : [];
  });
}

/** Texto multilinha entre tags: linha só com palavras, fora de código e comentários. */
function isBareTextLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || /^(\/\/|\/?\*|\{\/\*|type )/.test(trimmed)) return false;
  // Código tem pontuação de código; texto de interface puro não tem
  if (/[{}()=;<>`"'[\]:]|=>|^\.|^\?|^&&|^\|\|/.test(trimmed)) return false;
  return /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 ,.!?…%-]*$/.test(trimmed) && /\s/.test(trimmed);
}

export function findHardcodedTexts(): TextFinding[] {
  return SCANNED_DIRS.flatMap((dir) => listFiles(dir)).flatMap((file) =>
    readFileSync(join(ROOT, file), "utf8")
      .split("\n")
      .flatMap((text, index) => {
        const line = index + 1;
        const findings = findTextViolations(text).map((finding) => ({
          file: relative(ROOT, join(ROOT, file)),
          line,
          ...finding,
        }));
        if (isBareTextLine(text)) {
          findings.push({ file, line, rule: "texto JSX em várias linhas", text: text.trim() });
        }
        return findings;
      }),
  );
}
