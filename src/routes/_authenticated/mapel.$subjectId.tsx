import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { PageShell, QueryState, StateMessage } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { materialsQuery, questionCount, quizMinutes, quizzesQuery, subjectsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/mapel/$subjectId")({
  head: () => ({
    meta: [
      { title: "Mata Pelajaran — QuizLearn" },
      { name: "description", content: "Materi dan kuis untuk mata pelajaran ini." },
      { property: "og:title", content: "Mata Pelajaran — QuizLearn" },
      { property: "og:description", content: "Materi dan kuis untuk mata pelajaran ini." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubjectPage,
});

function SubjectPage() {
  const { subjectId } = Route.useParams();
  const { data: session } = lovable.auth.useSession();
  const enabled = Boolean(session?.user);
  const subjects = useQuery({ ...subjectsQuery, enabled });
  const materials = useQuery({ ...materialsQuery, enabled });
  const quizzes = useQuery({ ...quizzesQuery, enabled });

  const subject = subjects.data?.find((s) => s.id === subjectId);
  const myMaterials = materials.data?.filter((m) => m.subject_id === subjectId) ?? [];
  const myQuizzes = quizzes.data?.filter((q) => q.subject_id === subjectId) ?? [];

  return (
    <PageShell>
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link to="/dashboard">
          <ArrowLeft /> Kembali
        </Link>
      </Button>
      <QueryState isPending={subjects.isPending} error={subjects.error}>
        {!subject ? (
          <StateMessage>Mata pelajaran tidak ditemukan.</StateMessage>
        ) : (
          <>
            <h1 className="mt-2 text-2xl font-bold">{subject.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subject.description}</p>

            <h2 className="mt-6 mb-3 font-semibold">Materi</h2>
            <QueryState
              isPending={materials.isPending}
              error={materials.error}
              empty={myMaterials.length === 0}
              emptyText="Belum ada materi untuk mata pelajaran ini."
            >
              <div className="grid gap-3">
                {myMaterials.map((m) => (
                  <article key={m.id} className="rounded-xl border bg-card p-4">
                    <h3 className="font-semibold">{m.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                      {m.content}
                    </p>
                  </article>
                ))}
              </div>
            </QueryState>

            <h2 className="mt-6 mb-3 font-semibold">Kuis</h2>
            <QueryState
              isPending={quizzes.isPending}
              error={quizzes.error}
              empty={myQuizzes.length === 0}
              emptyText="Belum ada kuis untuk mata pelajaran ini."
            >
              <ul className="grid gap-3">
                {myQuizzes.map((q) => (
                  <li
                    key={q.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4"
                  >
                    <div className="min-w-0">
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
          </>
        )}
      </QueryState>
    </PageShell>
  );
}
