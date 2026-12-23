import type { AuthError } from "@supabase/supabase-js";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  user_already_exists: "Este e-mail já está cadastrado.",
  email_exists: "Este e-mail já está cadastrado.",
  weak_password: "Escolha uma senha mais forte.",
  same_password: "A nova senha precisa ser diferente da atual.",
  over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos.",
  over_email_send_rate_limit: "Muitos e-mails enviados. Aguarde alguns minutos.",
  signup_disabled: "Novos cadastros estão desativados no momento.",
};

/** Traduz os códigos de erro do Supabase Auth. */
export function authErrorMessage(error: Error): string {
  const code = (error as AuthError).code ?? "";
  return MESSAGES[code] ?? "Não foi possível concluir. Verifique sua conexão e tente de novo.";
}
