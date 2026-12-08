/**
 * Altera um único parâmetro do endereço sem recarregar nem criar entrada no histórico (feature 024,
 * research R3): `null` remove o parâmetro. Caminho, demais parâmetros, hash e estado são mantidos.
 * O Next integra o `replaceState` ao `useSearchParams`.
 */
export function replaceSearchParam(name: string, value: string | null): void {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}
