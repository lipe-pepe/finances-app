import type { PresentPart } from "@/lib/present-parts";

/** Classe da cor de cada parte (tokens do tema; features 006 e 007). */
export const PART_DOT_CLASSES: Record<PresentPart, string> = {
  essentials: "bg-part-essentials",
  education: "bg-part-education",
  free: "bg-part-free",
};
