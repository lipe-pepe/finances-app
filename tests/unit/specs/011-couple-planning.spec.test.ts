import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { parseHomeView } from "@/lib/home-view";
import { INVITE_ERRORS, inviteErrorMessageKey, isInvitePath } from "@/lib/invite-path";

// Teste unitário rastreável à spec specs/011-couple-planning/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");
const schema = read("prisma/schema.prisma");
const migration = read("prisma/migrations/20261115000000_couples/migration.sql");
const DICTIONARIES = { "pt-BR": ptBR, "en-US": enUS } as const;

function lookup(dictionary: object, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], dictionary);
}

describe("Spec 011 — US1: convidar o parceiro", () => {
  it("FR-001/FR-004: aviso, botão e confirmação da cópia nos dois idiomas", () => {
    expect(ptBR.couple.noPartner).toBe("Você ainda não tem um parceiro");
    expect(ptBR.couple.invite).toBe("Convidar parceiro");
    expect(ptBR.couple.linkCopied).toBe("Link copiado. Envie para o seu parceiro.");
    expect(enUS.couple.noPartner).toBe("You don't have a partner yet");
    expect(enUS.couple.invite).toBe("Invite partner");
  });

  it("FR-003: ?view=couple abre a aba Casal; sem casal, o resto abre Individual (feature 015)", () => {
    expect(parseHomeView("couple", false)).toBe("couple");
    expect(parseHomeView("outra", false)).toBe("individual");
  });

  it("FR-006/FR-007: um convite pendente por pessoa, válido por 7 dias, só o hash guardado", () => {
    expect(read("src/features/couple/invites.ts")).toMatch(/export const INVITE_TTL_DAYS = 7;/);
    expect(migration).toMatch(/partner_invites_one_pending_per_inviter[\s\S]*WHERE[\s\S]*'pending'/i);
    expect(schema).toMatch(/tokenHash\s+String\s+@unique/);
  });
});

describe("Spec 011 — US2: aceitar o convite", () => {
  it("FR-008: abrir o link mostra a confirmação (página só de leitura); o aceite é uma Server Action", () => {
    const folder = "src/app/[lang]/invite/[token]";
    expect(existsSync(resolve(ROOT, `${folder}/route.ts`))).toBe(false);
    expect(existsSync(resolve(ROOT, `${folder}/page.tsx`))).toBe(true);
    expect(read("src/features/couple/actions.ts")).toMatch(/export async function acceptInvite\(/);
    for (const dictionary of Object.values(DICTIONARIES)) {
      for (const key of ["title", "description", "accept", "accepting", "later", "goHome"]) {
        expect(lookup(dictionary, `couple.confirm.${key}`), key).toEqual(expect.any(String));
      }
    }
    expect(ptBR.couple.confirm.title).toBe("{name} te convidou para formar um casal");
  });

  it("FR-009: o login só volta para links de convite e mostra o aviso", () => {
    expect(isInvitePath(`/invite/${"a".repeat(43)}`)).toBe(true);
    expect(isInvitePath("https://x.com/invite/abc")).toBe(false);
    expect(ptBR.auth.inviteNotice).toContain("peça ao administrador");
    expect(enUS.auth.inviteNotice.length).toBeGreaterThan(0);
  });

  it("FR-010: as cinco recusas têm mensagem nos dois idiomas", () => {
    for (const [locale, dictionary] of Object.entries(DICTIONARIES)) {
      for (const code of INVITE_ERRORS) {
        expect(lookup(dictionary, inviteErrorMessageKey(code)), `${locale} ${code}`).toEqual(expect.any(String));
      }
    }
  });

  it("FR-011: cada usuário faz parte de no máximo um casal", () => {
    const block = schema.slice(schema.indexOf("model CoupleMember {"));
    expect(block.slice(0, block.indexOf("\n}"))).toMatch(/userId\s+String\s+@id/);
  });
});

describe("Spec 011 — US3: o casal na aba Casal", () => {
  it("FR-012: nomes do casal com {me} e {partner}", () => {
    expect(ptBR.couple.names).toBe("{me} e {partner}");
    expect(enUS.couple.names).toBe("{me} and {partner}");
  });

  it("FR-013: os dados do casal têm RLS e o parceiro só vê o necessário", () => {
    for (const table of ["couples", "couple_members", "partner_invites"]) {
      expect(migration).toMatch(new RegExp(`ALTER TABLE (public\\.)?"?${table}"? ENABLE ROW LEVEL SECURITY`, "i"));
    }
    expect(migration).toContain("profiles_select_partner");
    expect(migration).toContain("avatars_select_partner");
  });
});

describe("Spec 011 — US4: ícones das abas", () => {
  it("FR-014: coração em Casal e pessoa em Individual", () => {
    const tabs = read("src/features/home/components/home-view-tabs.tsx");
    expect(tabs).toMatch(/couple: Heart, individual: User/);
  });
});
