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

/** Contorno do avatar de cada cor, com o filete externo (-edge) das cores claras (feature 024). */
export const USER_COLOR_RING_CLASSES: Record<UserColor, string> = {
  red: "ring-user-red outline-1 outline-offset-4 outline-user-red-edge",
  orange: "ring-user-orange outline-1 outline-offset-4 outline-user-orange-edge",
  yellow: "ring-user-yellow outline-1 outline-offset-4 outline-user-yellow-edge",
  lime: "ring-user-lime outline-1 outline-offset-4 outline-user-lime-edge",
  green: "ring-user-green outline-1 outline-offset-4 outline-user-green-edge",
  cyan: "ring-user-cyan outline-1 outline-offset-4 outline-user-cyan-edge",
  light_blue: "ring-user-light-blue outline-1 outline-offset-4 outline-user-light-blue-edge",
  blue: "ring-user-blue outline-1 outline-offset-4 outline-user-blue-edge",
  violet: "ring-user-violet outline-1 outline-offset-4 outline-user-violet-edge",
  purple: "ring-user-purple outline-1 outline-offset-4 outline-user-purple-edge",
  pink: "ring-user-pink outline-1 outline-offset-4 outline-user-pink-edge",
};

/** Borda de cada cor (traço da legenda do gráfico). */
export const USER_COLOR_BORDER_CLASSES: Record<UserColor, string> = {
  red: "border-user-red",
  orange: "border-user-orange",
  yellow: "border-user-yellow",
  lime: "border-user-lime",
  green: "border-user-green",
  cyan: "border-user-cyan",
  light_blue: "border-user-light-blue",
  blue: "border-user-blue",
  violet: "border-user-violet",
  purple: "border-user-purple",
  pink: "border-user-pink",
};

/** Traço (SVG) de cada cor, como `var(--token)` do tema. */
export const USER_COLOR_STROKES: Record<UserColor, string> = {
  red: "var(--user-red)",
  orange: "var(--user-orange)",
  yellow: "var(--user-yellow)",
  lime: "var(--user-lime)",
  green: "var(--user-green)",
  cyan: "var(--user-cyan)",
  light_blue: "var(--user-light-blue)",
  blue: "var(--user-blue)",
  violet: "var(--user-violet)",
  purple: "var(--user-purple)",
  pink: "var(--user-pink)",
};

/**
 * Traço do contorno nos gráficos, só nas cores que não têm 3:1 com o fundo no tema claro
 * (feature 024, research R6).
 */
export const USER_COLOR_EDGE_STROKES: Partial<Record<UserColor, string>> = {
  yellow: "var(--user-yellow-edge)",
  pink: "var(--user-pink-edge)",
};

/** Cor cheia (amostra, trecho da barra, faixa) de cada cor, com o contorno interno. */
export const USER_COLOR_BG_CLASSES: Record<UserColor, string> = {
  red: "bg-user-red inset-ring inset-ring-user-red-edge",
  orange: "bg-user-orange inset-ring inset-ring-user-orange-edge",
  yellow: "bg-user-yellow inset-ring inset-ring-user-yellow-edge",
  lime: "bg-user-lime inset-ring inset-ring-user-lime-edge",
  green: "bg-user-green inset-ring inset-ring-user-green-edge",
  cyan: "bg-user-cyan inset-ring inset-ring-user-cyan-edge",
  light_blue: "bg-user-light-blue inset-ring inset-ring-user-light-blue-edge",
  blue: "bg-user-blue inset-ring inset-ring-user-blue-edge",
  violet: "bg-user-violet inset-ring inset-ring-user-violet-edge",
  purple: "bg-user-purple inset-ring inset-ring-user-purple-edge",
  pink: "bg-user-pink inset-ring inset-ring-user-pink-edge",
};
