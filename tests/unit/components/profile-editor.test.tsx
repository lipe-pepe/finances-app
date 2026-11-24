import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/profile/actions", () => ({ updateProfile: vi.fn(), updateCurrency: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { updateCurrency, updateProfile } from "@/features/profile/actions";
import { CurrencySelect } from "@/features/profile/components/currency-select";
import { ProfileEditor } from "@/features/profile/components/profile-editor";
import type { ProfileView } from "@/features/profile/queries";
import { renderWithI18n } from "../../setup/i18n";

// Abre o select de cor e escolhe a opção pelo nome
async function chooseColor(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Cor" }));
  await user.click(await screen.findByRole("option", { name }));
}

const fullProfile: ProfileView = {
  firstName: "Ana",
  lastName: "Souza",
  email: "ana@teste.local",
  avatarUrl: null,
  initials: "AS",
  displayName: "Ana Souza",
  currency: "BRL",
  color: "blue",
};

const emptyProfile: ProfileView = {
  firstName: null,
  lastName: null,
  email: "novo@teste.local",
  avatarUrl: null,
  initials: "N",
  displayName: "novo@teste.local",
  currency: "BRL",
  color: "blue",
};

describe("ProfileEditor — leitura (US2)", () => {
  it("mostra nome, sobrenome, email e o botão de edição (FR-010)", () => {
    render(<ProfileEditor profile={fullProfile} />);
    expect(screen.getByRole("heading", { name: "Ana Souza" })).toBeInTheDocument();
    expect(screen.getByText("Nome").nextElementSibling).toHaveTextContent("Ana");
    expect(screen.getByText("Sobrenome").nextElementSibling).toHaveTextContent("Souza");
    expect(screen.getByText("Email").nextElementSibling).toHaveTextContent("ana@teste.local");
    expect(screen.getByRole("button", { name: "Editar perfil" })).toBeInTheDocument();
    expect(screen.getByText("AS")).toBeInTheDocument();
  });

  it("indica dados não informados e convida a completar (FR-011, US2-2)", () => {
    render(<ProfileEditor profile={emptyProfile} />);
    expect(screen.getByRole("heading", { name: "Nome não informado" })).toBeInTheDocument();
    expect(screen.getByText("Complete seu perfil adicionando seu nome.")).toBeInTheDocument();
    expect(screen.getByText("Sobrenome").nextElementSibling).toHaveTextContent("Não informado");
    expect(screen.getByText("novo@teste.local")).toBeInTheDocument();
  });
});

const mockedUpdate = vi.mocked(updateProfile);

function sentForm(): FormData {
  return mockedUpdate.mock.calls[0][0];
}

async function openEditor(
  profile: ProfileView = fullProfile,
  partner?: { color: "green"; firstName: string } | null,
) {
  const user = userEvent.setup();
  render(<ProfileEditor profile={profile} partner={partner} />);
  await user.click(screen.getByRole("button", { name: "Editar perfil" }));
  return user;
}

describe("ProfileEditor — edição de nome (US3)", () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
    mockedUpdate.mockResolvedValue({ ok: true, data: undefined });
  });

  it("mostra os campos preenchidos e o email só para leitura (FR-013/016)", async () => {
    await openEditor();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Ana");
    expect(screen.getByRole("textbox", { name: "Sobrenome" })).toHaveValue("Souza");
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(screen.getByText("ana@teste.local")).toBeInTheDocument();
    expect(screen.getByText("O email não pode ser alterado.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveFocus();
  });

  it("recusa nome vazio sem chamar o servidor (FR-015)", async () => {
    const user = await openEditor();
    await user.clear(screen.getByRole("textbox", { name: "Nome" }));
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("envia só nome e sobrenome e volta à leitura com confirmação (FR-021)", async () => {
    const user = await openEditor();
    await user.clear(screen.getByRole("textbox", { name: "Sobrenome" }));
    await user.type(screen.getByRole("textbox", { name: "Sobrenome" }), "Lima");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    const data = sentForm();
    expect(data.get("firstName")).toBe("Ana");
    expect(data.get("lastName")).toBe("Lima");
    expect(data.has("email")).toBe(false);
    expect(data.has("photo")).toBe(false);
    expect(await screen.findByRole("status")).toHaveTextContent("Perfil atualizado.");
    expect(screen.getByRole("button", { name: "Editar perfil" })).toHaveFocus();
  });

  it("mostra no campo o erro de validação do servidor", async () => {
    mockedUpdate.mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { firstName: ["Use no máximo 50 caracteres."] } },
    });
    const user = await openEditor();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Use no máximo 50 caracteres.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInTheDocument();
  });

  it("em falha de conexão mantém a edição e os valores (FR-022)", async () => {
    mockedUpdate.mockRejectedValue(new Error("rede"));
    const user = await openEditor();
    await user.type(screen.getByRole("textbox", { name: "Nome" }), "x");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Verifique sua conexão");
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Anax");
  });

  it("Cancelar descarta as alterações (FR-014)", async () => {
    const user = await openEditor();
    await user.type(screen.getByRole("textbox", { name: "Nome" }), "zzz");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("heading", { name: "Ana Souza" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Ana");
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("pede confirmação ao sair por um link com alterações não salvas (FR-023)", async () => {
    const user = userEvent.setup();
    render(
      <>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- o guarda intercepta qualquer <a> interno; o teste usa um link simples */}
        <a href="/planning">Planejamento</a>
        <ProfileEditor profile={fullProfile} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));
    await user.type(screen.getByRole("textbox", { name: "Nome" }), "x");
    await user.click(screen.getByRole("link", { name: "Planejamento" }));
    expect(await screen.findByRole("alertdialog", { name: "Descartar alterações?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Anax");
  });
});

describe("ProfileEditor — foto (US4)", () => {
  const createObjectURL = vi.fn(() => "blob:previa");
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    mockedUpdate.mockReset();
    mockedUpdate.mockResolvedValue({ ok: true, data: undefined });
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const pngFile = () => new File(["png"], "eu.png", { type: "image/png" });

  it("aceita só JPG, PNG e WebP no seletor de arquivo", async () => {
    await openEditor();
    expect(screen.getByTestId("photo-input")).toHaveAttribute(
      "accept",
      "image/jpeg,image/png,image/webp",
    );
    expect(screen.getByRole("button", { name: "Escolher foto" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover foto" })).not.toBeInTheDocument();
  });

  it("mostra a prévia e envia a foto ao salvar (FR-018)", async () => {
    const user = await openEditor();
    await user.upload(screen.getByTestId("photo-input"), pngFile());
    expect(createObjectURL).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Remover foto" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mockedUpdate).toHaveBeenCalled());
    expect(sentForm().get("photo")).toBeInstanceOf(File);
    expect(sentForm().has("removePhoto")).toBe(false);
  });

  it("recusa arquivo grande demais ou de outro formato sem prévia (FR-019)", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<ProfileEditor profile={fullProfile} />);
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));

    const big = new File([new Uint8Array(3 * 1024 * 1024)], "grande.jpg", { type: "image/jpeg" });
    await user.upload(screen.getByTestId("photo-input"), big);
    expect(screen.getByText("Use uma imagem JPG, PNG ou WebP de até 2 MB.")).toBeInTheDocument();

    await user.upload(screen.getByTestId("photo-input"), new File(["gif"], "a.gif", { type: "image/gif" }));
    expect(screen.getByText("Use uma imagem JPG, PNG ou WebP de até 2 MB.")).toBeInTheDocument();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("remove a foto atual ao salvar (US4-5)", async () => {
    const user = await openEditor({ ...fullProfile, avatarUrl: "https://exemplo.test/a.png" });
    await user.click(screen.getByRole("button", { name: "Remover foto" }));
    expect(screen.queryByRole("button", { name: "Remover foto" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mockedUpdate).toHaveBeenCalled());
    expect(sentForm().get("removePhoto")).toBe("true");
  });

  it("Cancelar descarta a prévia e libera a URL (US4-3)", async () => {
    const user = await openEditor();
    await user.upload(screen.getByTestId("photo-input"), pngFile());
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:previa");
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("trocar só a foto também ativa o aviso de alterações não salvas", async () => {
    const user = userEvent.setup();
    render(
      <>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- o guarda intercepta qualquer <a> interno; o teste usa um link simples */}
        <a href="/control">Controle</a>
        <ProfileEditor profile={fullProfile} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));
    await user.upload(screen.getByTestId("photo-input"), pngFile());
    await user.click(screen.getByRole("link", { name: "Controle" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });
});

describe("ProfileEditor — apresentação (US5)", () => {
  it("empilha no celular e põe a foto ao lado dos dados a partir de 720 px", () => {
    const { container } = render(<ProfileEditor profile={fullProfile} />);
    const card = container.querySelector('[data-slot="card"]');
    expect(card).toHaveClass("flex-col", "tablet:flex-row", "min-w-0");
  });

  it("trunca nome e email longos sem quebrar o layout (Edge Cases)", () => {
    render(<ProfileEditor profile={fullProfile} />);
    expect(screen.getByRole("heading", { name: "Ana Souza" })).toHaveClass("truncate");
    expect(screen.getByText("ana@teste.local")).toHaveClass("truncate");
  });

  it("os botões ocupam a largura toda no celular e têm 44 px de altura", async () => {
    await openEditor();
    for (const name of ["Salvar", "Cancelar", "Escolher foto"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveClass("w-full");
      expect(button.className).toMatch(/\bh-11\b/);
    }
  });
});

describe("ProfileEditor em inglês (feature 008)", () => {
  it("mostra o perfil e o modo de edição em inglês", async () => {
    const user = userEvent.setup();
    renderWithI18n(<ProfileEditor profile={emptyProfile} />, { locale: "en-US" });
    expect(screen.getByText("Name not provided")).toBeInTheDocument();
    expect(screen.getByText("Complete your profile by adding your name.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(screen.getByRole("textbox", { name: "First name" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByText("The email cannot be changed.")).toBeInTheDocument();
  });
});

describe("ProfileEditor e moeda independentes (feature 008, FR-015)", () => {
  it("trocar a moeda não sai do modo de edição nem perde o nome digitado", async () => {
    vi.mocked(updateCurrency).mockResolvedValue({ ok: true, data: { currency: "USD" } });
    const user = userEvent.setup();
    render(
      <>
        <ProfileEditor profile={fullProfile} />
        <CurrencySelect currency="BRL" />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));
    await user.type(screen.getByRole("textbox", { name: "Nome" }), "na");
    await user.click(screen.getByRole("combobox", { name: "Moeda" }));
    await user.click(await screen.findByRole("option", { name: "Dólar americano (US$)" }));
    await user.click(await screen.findByRole("button", { name: "Trocar moeda" }));
    await waitFor(() => expect(updateCurrency).toHaveBeenCalledWith("USD"));
    expect(updateProfile).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Anana");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
  });
});

describe("ProfileEditor — cor (feature 013)", () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
    mockedUpdate.mockResolvedValue({ ok: true, data: undefined });
  });

  it("no modo leitura mostra o campo Cor com o nome da cor (FR-007)", () => {
    render(<ProfileEditor profile={{ ...fullProfile, color: "green" }} />);
    expect(screen.getByText("Cor").nextElementSibling).toHaveTextContent("Verde");
    expect(screen.getByTestId("user-avatar")).toHaveClass("ring-user-green");
  });

  it("na edição a cor atual vem no select e escolher outra só muda a prévia do avatar (FR-003)", async () => {
    const user = await openEditor();
    expect(screen.getByRole("combobox", { name: "Cor" })).toHaveTextContent("Azul");
    await chooseColor(user, "Rosa");
    expect(screen.getByTestId("user-avatar")).toHaveClass("ring-user-pink");
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("Cancelar volta à cor salva (FR-004)", async () => {
    const user = await openEditor();
    await chooseColor(user, "Rosa");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByTestId("user-avatar")).toHaveClass("ring-user-blue");
    await user.click(screen.getByRole("button", { name: "Editar perfil" }));
    expect(screen.getByRole("combobox", { name: "Cor" })).toHaveTextContent("Azul");
  });

  it("Salvar envia a cor no FormData", async () => {
    const user = await openEditor();
    await chooseColor(user, "Rosa");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledTimes(1));
    expect(sentForm().get("color")).toBe("pink");
  });

  it("com parceiro, a cor dele fica indisponível com o nome; sem casal todas ficam habilitadas (US2)", async () => {
    const user = await openEditor(fullProfile, { color: "green", firstName: "Bia" });
    await user.click(screen.getByRole("combobox", { name: "Cor" }));
    const taken = await screen.findByRole("option", { name: /^Verde\s*Cor de Bia$/ });
    expect(taken).toHaveAttribute("aria-disabled", "true");
  });

  it("sem casal, as 11 opções ficam habilitadas", async () => {
    const user = await openEditor();
    await user.click(screen.getByRole("combobox", { name: "Cor" }));
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(11);
    for (const option of options) expect(option).not.toHaveAttribute("aria-disabled", "true");
  });

  it("mostra o erro de cor do servidor no campo e mantém a edição aberta", async () => {
    mockedUpdate.mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { color: ["profile.color.takenByPartner"] } },
    });
    const user = await openEditor();
    await chooseColor(user, "Rosa");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Essa cor já é do seu parceiro. Escolha outra.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInTheDocument();
  });
});
