import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, ShieldCheck } from "lucide-react";

import { PageShell, QueryState } from "@/components/AppHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable-client";
import {
  formatDate,
  isAdminQuery,
  materialsQuery,
  myResultsQuery,
  profileQuery,
  questionCount,
  quizMinutes,
  quizzesQuery,
  subjectsQuery,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard Siswa — QuizLearn" },
      { name: "description", content: "Mata pelajaran, materi, kuis, dan nilai kuis Anda." },
      { property: "og:title", content: "Dashboard Siswa — QuizLearn" },
      { property: "og:description", content: "Mata pelajaran, materi, kuis, dan nilai kuis Anda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data: session } = lovable.auth.useSession();
  const user = session?.user;
  const enabled = Boolean(user);
  const userId = user?.id ?? "";

  const profile = useQuery({
    ...profileQuery({ id: userId, name: user?.name ?? null, email: user?.email ?? null }),
    enabled,
  });
  const isAdmin = useQuery({ ...isAdminQuery(userId), enabled });
  const subjects = useQuery({ ...subjectsQuery, enabled });
  const materials = useQuery({ ...materialsQuery, enabled });
  const quizzes = useQuery({ ...quizzesQuery, enabled });
  const results = useQuery({ ...myResultsQuery(userId), enabled });

  const name = profile.data?.display_name || user?.name || user?.email || "Siswa";
  const subjectName = (id: string) => subjects.data?.find((s) => s.id === id)?.name ?? "";

  return (
    <PageShell>
      <section className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-soft">
        <p className="text-sm opacity-80">Selamat datang,</p>
        <h1 className="truncate text-2xl font-bold">{name}</h1>
        {isAdmin.data && (
          <Button asChild variant="secondary" size="sm" className="mt-3">
            <Link to="/admin">
              <ShieldCheck /> Dashboard Admin
            </Link>
          </Button>
        )}
      </section>

      <Tabs defaultValue="mapel" className="mt-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="mapel">Mapel</TabsTrigger>
          <TabsTrigger value="materi">Materi</TabsTrigger>
          <TabsTrigger value="kuis">Kuis</TabsTrigger>
          <TabsTrigger value="nilai">Nilai</TabsTrigger>
        </TabsList>

        <TabsContent value="mapel">
          <h2 className="mt-2 mb-3 font-semibold">Mata Pelajaran</h2>
          <QueryState
            isPending={subjects.isPending}
            error={subjects.error}
            empty={subjects.data?.length === 0}
            emptyText="Belum ada mata pelajaran."
          >
            <ul className="grid gap-3 sm:grid-cols-2">
              {subjects.data?.map((s) => (
                <li key={s.id}>
                  <Link
                    to="/mapel/$subjectId"
                    params={{ subjectId: s.id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{s.name}</p>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          </QueryState>
        </TabsContent>

        <TabsContent value="materi">
          <h2 className="mt-2 mb-3 font-semibold">Materi Pembelajaran</h2>
          <QueryState
            isPending={materials.isPending}
            error={materials.error}
            empty={materials.data?.length === 0}
            emptyText="Belum ada materi."
          >
            <Accordion type="single" collapsible className="rounded-xl border bg-card px-4">
              {materials.data?.map((m) => (
                <AccordionItem key={m.id} value={m.id}>
                  <AccordionTrigger className="text-left">
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-primary">
                        {subjectName(m.subject_id)}
                      </span>
                      <span className="block">{m.title}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="leading-relaxed whitespace-pre-line text-muted-foreground">
                    {m.content}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </QueryState>
        </TabsContent>

        <TabsContent value="kuis">
          <h2 className="mt-2 mb-3 font-semibold">Kuis yang Tersedia</h2>
          <QueryState
            isPending={quizzes.isPending}
            error={quizzes.error}
            empty={quizzes.data?.length === 0}
            emptyText="Belum ada kuis."
          >
            <ul className="grid gap-3">
              {quizzes.data?.map((q) => (
                <li
                  key={q.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary">{subjectName(q.subject_id)}</p>
                    <p className="truncate font-semibold">{q.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {questionCount(q)} soal · {quizMinutes(q.duration_minutes, questionCount(q))} menit
                    </p>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <Link to="/kuis/$quizId" params={{ quizId: q.id }}>
                      Mulai
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </QueryState>
        </TabsContent>

        <TabsContent value="nilai">
          <h2 className="mt-2 mb-3 font-semibold">Nilai Kuis</h2>
          <QueryState
            isPending={results.isPending}
            error={results.error}
            empty={results.data?.length === 0}
            emptyText="Belum ada nilai. Kerjakan kuis untuk melihat nilaimu di sini."
          >
            <ul className="grid gap-3">
              {results.data?.map((r) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary">{r.subject_name}</p>
                    <p className="truncate font-semibold">{r.quiz_title}</p>
                    <p className="text-sm text-muted-foreground">
                      {r.correct_count} dari {r.total_questions} benar · {formatDate(r.created_at)}
                    </p>
                  </div>
                  <Badge className="shrink-0 px-3 py-1 text-base">{r.score}</Badge>
                </li>
              ))}
            </ul>
          </QueryState>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
