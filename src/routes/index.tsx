import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ClipboardCheck, Timer } from "lucide-react";
import { z } from "zod";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { AccountControls, SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";

const description =
  "QuizLearn adalah platform belajar dan kuis online: baca materi singkat, kerjakan kuis, dan lihat nilaimu.";

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "QuizLearn — Belajar dan Kuis Online" },
      { name: "description", content: description },
      { property: "og:title", content: "QuizLearn — Belajar dan Kuis Online" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: BookOpen, title: "Materi singkat", text: "8 mata pelajaran dengan materi yang mudah dipahami." },
  { icon: Timer, title: "Kuis berwaktu", text: "Soal pilihan ganda dengan penghitung waktu." },
  { icon: ClipboardCheck, title: "Nilai otomatis", text: "Hasil langsung keluar dan tersimpan di riwayat." },
];

function Index() {
  const { error, error_description } = Route.useSearch();
  const { data: session } = lovable.auth.useSession();
  const signedIn = Boolean(session?.user);

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-secondary to-background">
      <header className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4">
        <Logo className="text-xl" />
        <AccountControls />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center px-4 pt-10 pb-16 text-center sm:pt-20">
        <h1 className="max-w-xl text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
          Belajar lebih mudah, <span className="text-primary">uji pemahamanmu</span>
        </h1>
        <p className="mt-4 max-w-md text-base text-muted-foreground">{description}</p>

        {error && (
          <div
            role="alert"
            className="mt-6 w-full max-w-sm rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            Login tidak berhasil diselesaikan.
            {error === "access_denied" ? " Akun ini tidak diizinkan masuk." : ""}
            {error_description ? ` ${error_description}` : ""} Silakan coba lagi.
          </div>
        )}

        <div className="mt-8 flex w-full justify-center">
          {signedIn ? (
            <Button asChild size="lg" className="w-full max-w-sm">
              <Link to="/dashboard">Buka Dashboard</Link>
            </Button>
          ) : (
            <SignInButtons />
          )}
        </div>

        <ul className="mt-14 grid w-full gap-4 text-left sm:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-xl border bg-card p-5 shadow-soft">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
