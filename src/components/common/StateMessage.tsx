import type { ReactNode } from "react";

interface StateMessageProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Estado vazio ou de erro dentro de um painel. */
export function StateMessage({ title, description, action }: StateMessageProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
