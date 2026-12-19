import { describe, expect, it, vi } from "vitest";
import { createFakeSender, createResendSender, type OutgoingEmail } from "@/features/closing-emails/sender";

// Feature 026 (T017): entrega pelo Resend com fetch falso; nenhum teste chama a API de verdade.

const email: OutgoingEmail = {
  to: "ana@example.com",
  subject: "Assunto",
  html: "<p>oi</p>",
  text: "oi",
  headers: { "List-Unsubscribe": "<https://x/api/unsubscribe/t>" },
  idempotencyKey: "closing/first_day/2026-11-01/u1",
};

function sender(fetchFn: typeof fetch) {
  return createResendSender({ apiKey: "chave", from: "Duplan <a@b.c>", fetchFn });
}

function response(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

describe("createResendSender", () => {
  it("manda o corpo e os cabeçalhos certos e devolve o id", async () => {
    const fetchFn = vi.fn(async () => response(200, { id: "msg-1" }));
    const result = await sender(fetchFn as unknown as typeof fetch).send(email);

    expect(result).toEqual({ ok: true, id: "msg-1" });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer chave",
      "Idempotency-Key": email.idempotencyKey,
    });
    expect(JSON.parse(init.body as string)).toEqual({
      from: "Duplan <a@b.c>",
      to: ["ana@example.com"],
      subject: "Assunto",
      html: "<p>oi</p>",
      text: "oi",
      headers: email.headers,
    });
  });

  it("422 não é para tentar de novo", async () => {
    const result = await sender((async () => response(422, { message: "invalid" })) as typeof fetch).send(email);
    expect(result).toEqual({ ok: false, error: "resend 422: invalid", retryable: false });
  });

  it.each([429, 500, 503])("%s é para tentar de novo", async (status) => {
    const result = await sender((async () => response(status, {})) as typeof fetch).send(email);
    expect(result).toMatchObject({ ok: false, retryable: true });
  });

  it("erro de rede é para tentar de novo", async () => {
    const result = await sender((async () => {
      throw new Error("connect ECONNRESET");
    }) as typeof fetch).send(email);
    expect(result).toEqual({ ok: false, error: "network: connect ECONNRESET", retryable: true });
  });

  it("a mensagem de erro não carrega o email de quem recebe", async () => {
    const withAddress = (async () =>
      response(422, { message: "The to address ana@example.com is invalid" })) as typeof fetch;
    const result = await sender(withAddress).send(email);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).not.toContain("ana@example.com");
      expect(result.error).toContain("[email]");
    }
  });
});

describe("createFakeSender", () => {
  it("guarda as mensagens e falha sob demanda", async () => {
    const fake = createFakeSender((message) =>
      message.to === "falha@example.com" ? { ok: false, error: "boom", retryable: true } : undefined,
    );
    expect(await fake.send(email)).toEqual({ ok: true, id: "fake-1" });
    expect(await fake.send({ ...email, to: "falha@example.com" })).toMatchObject({ ok: false });
    expect(fake.sent).toHaveLength(1);
  });
});
