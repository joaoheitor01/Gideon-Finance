import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, Navigate } from "react-router-dom";
import { z } from "zod";
import { PasswordInput } from "@/components/common/PasswordInput";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage } from "@/lib/authErrors";
import { emailSchema, isAdult, newPasswordSchema } from "@/lib/schemas";

const schema = z
  .object({
    fullName: z.string().trim().min(3, "O nome deve ter pelo menos 3 caracteres").max(100, "Use até 100 caracteres"),
    email: emailSchema,
    accountType: z.enum(["Pessoal", "Empresarial"]),
    birthDate: z.string().refine((date) => isAdult(date), "É preciso ter pelo menos 18 anos"),
    gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, { message: "As senhas não coincidem", path: ["confirmPassword"] });

type FormValues = z.infer<typeof schema>;

export default function SignUp() {
  const { user } = useAuth();
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      accountType: "Pessoal",
      birthDate: "",
      gender: "prefer_not_to_say",
      password: "",
      confirmPassword: "",
    },
  });
  const { isSubmitting } = form.formState;

  if (user) return <Navigate to="/" replace />;

  const submit = form.handleSubmit(async (values) => {
    // O perfil é criado por um gatilho no banco a partir destes metadados.
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.fullName,
          birth_date: values.birthDate,
          gender: values.gender,
          account_type: values.accountType,
        },
        emailRedirectTo: `${window.location.origin}/auth`,
      },
    });

    if (error) {
      form.setError("email", { message: authErrorMessage(error) }, { shouldFocus: true });
      return;
    }
    // Para um e-mail já confirmado, o Supabase responde sem erro e sem identidades.
    if (data.user?.identities?.length === 0) {
      form.setError("email", { message: "Este e-mail já está cadastrado." }, { shouldFocus: true });
      return;
    }
    if (!data.session) setRegisteredEmail(values.email);
  });

  const loginLink = (
    <Link to="/auth" className="font-medium text-primary underline-offset-4 hover:underline">
      Entrar
    </Link>
  );

  if (registeredEmail) {
    return (
      <AuthLayout title="Confirme seu e-mail" description={`Enviamos um link para ${registeredEmail}. Abra-o para ativar sua conta.`}>
        <p className="text-sm">{loginLink}</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Criar conta" description="Comece a organizar seu dinheiro." footer={<>Já tem conta? {loginLink}</>}>
      <Form {...form}>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormField
            control={form.control}
            name="accountType"
            render={({ field }) => (
              <SegmentedControl
                label="Tipo de uso"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "Pessoal", label: "Pessoal" },
                  { value: "Empresarial", label: "Empresarial" },
                ]}
              />
            )}
          />
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nome completo</FormLabel>
                <FormControl>
                  <Input autoComplete="name" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="birthDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nascimento</FormLabel>
                  <FormControl>
                    <Input type="date" autoComplete="bday" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gênero</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="prefer_not_to_say">Não informar</SelectItem>
                      <SelectItem value="female">Feminino</SelectItem>
                      <SelectItem value="male">Masculino</SelectItem>
                      <SelectItem value="other">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Senha</FormLabel>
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
                <FormLabel>Confirmar senha</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isSubmitting} className="h-11 w-full">
            {isSubmitting && <Loader2 className="animate-spin" />}
            Criar conta
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
}
