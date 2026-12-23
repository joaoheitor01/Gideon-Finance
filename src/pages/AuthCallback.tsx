import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { FullPageLoader } from "@/components/common/Loading";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

/**
 * Volta do Google. O cliente do Supabase troca o código da URL pela sessão ao iniciar
 * e o perfil é criado por um gatilho no banco; aqui basta esperar o resultado.
 */
export default function AuthCallback() {
  const { user, loading } = useAuth();
  const failed = !loading && !user;

  useEffect(() => {
    if (failed) toast({ title: "Não foi possível entrar com o Google", description: "Tente novamente.", variant: "destructive" });
  }, [failed]);

  if (user) return <Navigate to="/" replace />;
  if (failed) return <Navigate to="/auth" replace />;
  return <FullPageLoader label="Concluindo o acesso" />;
}
