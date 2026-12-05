import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY, applyStoredTheme, parseTheme, resolveTheme } from "@/lib/theme";

// Tema escolhido pela pessoa, guardado no navegador (feature 022, US3, FR-005)

type MediaListener = () => void;

/** Simula o matchMedia do sistema e devolve como disparar a troca de preferência. */
function mockSystem(prefersDark: boolean) {
  const listeners: MediaListener[] = [];
  const media = {
    matches: prefersDark,
    addEventListener: (_: string, listener: MediaListener) => listeners.push(listener),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  return {
    change(next: boolean) {
      media.matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}

function runScript() {
  // Executa o mesmo texto que vai no <head>
  new Function(THEME_INIT_SCRIPT)();
  return document.documentElement.getAttribute("data-theme");
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseTheme e resolveTheme", () => {
  it("a chave é theme", () => {
    expect(THEME_STORAGE_KEY).toBe("theme");
  });

  it("só aceita light e dark", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("blue")).toBeNull();
    expect(parseTheme(null)).toBeNull();
  });

  it("usa a escolha salva e, sem ela, o sistema", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("aplica o tema salvo", () => {
    mockSystem(false);
    localStorage.setItem("theme", "dark");
    expect(runScript()).toBe("dark");
  });

  it("sem escolha salva, segue o sistema", () => {
    mockSystem(true);
    expect(runScript()).toBe("dark");
  });

  it("valor inválido conta como sem escolha", () => {
    mockSystem(false);
    localStorage.setItem("theme", "azul");
    expect(runScript()).toBe("light");
  });

  it("acompanha a mudança do sistema só enquanto não há escolha", () => {
    const system = mockSystem(false);
    expect(runScript()).toBe("light");
    system.change(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    localStorage.setItem("theme", "light");
    system.change(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("sem localStorage, não quebra e segue o sistema", () => {
    mockSystem(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(runScript()).toBe("dark");
  });
});

describe("applyStoredTheme", () => {
  it("reaplica o tema salvo depois que o atributo foi limpo (remount do Strict Mode)", () => {
    mockSystem(false);
    localStorage.setItem("theme", "dark");
    document.documentElement.removeAttribute("data-theme");
    applyStoredTheme();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("sem escolha salva, usa o sistema", () => {
    mockSystem(true);
    applyStoredTheme();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
