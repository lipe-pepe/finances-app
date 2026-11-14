import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleRows,
  createInviteRow,
  createProfileRow,
  createTestUsers,
  createThirdTestUser,
  pngBytes,
  resetDatabase,
  uploadAvatarObject,
  type TestUsers,
} from "../setup/db";

// RLS do casal (feature 011, T023): pela API do Supabase, com a sessão de cada usuário.

async function sessionClientFor(email: string) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error) throw error;
  return client;
}

describe("RLS do casal", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;
  const avatarPath = () => `${users.userB}/foto.png`;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleRows(users.userA, users.userB));
    await uploadAvatarObject(avatarPath(), pngBytes(), "image/png");
    await createProfileRow(users.userB, { firstName: "Bruno", avatarPath: avatarPath() });
  });

  it("membro lê o próprio casal e os dois membros", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const couples = await client.from("couples").select("id");
    expect(couples.data).toEqual([{ id: coupleId }]);
    const members = await client.from("couple_members").select("user_id");
    expect(members.data?.map((row) => row.user_id).sort()).toEqual([users.userA, users.userB].sort());
  });

  it("quem está fora do casal não lê nada", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    expect((await client.from("couples").select("id")).data).toEqual([]);
    expect((await client.from("couple_members").select("user_id")).data).toEqual([]);
    expect((await client.from("profiles").select("user_id").eq("user_id", users.userB)).data).toEqual([]);
  });

  it("ninguém grava casal, membros ou convites pela API", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    expect((await client.from("couples").insert({})).error).not.toBeNull();
    expect((await client.from("couple_members").insert({ user_id: userC, couple_id: coupleId })).error).not.toBeNull();
    expect(
      (
        await client.from("partner_invites").insert({
          inviter_id: userC,
          token_hash: "0".repeat(64),
          expires_at: new Date(Date.now() + 86_400_000).toISOString(),
        })
      ).error,
    ).not.toBeNull();
  });

  it("quem convidou lê só os próprios convites", async () => {
    await createInviteRow(userC, "c".repeat(43));
    const clientC = await sessionClientFor(TEST_USERS.c);
    expect((await clientC.from("partner_invites").select("id")).data).toHaveLength(1);
    const clientA = await sessionClientFor(TEST_USERS.a);
    expect((await clientA.from("partner_invites").select("id")).data).toEqual([]);
  });

  it("o parceiro lê o perfil e a foto do outro; quem está fora não", async () => {
    const clientA = await sessionClientFor(TEST_USERS.a);
    const profile = await clientA.from("profiles").select("first_name").eq("user_id", users.userB);
    expect(profile.data).toEqual([{ first_name: "Bruno" }]);
    const signed = await clientA.storage.from("avatars").createSignedUrl(avatarPath(), 60);
    expect(signed.error).toBeNull();

    const clientC = await sessionClientFor(TEST_USERS.c);
    const refused = await clientC.storage.from("avatars").createSignedUrl(avatarPath(), 60);
    expect(refused.data).toBeNull();
  });
});
