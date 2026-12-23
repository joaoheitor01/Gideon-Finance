import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/authErrors";
import { emailSchema } from "@/lib/schemas";

const schema = z.object({ email: emailSchema });

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const { isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ email }) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) form.setError("email", { message: authErrorMessage(error) });
    else setSentTo(email);
  });

  const back = (
    <Link to="/auth" className="font-medium text-primary underline-offset-4 hover:underline">
      Voltar para o login
    </Link>
  );

  if (sentTo) {
    return (
      <AuthLayout title="Verifique seu e-mail" description={`Se ${sentTo} tiver uma conta, o link para criar uma nova senha chega em instantes.`}>
        <p className="text-sm">{back}</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Recuperar senha" description="Enviaremos um link para você criar uma nova senha." footer={back}>
      <Form {...form}>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="voce@email.com" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
            {isSubmitting && <Loader2 className="animate-spin" />}
            Enviar link
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
}
