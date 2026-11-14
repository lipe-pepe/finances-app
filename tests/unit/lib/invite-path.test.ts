import { describe, expect, it } from "vitest";
import {
  INVITE_ERRORS,
  INVITE_TOKEN_LENGTH,
  inviteErrorMessageKey,
  invitePath,
  isInvitePath,
  parseInviteError,
} from "@/lib/invite-path";

// Caminho do convite de parceiro (feature 011): único destino aceito no `next` do login

const TOKEN = "a".repeat(40) + "_-Z";

describe("invite-path", () => {
  it("o token tem 43 caracteres (32 bytes em base64url)", () => {
    expect(INVITE_TOKEN_LENGTH).toBe(43);
    expect(TOKEN).toHaveLength(43);
  });

  it("monta e reconhece o caminho do convite", () => {
    expect(invitePath(TOKEN)).toBe(`/invite/${TOKEN}`);
    expect(isInvitePath(`/invite/${TOKEN}`)).toBe(true);
  });

  it.each([
    `https://evil.com/invite/${TOKEN}`,
    `//evil.com/invite/${TOKEN}`,
    `/invite/${TOKEN}?x=1`,
    `/invite/../control`,
    `/invite/${TOKEN.slice(1)}`,
    `/invite/${TOKEN}a`,
    `/invite/${"a".repeat(42)}!`,
    "/control",
    "",
    undefined,
    42,
  ])("recusa %j", (value) => {
    expect(isInvitePath(value)).toBe(false);
  });
});

describe("códigos de recusa do convite", () => {
  it("aceita só os cinco códigos", () => {
    expect(parseInviteError("already-paired")).toBe("already-paired");
    expect(parseInviteError("outro")).toBeNull();
    expect(parseInviteError(["invalid"])).toBeNull();
    expect(parseInviteError(undefined)).toBeNull();
  });

  it("cada código tem a sua mensagem no dicionário", () => {
    expect(INVITE_ERRORS.map(inviteErrorMessageKey)).toEqual([
      "couple.errors.invalid",
      "couple.errors.expired",
      "couple.errors.own",
      "couple.errors.alreadyPaired",
      "couple.errors.inviterPaired",
    ]);
  });
});
