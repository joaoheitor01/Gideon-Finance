import { z } from "zod";

export const emailSchema = z.string().trim().email("E-mail inválido");

export const newPasswordSchema = z
  .string()
  .min(8, "A senha deve ter pelo menos 8 caracteres")
  .regex(/[A-Z]/, "Inclua pelo menos uma letra maiúscula")
  .regex(/[0-9]/, "Inclua pelo menos um número");

export function isAdult(birthDate: string, today = new Date()): boolean {
  const [year, month, day] = birthDate.split("-").map(Number);
  if (!year || !month || !day) return false;
  return new Date(year + 18, month - 1, day) <= today;
}
