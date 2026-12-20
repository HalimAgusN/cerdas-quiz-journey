import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Subject = Tables<"subjects">;
export type Material = Tables<"materials">;
export type Quiz = Tables<"quizzes"> & { questions: { count: number }[] };
export type Question = Tables<"questions">;
export type QuizResult = Tables<"quiz_results">;
export type OptionKey = "a" | "b" | "c" | "d";
export const OPTION_KEYS: OptionKey[] = ["a", "b", "c", "d"];

type Result<T> = { data: T; error: { message: string } | null };

export function unwrap<T>(result: Result<T>): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  if (result.data == null) throw new Error("Data tidak ditemukan");
  return result.data;
}

export function questionCount(quiz: Quiz): number {
  return quiz.questions[0]?.count ?? 0;
}

// Rule: a quiz never runs shorter than 1 minute per question.
export function quizMinutes(durationMinutes: number, questionTotal: number): number {
  return Math.max(durationMinutes, questionTotal);
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export const subjectsQuery = queryOptions({
  queryKey: ["subjects"],
  queryFn: async () =>
    unwrap(await supabase.from("subjects").select("*").order("sort_order").order("name")),
});

export const materialsQuery = queryOptions({
  queryKey: ["materials"],
  queryFn: async () => unwrap(await supabase.from("materials").select("*").order("created_at")),
});

export const quizzesQuery = queryOptions({
  queryKey: ["quizzes"],
  queryFn: async () =>
    unwrap(
      await supabase.from("quizzes").select("*, questions(count)").order("created_at"),
    ) as Quiz[],
});

export const questionsQuery = (quizId: string) =>
  queryOptions({
    queryKey: ["questions", quizId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("questions")
          .select("*")
          .eq("quiz_id", quizId)
          .order("sort_order")
          .order("created_at"),
      ),
  });

export const myResultsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["results", "mine", userId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("quiz_results")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(100),
      ),
  });

export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () =>
      unwrap(await supabase.rpc("has_role", { _user_id: userId, _role: "admin" })) === true,
  });

// Makes sure the signed-in user has a profile row (sessions that predate the sign-in hook), then reads it.
export const profileQuery = (user: { id: string; name?: string | null; email?: string | null }) =>
  queryOptions({
    queryKey: ["profile", user.id],
    queryFn: async () => {
      const created = await supabase
        .from("profiles")
        .upsert(
          { user_id: user.id, display_name: user.name ?? null, email: user.email ?? null },
          { onConflict: "user_id", ignoreDuplicates: true },
        );
      if (created.error) throw new Error(created.error.message);
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, email")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
