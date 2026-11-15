// Cor de cada pessoa do casal (feature 012, research R11). Até a feature da cor, as duas pessoas
// são cinzas distintos (≥ 3:1 entre si e com o fundo, nos dois temas); o nome está sempre escrito.
// Quando a cor chegar, só esta origem muda: os componentes recebem o tom por prop.

/** 1 = quem convidou, 2 = quem aceitou (ordem do cálculo da divisão). */
export type PersonTone = 1 | 2;

/** Cor cheia do trecho da barra e das faixas de cada pessoa (tokens do tema). */
export const PERSON_TONE_BG_CLASSES: Record<PersonTone, string> = {
  1: "bg-foreground",
  2: "bg-avatar-ring",
};
