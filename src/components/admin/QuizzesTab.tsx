import { useQuery } from "@tanstack/react-query";
import { ListChecks, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { QueryState, StateMessage } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  OPTION_KEYS,
  questionCount,
  quizMinutes,
  questionsQuery,
  unwrap,
  type OptionKey,
  type Question,
  type Quiz,
  type Subject,
} from "@/lib/queries";

import { DeleteButton, rowClass, run, SubjectSelect, useWrite } from "./shared";

type QuizDraft = { id: string | null; subject_id: string; title: string; duration: string };

export function QuizzesTab({ subjects, quizzes }: { subjects: Subject[]; quizzes: Quiz[] }) {
  const [draft, setDraft] = useState<QuizDraft | null>(null);
  const [openQuiz, setOpenQuiz] = useState<Quiz | null>(null);
  const save = useWrite("Kuis tersimpan", () => setDraft(null));
  const remove = useWrite("Kuis dihapus");
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const duration = Number(draft?.duration);
  const valid =
    draft && draft.subject_id && draft.title.trim() && Number.isInteger(duration) && duration > 0;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Kuis</h2>
        <Button
          size="sm"
          onClick={() => setDraft({ id: null, subject_id: "", title: "", duration: "10" })}
        >
          <Plus /> Tambah
        </Button>
      </div>
      {quizzes.length === 0 && <StateMessage>Belum ada kuis.</StateMessage>}
      <ul className="grid gap-3">
        {quizzes.map((q) => (
          <li key={q.id} className="rounded-xl border bg-card p-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-primary">{subjectName(q.subject_id)}</p>
              <p className="truncate font-semibold">{q.title}</p>
              <p className="text-sm text-muted-foreground">
                {questionCount(q)} soal · {quizMinutes(q.duration_minutes, questionCount(q))} menit
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpenQuiz(q)}>
                <ListChecks /> Kelola Soal
              </Button>
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${q.title}`}
                  onClick={() =>
                    setDraft({
                      id: q.id,
                      subject_id: q.subject_id,
                      title: q.title,
                      duration: String(q.duration_minutes),
                    })
                  }
                >
                  <Pencil />
                </Button>
                <DeleteButton
                  label="Hapus kuis"
                  description={`Kuis "${q.title}" beserta semua soalnya akan dihapus. Nilai siswa yang sudah tersimpan tetap ada.`}
                  onConfirm={() =>
                    remove.mutate(() => run(() => supabase.from("quizzes").delete().eq("id", q.id)))
                  }
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit Kuis" : "Buat Kuis"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const values = {
                  subject_id: draft.subject_id,
                  title: draft.title.trim(),
                  duration_minutes: duration,
                };
                save.mutate(() =>
                  run(() =>
                    draft.id
                      ? supabase.from("quizzes").update(values).eq("id", draft.id)
                      : supabase.from("quizzes").insert(values),
                  ),
                );
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="quiz-subject">Mata pelajaran</Label>
                <SubjectSelect
                  id="quiz-subject"
                  subjects={subjects}
                  value={draft.subject_id}
                  onChange={(subject_id) => setDraft({ ...draft, subject_id })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quiz-title">Judul kuis</Label>
                <Input
                  id="quiz-title"
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quiz-duration">Waktu pengerjaan (menit)</Label>
                <Input
                  id="quiz-duration"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={180}
                  required
                  value={draft.duration}
                  onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Minimal 1 menit per soal. Jika lebih pendek, waktu otomatis mengikuti jumlah soal.
                </p>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={save.isPending || !valid}>
                  Simpan
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={openQuiz !== null} onOpenChange={(open) => !open && setOpenQuiz(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="pr-6 text-left">Soal: {openQuiz?.title}</DialogTitle>
          </DialogHeader>
          {openQuiz && <QuestionsManager quizId={openQuiz.id} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

type QuestionDraft = {
  id: string | null;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct: OptionKey | "";
};

const emptyQuestion: QuestionDraft = {
  id: null,
  question_text: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct: "",
};

function QuestionsManager({ quizId }: { quizId: string }) {
  const questions = useQuery(questionsQuery(quizId));
  const keys = useQuery({
    queryKey: ["answer-keys", quizId],
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from("question_answers")
          .select("question_id, correct_option, questions!inner(quiz_id)")
          .eq("questions.quiz_id", quizId),
      );
      return new Map(rows.map((r) => [r.question_id, r.correct_option as OptionKey]));
    },
  });
  const [draft, setDraft] = useState<QuestionDraft | null>(null);
  const save = useWrite("Soal tersimpan", () => setDraft(null));
  const remove = useWrite("Soal dihapus");
  const list = questions.data ?? [];

  const edit = (q: Question) =>
    setDraft({
      id: q.id,
      question_text: q.question_text,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct: keys.data?.get(q.id) ?? "",
    });

  const valid =
    draft &&
    draft.correct !== "" &&
    draft.question_text.trim() &&
    OPTION_KEYS.every((k) => draft[`option_${k}`].trim());

  const submit = (d: QuestionDraft) => {
    if (d.correct === "") return;
    const correct = d.correct;
    const values = {
      question_text: d.question_text.trim(),
      option_a: d.option_a.trim(),
      option_b: d.option_b.trim(),
      option_c: d.option_c.trim(),
      option_d: d.option_d.trim(),
    };
    save.mutate(async () => {
      let id = d.id;
      if (id) {
        const existing = id;
        await run(() => supabase.from("questions").update(values).eq("id", existing));
      } else {
        const created = unwrap(
          await supabase
            .from("questions")
            .insert({ ...values, quiz_id: quizId, sort_order: list.length + 1 })
            .select("id")
            .single(),
        );
        id = created.id;
      }
      const questionId = id;
      await run(() =>
        supabase
          .from("question_answers")
          .upsert({ question_id: questionId, correct_option: correct }),
      );
    });
  };

  if (draft) {
    return (
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="question-text">Pertanyaan</Label>
          <Textarea
            id="question-text"
            required
            maxLength={1000}
            value={draft.question_text}
            onChange={(e) => setDraft({ ...draft, question_text: e.target.value })}
          />
        </div>
        {OPTION_KEYS.map((k) => (
          <div key={k} className="grid gap-2">
            <Label htmlFor={`option-${k}`}>Pilihan {k.toUpperCase()}</Label>
            <Input
              id={`option-${k}`}
              required
              maxLength={300}
              value={draft[`option_${k}`]}
              onChange={(e) => setDraft({ ...draft, [`option_${k}`]: e.target.value })}
            />
          </div>
        ))}
        <div className="grid gap-2">
          <Label htmlFor="question-correct">Jawaban benar</Label>
          <Select
            value={draft.correct}
            onValueChange={(value) => setDraft({ ...draft, correct: value as OptionKey })}
          >
            <SelectTrigger id="question-correct" className="w-full">
              <SelectValue placeholder="Pilih jawaban benar" />
            </SelectTrigger>
            <SelectContent>
              {OPTION_KEYS.map((k) => (
                <SelectItem key={k} value={k}>
                  Pilihan {k.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => setDraft(null)}>
            Batal
          </Button>
          <Button type="submit" disabled={save.isPending || !valid}>
            Simpan Soal
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <QueryState
      isPending={questions.isPending || keys.isPending}
      error={questions.error ?? keys.error}
    >
      <div className="grid gap-3">
        {list.length === 0 && <StateMessage>Belum ada soal.</StateMessage>}
        {list.map((q, i) => (
          <div key={q.id} className={rowClass}>
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {i + 1}. {q.question_text}
              </p>
              <p className="text-xs text-muted-foreground">
                Jawaban benar: {keys.data?.get(q.id)?.toUpperCase() ?? "belum diatur"}
              </p>
            </div>
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit soal ${i + 1}`}
                onClick={() => edit(q)}
              >
                <Pencil />
              </Button>
              <DeleteButton
                label="Hapus soal"
                description="Soal ini akan dihapus permanen."
                onConfirm={() =>
                  remove.mutate(() => run(() => supabase.from("questions").delete().eq("id", q.id)))
                }
              />
            </div>
          </div>
        ))}
        <Button onClick={() => setDraft(emptyQuestion)}>
          <Plus /> Tambah Soal
        </Button>
      </div>
    </QueryState>
  );
}
