/**
 * Altera um único parâmetro do endereço sem recarregar nem criar entrada no histórico (feature 024,
 * research R3): `null` remove o parâmetro. Caminho, demais parâmetros e hash são mantidos.
 * O Next integra o `replaceState` ao `useSearchParams`, mas só quando o estado passado não é o dele:
 * repassar `history.state` faz o roteador ignorar a mudança. Com `null`, o próprio Next copia o
 * estado interno.
 */
export function replaceSearchParam(name: string, value: string | null): void {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}
