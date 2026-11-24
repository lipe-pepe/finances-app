import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_USERS,
  createCoupleRows,
  createProfileRow,
  createTestUsers,
  createThirdTestUser,
  pngBytes,
  resetDatabase,
  signInAs,
  uploadAvatarObject,
  type TestUsers,
} from "../setup/db";
import { getCouple } from "@/features/couple/queries";

// Casal do usuário para a aba Casal (feature 011, research R6, T022). Não mocka @/lib/auth: a URL
// assinada da foto do parceiro depende da sessão real (política avatars_select_partner).

describe("getCouple", () => {
  let users: TestUsers;
  let userC: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    await signInAs(TEST_USERS.a);
  });

  it("sem casal devolve null", async () => {
    await expect(getCouple(users.userA)).resolves.toBeNull();
  });

  it("devolve eu e o parceiro com nome, iniciais e foto", async () => {
    const path = `${users.userB}/foto.png`;
    await uploadAvatarObject(path, pngBytes(), "image/png");
    await createProfileRow(users.userA, { firstName: "Ana", lastName: "Lima" });
    await createProfileRow(users.userB, { firstName: "Bruno", lastName: "Reis", avatarPath: path });
    await createCoupleRows(users.userA, users.userB);

    const couple = await getCouple(users.userA);
    expect(couple?.me).toMatchObject({
      displayName: "Ana Lima",
      firstName: "Ana",
      color: "blue",
      initials: "AL",
      avatarUrl: null,
    });
    expect(couple?.partner).toMatchObject({ displayName: "Bruno Reis", firstName: "Bruno", initials: "BR" });
    expect(couple?.partner.avatarUrl).toContain("/storage/v1/object/sign/avatars/");
  });

  it("parceiro sem nome aparece pelo email", async () => {
    await createCoupleRows(users.userA, users.userB);
    const couple = await getCouple(users.userA);
    expect(couple?.partner.displayName).toBe(TEST_USERS.b);
    expect(couple?.partner.firstName).toBe(TEST_USERS.b);
    expect(couple?.me.displayName).toBe(TEST_USERS.a);
  });

  it("os dois membros veem o mesmo casal, com eu e parceiro invertidos", async () => {
    await createProfileRow(users.userA, { firstName: "Ana" });
    await createProfileRow(users.userB, { firstName: "Bruno" });
    await createCoupleRows(users.userA, users.userB);
    await signInAs(TEST_USERS.b);
    const couple = await getCouple(users.userB);
    expect(couple?.me.displayName).toBe("Bruno");
    expect(couple?.partner.displayName).toBe("Ana");
  });

  it("quem está fora do casal não vê nada", async () => {
    await createCoupleRows(users.userA, users.userB);
    await signInAs(TEST_USERS.c);
    await expect(getCouple(userC)).resolves.toBeNull();
  });
});
