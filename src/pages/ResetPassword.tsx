import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { FullPageLoader } from "@/components/common/Loading";
import { PasswordInput } from "@/components/common/PasswordInput";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/authErrors";
import { newPasswordSchema } from "@/lib/schemas";

const schema = z
  .object({ password: newPasswordSchema, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, { message: "As senhas não coincidem", path: ["confirmPassword"] });

export default function ResetPassword() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { isSubmitting } = form.formState;

  if (loading) return <FullPageLoader />;

  if (!user) {
    return (
      <AuthLayout title="Link inválido ou expirado" description="Peça um novo link e abra no mesmo navegador em que fez o pedido.">
        <Button asChild className="h-11 w-full">
          <Link to="/forgot-password">Pedir novo link</Link>
        </Button>
      </AuthLayout>
    );
  }

  const submit = form.handleSubmit(async ({ password }) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      form.setError("password", { message: authErrorMessage(error) });
      return;
    }
    toast({ title: "Senha alterada" });
    navigate("/", { replace: true });
  });

  return (
    <AuthLayout title="Criar nova senha" description={`Para a conta ${user.email}.`}>
      <Form {...form}>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nova senha</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" className="h-11" {...field} />
                </FormControl>
                <FormDescription>Mínimo de 8 caracteres, com uma maiúscula e um número.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirmar nova senha</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
            {isSubmitting && <Loader2 className="animate-spin" />}
            Salvar nova senha
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
}
