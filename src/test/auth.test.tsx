import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Auth from "@/pages/Auth";
import SignUp from "@/pages/SignUp";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      getSession: vi.fn(async () => ({ data: { session: null } })),
      signInWithOAuth: vi.fn(async () => ({ error: null })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
    },
  },
}));

const auth = vi.mocked(supabase.auth);
const renderPage = (page: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AuthProvider>{page}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Entrar", () => {
  it("inicia o login com o Google voltando para o callback", async () => {
    renderPage(<Auth />);
    fireEvent.click(await screen.findByRole("button", { name: /google/i }));
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  });

  it("mostra o erro de credenciais em português", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials", message: "Invalid" } } as never);
    renderPage(<Auth />);
    await screen.findByLabelText("E-mail");
    fill("E-mail", "ana@email.com");
    fill("Senha", "errada");
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
  });
});

describe("Criar conta", () => {
  const fillValid = () => {
    fill("Nome completo", "Ana Souza");
    fill("E-mail", "ana@email.com");
    fill("Nascimento", "1990-01-01");
    fill("Senha", "Senha1234");
    fill("Confirmar senha", "Senha1234");
  };
  const submit = () => fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

  it("valida os campos antes de enviar", async () => {
    renderPage(<SignUp />);
    fillValid();
    fill("E-mail", "invalido");
    fill("Confirmar senha", "Outra1234");
    submit();
    expect(await screen.findByText("E-mail inválido")).toBeInTheDocument();
    expect(screen.getByText("As senhas não coincidem")).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("envia os dados do perfil e pede a confirmação do e-mail", async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null } as never);
    renderPage(<SignUp />);
    fillValid();
    submit();
    expect(await screen.findByText("Confirme seu e-mail")).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "ana@email.com",
        options: expect.objectContaining({
          data: { full_name: "Ana Souza", birth_date: "1990-01-01", gender: "prefer_not_to_say", account_type: "Pessoal" },
        }),
      }),
    );
  });

  it("avisa quando o e-mail já tem conta", async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null } as never);
    renderPage(<SignUp />);
    fillValid();
    submit();
    await waitFor(() => expect(screen.getByText("Este e-mail já está cadastrado.")).toBeInTheDocument());
  });
});
