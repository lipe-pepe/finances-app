import { z } from "zod";

// Cor de cada pessoa (feature 013): contorno do avatar e cor nas telas do casal. A lista segue a
// ordem do espectro, que é a ordem de exibição no seletor (FR-002). Os valores são os do enum
// `UserColor` do Prisma, espelhados aqui para poder ser importados também em Client Components.

export const USER_COLORS = [
  "red",
  "orange",
  "yellow",
  "lime",
  "green",
  "cyan",
  "light_blue",
  "blue",
  "violet",
  "purple",
  "pink",
] as const;

export type UserColor = (typeof USER_COLORS)[number];

/** Cor de quem nunca escolheu outra (FR-009). */
export const DEFAULT_USER_COLOR: UserColor = "blue";

/** Validação da cor recebida do seletor; fora das 11 opções → erro. */
export const userColorSchema = z.enum(USER_COLORS, { error: "validation.colorInvalid" });

// As classes são escritas por extenso para o Tailwind encontrá-las no código (nada de montar o
// nome da classe com template string). Os tokens `--user-*` ficam em src/app/globals.css.

/** Contorno do avatar de cada cor. */
export const USER_COLOR_RING_CLASSES: Record<UserColor, string> = {
  red: "ring-user-red",
  orange: "ring-user-orange",
  yellow: "ring-user-yellow",
  lime: "ring-user-lime",
  green: "ring-user-green",
  cyan: "ring-user-cyan",
  light_blue: "ring-user-light-blue",
  blue: "ring-user-blue",
  violet: "ring-user-violet",
  purple: "ring-user-purple",
  pink: "ring-user-pink",
};

/** Cor cheia (amostra, trecho da barra, faixa) de cada cor. */
export const USER_COLOR_BG_CLASSES: Record<UserColor, string> = {
  red: "bg-user-red",
  orange: "bg-user-orange",
  yellow: "bg-user-yellow",
  lime: "bg-user-lime",
  green: "bg-user-green",
  cyan: "bg-user-cyan",
  light_blue: "bg-user-light-blue",
  blue: "bg-user-blue",
  violet: "bg-user-violet",
  purple: "bg-user-purple",
  pink: "bg-user-pink",
};
