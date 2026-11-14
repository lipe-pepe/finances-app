import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleRows,
  createInviteRow,
  createTestUsers,
  createThirdTestUser,
  freezeTestClock,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { GET } from "@/app/[lang]/invite/[token]/route";

// Rota de aceite GET /<lang>/invite/<token> (feature 011, contracts/server-actions.md, T015)

const TOKEN = "r".repeat(43);

async function openLink(lang: string, token = TOKEN): Promise<string> {
  const request = new Request(`http://localhost:3000/${lang}/invite/${token}`);
  const response = await GET(request as never, { params: Promise.resolve({ lang, token }) });
  expect(response.status).toBe(307);
  const location = new URL(response.headers.get("location")!);
  return `${location.pathname}${location.search}`;
}

describe("GET /[lang]/invite/[token]", () => {
  let users: TestUsers;
  let userC: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    freezeTestClock("2026-11-14T12:00:00Z");
    await resetDatabase();
    mockAuthenticatedUser(users.userB);
    vi.mocked(revalidatePath).mockClear();
  });

  afterEach(() => vi.useRealTimers());

  it("aceita e leva para a aba Casal da Home", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]", "page");
    expect(await prisma.couple.count()).toBe(1);
  });

  it("mantém o idioma do link", async () => {
    await createInviteRow(users.userA, TOKEN);
    await expect(openLink("en-US")).resolves.toBe("/en-US?view=couple");
  });

  it("idioma inválido cai no padrão", async () => {
    await expect(openLink("xx")).resolves.toBe("/pt-BR?view=couple&invite=invalid");
  });

  it("link inválido → invalid", async () => {
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple&invite=invalid");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("link expirado → expired", async () => {
    await createInviteRow(users.userA, TOKEN, { expiresAt: new Date("2026-11-13T00:00:00Z") });
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple&invite=expired");
  });

  it("o próprio link → own", async () => {
    await createInviteRow(users.userB, TOKEN);
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple&invite=own");
  });

  it("já em casal → already-paired", async () => {
    await createCoupleRows(users.userB, userC);
    await createInviteRow(users.userA, TOKEN);
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple&invite=already-paired");
  });

  it("quem convidou já em casal → inviter-paired", async () => {
    await createInviteRow(users.userA, TOKEN);
    await createCoupleRows(users.userA, userC);
    await expect(openLink("pt-BR")).resolves.toBe("/pt-BR?view=couple&invite=inviter-paired");
  });

  it("sem sessão → login com o convite como destino", async () => {
    mockAuthenticatedUser(null);
    await expect(openLink("pt-BR")).resolves.toBe(`/pt-BR/login?next=%2Finvite%2F${TOKEN}`);
  });
});
