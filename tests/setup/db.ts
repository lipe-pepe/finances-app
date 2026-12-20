import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { vi } from "vitest";
import { toDbDate } from "@/lib/calendar";
import type { Currency } from "@/lib/currency";
import type { UserColor } from "@/lib/user-color";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import type { PresentPart } from "@/lib/present-parts";
import { RedirectError, resetCookies } from "./mocks";

// Helpers do banco de teste: usuários A e B no Supabase Auth local e limpeza das tabelas

export const TEST_PASSWORD = "senha-de-teste-123";

export const TEST_USERS = {
  a: "usuario.a@teste.local",
  b: "usuario.b@teste.local",
  c: "usuario.c@teste.local",
} as const;

export type TestUsers = { userA: string; userB: string };

function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

async function ensureUser(email: string): Promise<string> {
  const admin = createAdminClient();
  const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  const existing = list.users.find((user) => user.email === email);
  if (existing) return existing.id;

  // A Admin API funciona mesmo com o cadastro público desativado (enable_signup = false)
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

/** Cria (ou reaproveita) os usuários de teste A e B. */
export async function createTestUsers(): Promise<TestUsers> {
  return { userA: await ensureUser(TEST_USERS.a), userB: await ensureUser(TEST_USERS.b) };
}

/** Terceiro usuário (C), para os cenários de casal com três pessoas (feature 011). */
export async function createThirdTestUser(): Promise<string> {
  return ensureUser(TEST_USERS.c);
}

/** Limpa os dados de usuário, mantendo as categorias do seed. */
export async function resetDatabase(): Promise<void> {
  await emptyAvatarsBucket();
  await prisma.$transaction([
    // Lista de desejos (feature 021); os gastos de origem ficam com a origem nula
    prisma.coupleListItem.deleteMany(),
    prisma.listItem.deleteMany(),
    // Gastos realizados do casal (feature 014)
    prisma.coupleActualExpense.deleteMany(),
    // Planejamento do casal (feature 012); as filhas saem em cascata, mas ficam explícitas
    prisma.coupleGoal.deleteMany(),
    prisma.coupleExpense.deleteMany(),
    prisma.couplePlanning.deleteMany(),
    // Divisão e partes congeladas do casal (feature 020)
    prisma.coupleShareSnapshot.deleteMany(),
    prisma.coupleSplitSetting.deleteMany(),
    // Emails de fechamento do mês (feature 026)
    prisma.closingEmailDelivery.deleteMany(),
    prisma.emailPreference.deleteMany(),
    // Fechamento do mês (feature 025)
    prisma.coupleSettlement.deleteMany(),
    prisma.closingDismissal.deleteMany(),
    // Casal e convites (feature 011)
    prisma.partnerInvite.deleteMany(),
    prisma.coupleMember.deleteMany(),
    prisma.couple.deleteMany(),
    prisma.profile.deleteMany(),
    prisma.actualExpense.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.goal.deleteMany(),
    prisma.income.deleteMany(),
    prisma.allocation.deleteMany(),
    // Planejamento individual confirmado (feature 015)
    prisma.personalPlanning.deleteMany(),
  ]);
}

/** Retorna uma categoria do seed (falha se o seed não foi aplicado). */
export async function getAnyCategory(name = "Moradia"): Promise<{ id: string; name: string }> {
  const category = await prisma.category.findUnique({ where: { name } });
  if (!category) {
    throw new Error("Categorias não encontradas. Rode `npm run db:seed:test`.");
  }
  return category;
}

/** Grava um gasto realizado direto no banco (preparação dos testes do Controle). */
export async function createActualExpenseRow(
  userId: string,
  row: {
    name: string;
    amountCents: number;
    categoryId: string;
    spentOn: string;
    part?: PresentPart;
  },
): Promise<{ id: string }> {
  return prisma.actualExpense.create({
    data: {
      userId,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId,
      spentOn: toDbDate(row.spentOn),
      part: row.part ?? "essentials",
    },
    select: { id: true },
  });
}

// ---------------------------------------------------------------------------------------------
// Planejamento por mês (feature 010)
// ---------------------------------------------------------------------------------------------

/** Mês padrão dos dados de planejamento nos testes ("hoje" = 13/11/2026). */
export const TEST_MONTH = "2026-11-01";
export const TEST_MONTH_DATE = toDbDate(TEST_MONTH);

/**
 * Congela o relógio (só `Date`) para as actions calcularem o mês atual de forma determinística.
 * Padrão: 13/11/2026, meio-dia em São Paulo.
 */
export function freezeTestClock(iso = "2026-11-13T15:00:00Z"): void {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

/**
 * Grava o planejamento individual de um mês (feature 015). Por padrão o mês fica confirmado, que é
 * o que faz o mês contar como planejado; use `stamps` para simular um fluxo em andamento.
 */
export async function createPersonalPlanningRow(
  userId: string,
  month: string = TEST_MONTH,
  stamps: { incomeSaved?: boolean; expensesSaved?: boolean; confirmed?: boolean } = { confirmed: true },
): Promise<void> {
  const now = new Date();
  const data = {
    incomeSavedAt: stamps.incomeSaved || stamps.confirmed ? now : null,
    expensesSavedAt: stamps.expensesSaved || stamps.confirmed ? now : null,
    confirmedAt: stamps.confirmed ? now : null,
  };
  await prisma.personalPlanning.upsert({
    where: { userId_month: { userId, month: toDbDate(month) } },
    create: { userId, month: toDbDate(month), ...data },
    update: data,
  });
}

/**
 * Grava um ganho direto no banco. Desde a feature 015, "mês planejado" é o mês confirmado; por isso,
 * por padrão o mês do ganho também fica confirmado no individual (sem sobrescrever uma linha que já
 * exista). Passe `planned: false` para semear um ganho num mês ainda não confirmado.
 */
export async function createIncomeRow(
  userId: string,
  row: { name: string; amountCents: number; month?: string; planned?: boolean },
): Promise<{ id: string }> {
  const month = toDbDate(row.month ?? TEST_MONTH);
  const income = await prisma.income.create({
    data: {
      userId,
      month,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
    },
    select: { id: true },
  });
  if (row.planned !== false) {
    const now = new Date();
    await prisma.personalPlanning.upsert({
      where: { userId_month: { userId, month } },
      create: { userId, month, incomeSavedAt: now, expensesSavedAt: now, confirmedAt: now },
      update: {},
    });
  }
  return income;
}

/** Grava uma meta direto no banco. */
export async function createGoalRow(
  userId: string,
  row: {
    name: string;
    amountCents: number;
    categoryId?: string | null;
    month?: string;
    listItemId?: string | null;
    listItemTotalCents?: number | null;
  },
): Promise<{ id: string }> {
  return prisma.goal.create({
    data: {
      userId,
      month: toDbDate(row.month ?? TEST_MONTH),
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId ?? null,
      // Origem na Lista de Metas (feature 023)
      listItemId: row.listItemId ?? null,
      listItemTotal: row.listItemTotalCents ? centsToDecimalString(row.listItemTotalCents) : null,
    },
    select: { id: true },
  });
}

/** Grava um gasto planejado direto no banco (feature 006: `part` opcional, padrão essentials). */
export async function createExpenseRow(
  userId: string,
  row: {
    name: string;
    amountCents: number;
    categoryId: string;
    part?: PresentPart;
    month?: string;
    listItemId?: string | null;
  },
): Promise<{ id: string }> {
  return prisma.expense.create({
    data: {
      userId,
      month: toDbDate(row.month ?? TEST_MONTH),
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId,
      ...(row.part ? { part: row.part } : {}),
      // Desejo de origem (feature 021)
      ...(row.listItemId ? { listItemId: row.listItemId } : {}),
    },
    select: { id: true },
  });
}

/** Grava um desejo individual direto no banco (feature 021). */
export async function createListItemRow(
  userId: string,
  row: { kind?: "pending" | "wish" | "goal"; name: string; amountCents: number; url?: string | null; categoryId?: string | null; createdAt?: Date },
): Promise<{ id: string }> {
  return prisma.listItem.create({
    data: {
      kind: row.kind ?? "wish",
      userId,
      name: row.name,
      // Sem categoria informada, o desejo fica em "Outros" (feature 022)
      categoryId:
        row.categoryId !== undefined || row.kind === "goal"
          ? (row.categoryId ?? null)
          : (await getAnyCategory("Outros")).id,
      amount: centsToDecimalString(row.amountCents),
      url: row.url ?? null,
      ...(row.createdAt ? { createdAt: row.createdAt } : {}),
    },
    select: { id: true },
  });
}

/** Grava um desejo do casal direto no banco (feature 021). */
export async function createCoupleListItemRow(
  coupleId: string,
  row: {
    kind?: "pending" | "wish" | "goal";
    name: string;
    amountCents: number;
    url?: string | null;
    categoryId?: string | null;
    createdBy?: string | null;
    createdAt?: Date;
  },
): Promise<{ id: string }> {
  return prisma.coupleListItem.create({
    data: {
      kind: row.kind ?? "wish",
      coupleId,
      // Sem categoria informada, o desejo fica em "Outros" (feature 022)
      categoryId:
        row.categoryId !== undefined || row.kind === "goal"
          ? (row.categoryId ?? null)
          : (await getAnyCategory("Outros")).id,
      createdBy: row.createdBy ?? null,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      url: row.url ?? null,
      ...(row.createdAt ? { createdAt: row.createdAt } : {}),
    },
    select: { id: true },
  });
}

/** Grava a divisão da receita e das partes do Momento Presente (feature 006). */
export async function setAllocation(
  userId: string,
  row: {
    essentialPercentage: number;
    freePercentage?: number;
    month?: string;
  },
): Promise<void> {
  const month = toDbDate(row.month ?? TEST_MONTH);
  const data = {
    essentialPercentage: row.essentialPercentage,
    freePercentage: row.freePercentage ?? 0,
  };
  await prisma.allocation.upsert({
    where: { userId_month: { userId, month } },
    create: { userId, month, ...data },
    update: data,
  });
}

// ---------------------------------------------------------------------------------------------
// Perfil (feature 005)
// ---------------------------------------------------------------------------------------------

const AVATARS_BUCKET = "avatars";

/** Apaga todos os objetos do bucket de fotos (pastas dos usuários de teste), via cliente admin. */
export async function emptyAvatarsBucket(): Promise<void> {
  const storage = createAdminClient().storage.from(AVATARS_BUCKET);
  const { data: folders } = await storage.list("", { limit: 1000 });
  for (const folder of folders ?? []) {
    const { data: files } = await storage.list(folder.name, { limit: 1000 });
    const paths = (files ?? []).map((file) => `${folder.name}/${file.name}`);
    if (paths.length > 0) {
      await storage.remove(paths);
    }
  }
}

/** Lista os nomes dos objetos na pasta de um usuário (via cliente admin). */
export async function listAvatarObjects(userId: string): Promise<string[]> {
  const { data } = await createAdminClient().storage.from(AVATARS_BUCKET).list(userId);
  return (data ?? []).map((file) => `${userId}/${file.name}`);
}

/** Envia um objeto direto para o bucket (preparação dos testes), via cliente admin. */
export async function uploadAvatarObject(path: string, bytes: Uint8Array, type: string): Promise<void> {
  const { error } = await createAdminClient()
    .storage.from(AVATARS_BUCKET)
    .upload(path, bytes, { contentType: type, upsert: true });
  if (error) throw error;
}

/** Grava um perfil direto no banco (preparação dos testes). */
export async function createProfileRow(
  userId: string,
  row: {
    firstName?: string | null;
    lastName?: string | null;
    avatarPath?: string | null;
    currency?: Currency;
    color?: UserColor;
  },
): Promise<void> {
  await prisma.profile.create({
    data: {
      userId,
      firstName: row.firstName ?? null,
      lastName: row.lastName ?? null,
      avatarPath: row.avatarPath ?? null,
      currency: row.currency ?? "BRL",
      color: row.color ?? "blue",
    },
  });
}

/**
 * Faz login de verdade (Supabase Auth local) e grava a sessão no cookie mock de next/headers.
 * Necessário quando o código usa o Storage, cujas políticas dependem da sessão do usuário.
 */
export async function signInAs(email: string): Promise<void> {
  resetCookies();
  const { signIn } = await import("@/features/auth/actions");
  await signIn({ email, password: TEST_PASSWORD }).catch((error: unknown) => {
    if (!(error instanceof RedirectError)) throw error;
  });
}

/** PNG mínimo válido (1 × 1 px). */
export function pngBytes(): Uint8Array {
  return Uint8Array.from(
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
      "base64",
    ),
  );
}

/** JPEG mínimo (assinatura FF D8 FF + marcador de fim). */
export function jpegBytes(): Uint8Array {
  return Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff, 0xd9]);
}

export { prisma };

// ---------------------------------------------------------------------------------------------
// Casal (feature 011)
// ---------------------------------------------------------------------------------------------

/** Cria um casal com os dois usuários direto no banco, com o par de membros (feature 020). */
export async function createCoupleRows(userA: string, userB: string): Promise<{ coupleId: string }> {
  const [memberLowId, memberHighId] = [userA, userB].sort();
  const couple = await prisma.couple.create({
    data: { memberLowId, memberHighId, members: { create: [{ userId: userA }, { userId: userB }] } },
    select: { id: true },
  });
  return { coupleId: couple.id };
}

/** Grava a divisão do casal valendo a partir de um mês (feature 020). */
export async function createCoupleSplitRow(
  coupleId: string,
  row: {
    month?: string;
    mode: "equal" | "proportional" | "custom";
    customUserId?: string | null;
    customPercent?: number | null;
    updatedBy: string;
  },
): Promise<void> {
  await prisma.coupleSplitSetting.create({
    data: {
      coupleId,
      month: toDbDate(row.month ?? TEST_MONTH),
      mode: row.mode,
      customUserId: row.customUserId ?? null,
      customPercent: row.customPercent ?? null,
      updatedBy: row.updatedBy,
    },
  });
}

/** Convite de parceiro com o hash do token informado (feature 011). */
export async function createInviteRow(
  inviterId: string,
  token: string,
  overrides: { status?: "pending" | "accepted" | "replaced"; expiresAt?: Date } = {},
): Promise<{ id: string }> {
  return prisma.partnerInvite.create({
    data: {
      inviterId,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      status: overrides.status ?? "pending",
      expiresAt: overrides.expiresAt ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    select: { id: true },
  });
}

// ---------------------------------------------------------------------------------------------
// Planejamento do casal (feature 012)
// ---------------------------------------------------------------------------------------------

/**
 * Cria o casal com o convite `accepted` (o convidante é `inviterId` e quem aceitou é
 * `acceptorId`): a ordem convidou/aceitou da divisão (research R7) vem desse convite.
 */
export async function createCoupleWithInvite(
  inviterId: string,
  acceptorId: string,
): Promise<{ coupleId: string }> {
  const { coupleId } = await createCoupleRows(inviterId, acceptorId);
  await prisma.partnerInvite.create({
    data: {
      inviterId,
      tokenHash: createHash("sha256").update(`invite-${inviterId}-${acceptorId}`).digest("hex"),
      status: "accepted",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      acceptedBy: acceptorId,
      acceptedAt: new Date(),
    },
  });
  return { coupleId };
}

/** Grava o planejamento do casal de um mês, com os carimbos das etapas pedidos. */
export async function createCouplePlanningRow(
  coupleId: string,
  month: string = TEST_MONTH,
  stamps: { incomeSaved?: boolean; expensesSaved?: boolean; confirmed?: boolean } = {},
): Promise<{ id: string }> {
  const now = new Date();
  return prisma.couplePlanning.create({
    data: {
      coupleId,
      month: toDbDate(month),
      incomeSavedAt: stamps.incomeSaved || stamps.confirmed ? now : null,
      expensesSavedAt: stamps.expensesSaved || stamps.confirmed ? now : null,
      confirmedAt: stamps.confirmed ? now : null,
    },
    select: { id: true },
  });
}

/** Grava um gasto planejado do casal direto no banco. */
export async function createCoupleExpenseRow(
  couplePlanningId: string,
  row: {
    name: string;
    amountCents: number;
    categoryId: string;
    group?: "essentials" | "free";
    position?: number;
    coupleListItemId?: string | null;
  },
): Promise<{ id: string }> {
  return prisma.coupleExpense.create({
    data: {
      couplePlanningId,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId,
      group: row.group ?? "essentials",
      position: row.position ?? 0,
      // Desejo do casal de origem (feature 021)
      ...(row.coupleListItemId ? { coupleListItemId: row.coupleListItemId } : {}),
    },
    select: { id: true },
  });
}

/** Grava uma meta do casal direto no banco. */
export async function createCoupleGoalRow(
  couplePlanningId: string,
  row: {
    name: string;
    amountCents: number;
    categoryId?: string | null;
    position?: number;
    coupleListItemId?: string | null;
    listItemTotalCents?: number | null;
  },
): Promise<{ id: string }> {
  return prisma.coupleGoal.create({
    data: {
      couplePlanningId,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId ?? null,
      position: row.position ?? 0,
      coupleListItemId: row.coupleListItemId ?? null,
      listItemTotal: row.listItemTotalCents ? centsToDecimalString(row.listItemTotalCents) : null,
    },
    select: { id: true },
  });
}

/** Grava um gasto realizado do casal direto no banco (feature 014). */
export async function createCoupleActualExpenseRow(
  coupleId: string,
  userId: string,
  row: { name: string; amountCents: number; categoryId: string; spentOn: string; part?: PresentPart },
): Promise<{ id: string }> {
  return prisma.coupleActualExpense.create({
    data: {
      coupleId,
      userId,
      name: row.name,
      amount: centsToDecimalString(row.amountCents),
      categoryId: row.categoryId,
      spentOn: toDbDate(row.spentOn),
      ...(row.part ? { part: row.part } : {}),
    },
    select: { id: true },
  });
}
