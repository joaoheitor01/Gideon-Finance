import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { FullPageLoader } from "@/components/common/Loading";
import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}
