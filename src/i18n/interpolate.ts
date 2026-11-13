/** Valores que podem preencher os placeholders de um texto do dicionário. */
export type InterpolationValues = Record<string, string | number>;

/**
 * Troca cada `{nome}` do texto pelo valor correspondente (research R3). Placeholders sem valor
 * ficam intactos, o que torna o esquecimento visível na tela e nos testes.
 */
export function interpolate(template: string, values?: InterpolationValues): string {
  if (!values) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : match,
  );
}
