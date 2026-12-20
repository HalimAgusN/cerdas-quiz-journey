import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";
import { AccountControls } from "@/integrations/auth/auth-controls";

export function AppHeader({ to = "/dashboard" }: { to?: "/dashboard" | "/admin" }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4">
        <Link to={to} aria-label="QuizLearn">
          <Logo className="text-lg" />
        </Link>
        <AccountControls />
      </div>
    </header>
  );
}

export function PageShell({
  children,
  headerTo,
}: {
  children: React.ReactNode;
  headerTo?: "/dashboard" | "/admin";
}) {
  return (
    <div className="min-h-screen bg-muted/40">
      <AppHeader {...(headerTo ? { to: headerTo } : {})} />
      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  );
}

export function StateMessage({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

// Loading / error / empty wrapper for queries shown inside a signed-in view.
export function QueryState({
  isPending,
  error,
  empty,
  emptyText,
  children,
}: {
  isPending: boolean;
  error: unknown;
  empty?: boolean;
  emptyText?: string;
  children: React.ReactNode;
}) {
  if (isPending) return <StateMessage>Memuat...</StateMessage>;
  if (error) return <StateMessage>Data gagal dimuat. Silakan muat ulang halaman.</StateMessage>;
  if (empty) return <StateMessage>{emptyText ?? "Belum ada data."}</StateMessage>;
  return <>{children}</>;
}
