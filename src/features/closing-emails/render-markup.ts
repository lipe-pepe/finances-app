import { Fragment, isValidElement, type ReactNode } from "react";

// Renderizador de HTML estático para os emails (feature 026, research R6). O Next 16 não deixa
// importar `react-dom/server` na camada de servidor, nem em Route Handlers (o build recusa), então
// os componentes de email, que são só JSX sem estado nem hooks, são percorridos aqui: elementos do
// HTML viram texto, componentes de função são chamados e os filhos são escapados. Puro, sem
// diretiva: serve ao servidor e aos testes, que o comparam com o `renderToStaticMarkup`.

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "wbr",
]);

// Nomes de atributo do React que o HTML escreve diferente
const ATTRIBUTE_NAMES: Record<string, string> = {
  charSet: "charset",
  cellPadding: "cellpadding",
  cellSpacing: "cellspacing",
  colSpan: "colspan",
  rowSpan: "rowspan",
  className: "class",
  htmlFor: "for",
  bgColor: "bgcolor",
};

// Propriedades de estilo numéricas que o React deixa sem "px"
const UNITLESS_STYLES = new Set(["lineHeight", "fontWeight", "opacity", "zIndex", "flex"]);

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function renderStyle(style: Record<string, unknown>): string {
  return Object.entries(style)
    .filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== false)
    .map(([name, value]) => {
      const text =
        typeof value === "number" && value !== 0 && !UNITLESS_STYLES.has(name) ? `${value}px` : String(value);
      return `${kebab(name)}:${text}`;
    })
    .join(";");
}

function renderAttributes(props: Record<string, unknown>): string {
  let output = "";
  for (const [name, value] of Object.entries(props)) {
    if (name === "children" || value === null || value === undefined || value === false) continue;
    const attribute = ATTRIBUTE_NAMES[name] ?? name;
    if (name === "style" && typeof value === "object") {
      output += ` style="${escapeHtml(renderStyle(value as Record<string, unknown>))}"`;
    } else if (value === true) {
      // Atributo booleano de HTML (ex.: aria-hidden="true" vem como string, não passa por aqui)
      output += ` ${attribute}=""`;
    } else {
      output += ` ${attribute}="${escapeHtml(String(value))}"`;
    }
  }
  return output;
}

/** Converte um nó React em HTML. Só aceita o que os emails usam: sem hooks, contexto ou Suspense. */
export function renderNode(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string") return escapeHtml(node);
  if (typeof node === "number" || typeof node === "bigint") return String(node);
  if (Array.isArray(node)) return node.map(renderNode).join("");
  if (!isValidElement(node)) {
    throw new Error("Nó de email não suportado");
  }

  const { type } = node;
  const props = node.props as Record<string, unknown> & { children?: ReactNode };
  if (type === Fragment) return renderNode(props.children);
  if (typeof type === "function") {
    return renderNode((type as (props: unknown) => ReactNode)(props));
  }
  if (typeof type !== "string") {
    throw new Error("Tipo de elemento de email não suportado");
  }

  const open = `<${type}${renderAttributes(props)}`;
  if (VOID_ELEMENTS.has(type)) return `${open}/>`;
  return `${open}>${renderNode(props.children)}</${type}>`;
}
