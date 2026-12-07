import { Prisma } from "@/generated/prisma/client";

/** Violação de índice único, como o do item de lista já usado no planejamento do mês. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
