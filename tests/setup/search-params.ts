import { useSyncExternalStore } from "react";

// Mock de `next/navigation` em que `useSearchParams` e `usePathname` acompanham `window.location`
// e reagem a `history.replaceState`, como o roteador do Next (feature 024). Uso:
// vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock())

const listeners = new Set<() => void>();
const original = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args: Parameters<History["replaceState"]>) => {
  original(...args);
  listeners.forEach((listener) => listener());
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Define o endereço inicial do teste. */
export function setTestUrl(url: string): void {
  window.history.replaceState(null, "", url);
}

export function navigationMock(extra: Record<string, unknown> = {}) {
  return {
    useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
    useSearchParams: () =>
      new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
    usePathname: () => useSyncExternalStore(subscribe, () => window.location.pathname),
    ...extra,
  };
}
