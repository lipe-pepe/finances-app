// Abas da Home (features 009 e 011): regra compartilhada entre a página (servidor), as abas
// (cliente) e a rota de aceite do convite.

export const HOME_VIEWS = ["couple", "individual"] as const;
export type HomeViewOption = (typeof HOME_VIEWS)[number];

/** Parâmetro do endereço que abre a Home na aba Casal. */
export const VIEW_PARAM = "view";

/** Aba inicial a partir de `?view=` (só `couple` muda o padrão, Individual). */
export function parseHomeView(value: unknown): HomeViewOption {
  return value === "couple" ? "couple" : "individual";
}
