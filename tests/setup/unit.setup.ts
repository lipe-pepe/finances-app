// Matchers do Testing Library (toBeInTheDocument etc.) e limpeza do DOM entre testes
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Todo render() dos testes unitários acontece dentro do I18nProvider (feature 008), em pt-BR e
// BRL por padrão; testes em outro idioma ou moeda usam renderWithI18n (tests/setup/i18n.tsx).
vi.mock("@testing-library/react", async (importOriginal) => {
  const original = await importOriginal<typeof import("@testing-library/react")>();
  const { I18nTestWrapper } = await import("./i18n");
  return {
    ...original,
    render: ((ui: Parameters<typeof original.render>[0], options?: object) =>
      original.render(ui, { wrapper: I18nTestWrapper, ...options })) as typeof original.render,
  };
});

// A Server Action do gasto do casal (feature 014) acessa o banco; os formulários a importam, então
// os testes unitários usam um substituto. Testes que conferem a chamada declaram o próprio mock.
vi.mock("@/features/couple-home/actions", () => ({ createCoupleActualExpense: vi.fn() }));
// O mesmo vale para as actions do Controle, que o formulário do gasto também importa
vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));

// As actions do Fechamento do mês (feature 025) também acessam o banco: o card do acerto e a faixa
// as importam. Testes que conferem a chamada declaram o próprio mock.
vi.mock("@/features/month-closing/actions", () => ({
  markCoupleSettlement: vi.fn(),
  undoCoupleSettlement: vi.fn(),
  dismissMonthClosing: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

// jsdom não implementa ResizeObserver nem algumas APIs de ponteiro usadas pelo Radix UI
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
if (typeof Element !== "undefined") {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
}

// jsdom não implementa matchMedia: por padrão os testes simulam tela larga (≥ 720 px)
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
