import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PageShell, QueryState, StateMessage } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import {
  formatTime,
  quizMinutes,
  OPTION_KEYS,
  questionsQuery,
  quizzesQuery,
  unwrap,
  type OptionKey,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/kuis/$quizId")({
  head: () => ({
    meta: [
      { title: "Kuis — QuizLearn" },
      { name: "description", content: "Kerjakan kuis pilihan ganda dan lihat nilaimu." },
      { property: "og:title", content: "Kuis — QuizLearn" },
      { property: "og:description", content: "Kerjakan kuis pilihan ganda dan lihat nilaimu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizPage,
});

type Answers = Record<string, OptionKey>;
type Outcome = { score: number; correct_count: number; total_questions: number };

function QuizPage() {
  const { quizId } = Route.useParams();
  const { data: session } = lovable.auth.useSession();
  const enabled = Boolean(session?.user);
  const queryClient = useQueryClient();
  const quizzes = useQuery({ ...quizzesQuery, enabled });
  const questions = useQuery({ ...questionsQuery(quizId), enabled });
  const quiz = quizzes.data?.find((q) => q.id === quizId);
  const list = questions.data ?? [];
  const minutes = quizMinutes(quiz?.duration_minutes ?? 0, list.length);

  const [phase, setPhase] = useState<"intro" | "run" | "done">("intro");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [deadline, setDeadline] = useState(0);
  const [left, setLeft] = useState(0);
  const [timeUp, setTimeUp] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const answersRef = useRef<Answers>({});
  answersRef.current = answers;

  const submit = useMutation({
    mutationFn: async (given: Answers) => {
      const id = unwrap(await supabase.rpc("submit_quiz", { _quiz_id: quizId, _answers: given }));
      return unwrap(
        await supabase
          .from("quiz_results")
          .select("score, correct_count, total_questions")
          .eq("id", id)
          .single(),
      );
    },
    onSuccess: (result) => {
      setOutcome(result);
      setPhase("done");
      void queryClient.invalidateQueries({ queryKey: ["results"] });
    },
  });
  const submitRef = useRef(submit.mutate);
  submitRef.current = submit.mutate;

  useEffect(() => {
    if (phase !== "run") return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        setTimeUp(true);
        submitRef.current(answersRef.current);
      }
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [phase, deadline]);

  const start = () => {
    if (!quiz) return;
    setAnswers({});
    setIndex(0);
    setTimeUp(false);
    setOutcome(null);
    submit.reset();
    setLeft(minutes * 60);
    setDeadline(Date.now() + minutes * 60 * 1000);
    setPhase("run");
  };

  const current = list[index];
  const isLast = index === list.length - 1;
  const answered = Object.keys(answers).length;

  return (
    <PageShell>
      <QueryState
        isPending={quizzes.isPending || questions.isPending}
        error={quizzes.error ?? questions.error}
      >
        {!quiz ? (
          <StateMessage>Kuis tidak ditemukan.</StateMessage>
        ) : phase === "intro" ? (
          <div className="rounded-2xl border bg-card p-6 text-center">
            <h1 className="text-2xl font-bold">{quiz.title}</h1>
            <p className="mt-2 text-muted-foreground">
              {list.length} soal pilihan ganda · waktu {minutes} menit
            </p>
            {list.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Kuis ini belum memiliki soal.</p>
            ) : (
              <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={start}>
                Mulai Kuis
              </Button>
            )}
            <div className="mt-3">
              <Button asChild variant="ghost" size="sm">
                <Link to="/dashboard">
                  <ArrowLeft /> Kembali ke Dashboard
                </Link>
              </Button>
            </div>
          </div>
        ) : phase === "done" && outcome ? (
          <div className="rounded-2xl border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              {timeUp ? "Waktu habis. " : ""}Nilai kamu
            </p>
            <p className="mt-2 text-6xl font-extrabold text-primary" data-testid="quiz-score">
              {outcome.score}
            </p>
            <p className="mt-2 text-muted-foreground">
              {outcome.correct_count} dari {outcome.total_questions} jawaban benar
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Nilai sudah tersimpan di riwayat nilaimu.
            </p>
            <div className="mt-6 grid gap-2 sm:flex sm:justify-center">
              <Button asChild>
                <Link to="/dashboard">Kembali ke Dashboard</Link>
              </Button>
              <Button variant="outline" onClick={start}>
                Ulangi Kuis
              </Button>
            </div>
          </div>
        ) : current ? (
          <div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <h1 className="truncate font-semibold">{quiz.title}</h1>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${left <= 30 ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground"}`}
                aria-label="Sisa waktu"
              >
                <Clock className="size-4" /> {formatTime(left)}
              </span>
            </div>
            <Progress value={((index + 1) / list.length) * 100} className="mt-3 h-2" />
            <p className="mt-2 text-sm text-muted-foreground">
              Soal {index + 1} dari {list.length} · {answered} terjawab
            </p>

            <div className="mt-4 rounded-2xl border bg-card p-5">
              <p className="text-lg leading-snug font-medium">{current.question_text}</p>
              <div className="mt-4 grid gap-2" role="radiogroup" aria-label="Pilihan jawaban">
                {OPTION_KEYS.map((key) => {
                  const selected = answers[current.id] === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: key }))}
                      className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border p-3 text-left transition-colors ${selected ? "border-primary bg-accent" : "hover:border-primary/50"}`}
                    >
                      <span
                        className={`inline-flex size-8 items-center justify-center rounded-full text-sm font-semibold uppercase ${selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                      >
                        {key}
                      </span>
                      <span>{current[`option_${key}`]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {submit.error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                Jawaban gagal dikirim. Silakan coba lagi.
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                disabled={index === 0 || submit.isPending}
                onClick={() => setIndex((i) => i - 1)}
              >
                Kembali
              </Button>
              {isLast ? (
                <Button disabled={submit.isPending} onClick={() => submit.mutate(answers)}>
                  {submit.isPending ? "Mengirim..." : "Selesai"}
                </Button>
              ) : (
                <Button disabled={submit.isPending} onClick={() => setIndex((i) => i + 1)}>
                  Lanjut
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </QueryState>
    </PageShell>
  );
}
