import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AuthLayout title="Página não encontrada" description="O endereço pode ter mudado ou sido digitado errado.">
      <Button asChild>
        <Link to="/">Ir para o início</Link>
      </Button>
    </AuthLayout>
  );
}
