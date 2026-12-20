// Created by the Lovable Auth integration and restyled for QuizLearn. Keep each
// lovable.auth call written inside its button's onClick, before any await, so
// the browser allows its popup.
import { useRouter } from "@tanstack/react-router";
import { LogOut, UserCog } from "lucide-react";
import { useState, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";

const LOCALE = "id";

type AuthOutcome = Promise<{ error: Error | null }>;

// Shows a failed sign-in, sign-up or sign-out, and reloads the route data
// after one that succeeded.
function useSettle(setError: (message: string | null) => void): (pending: AuthOutcome) => void {
  const router = useRouter();
  const settle = async (pending: AuthOutcome): Promise<void> => {
    const result = await pending;
    if (result.error !== null) {
      setError("Proses masuk tidak berhasil. Silakan coba lagi.");
      return;
    }
    setError(null);
    await router.invalidate();
  };
  return (pending) => {
    void settle(pending);
  };
}

// Login, Daftar and the separate admin login for signed-out visitors. All open
// the hosted pages, where password sign-in and "lupa password" live.
export function SignInButtons(): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const settle = useSettle(setError);
  const student = { callbackURL: "/dashboard", errorCallbackURL: "/", locale: LOCALE };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        <Button
          type="button"
          size="lg"
          onClick={() => {
            settle(lovable.auth.signIn(student));
          }}
        >
          Login
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={() => {
            settle(lovable.auth.signUp(student));
          }}
        >
          Daftar
        </Button>
      </div>
      <Button
        type="button"
        variant="link"
        className="text-muted-foreground"
        onClick={() => {
          settle(
            lovable.auth.signIn({ callbackURL: "/admin", errorCallbackURL: "/", locale: LOCALE }),
          );
        }}
      >
        Login sebagai Admin
      </Button>
      {error !== null && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

// Akun and Logout for signed-in users. Renders nothing while signed out.
export function AccountControls(): ReactElement | null {
  const { data: session } = lovable.auth.useSession();
  const [error, setError] = useState<string | null>(null);
  const settle = useSettle(setError);
  if (!session?.user) return null;

  return (
    <div className="flex items-center gap-2">
      {error !== null && (
        <p role="alert" className="hidden text-sm text-destructive sm:block">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label="Kelola akun"
        onClick={() => {
          const result = lovable.auth.openAccount({ locale: LOCALE });
          setError(result.error ? "Halaman akun tidak dapat dibuka." : null);
        }}
      >
        <UserCog />
        <span className="hidden sm:inline">Akun</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          settle(lovable.auth.signOut({ callbackURL: "/" }));
        }}
      >
        <LogOut />
        Logout
      </Button>
    </div>
  );
}
