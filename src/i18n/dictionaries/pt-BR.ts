// Dicionário em português (Brasil): fonte da verdade das chaves (feature 008, research R3).
// Toda chave nova entra aqui e em en-US.ts na mesma mudança; o tipo Dictionary garante a
// paridade. Placeholders no formato {nome} são preenchidos por interpolate().

export const ptBR = {
  metadata: {
    description: "Planejamento financeiro pessoal: planeje a receita e controle seus gastos do mês.",
  },
  nav: {
    planning: "Planejamento",
    control: "Controle",
  },
};

/** Mesma forma do dicionário em português, com todas as folhas como texto. */
type DeepString<T> = { [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

export type Dictionary = DeepString<typeof ptBR>;
