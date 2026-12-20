import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { PageShell, QueryState, StateMessage } from "@/components/AppHeader";
import { MaterialsTab } from "@/components/admin/MaterialsTab";
import { QuizzesTab } from "@/components/admin/QuizzesTab";
import { SubjectsTab } from "@/components/admin/SubjectsTab";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import {
  formatDate,
  isAdminQuery,
  materialsQuery,
  quizzesQuery,
  subjectsQuery,
  unwrap,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin — QuizLearn" },
      { name: "description", content: "Kelola mata pelajaran, materi, kuis, dan nilai siswa." },
      { property: "og:title", content: "Dashboard Admin — QuizLearn" },
      { property: "og:description", content: "Kelola mata pelajaran, materi, kuis, dan nilai siswa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { data: session } = lovable.auth.useSession();
  const userId = session?.user?.id ?? "";
  const isAdmin = useQuery({ ...isAdminQuery(userId), enabled: userId !== "" });

  return (
    <PageShell headerTo="/admin">
      <QueryState isPending={isAdmin.isPending} error={isAdmin.error}>
        {isAdmin.data ? (
          <AdminContent />
        ) : (
          <div className="rounded-2xl border bg-card p-6 text-center">
            <h1 className="text-xl font-bold">Akses khusus admin</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Akun ini bukan akun admin. Halaman ini hanya dapat dibuka oleh admin QuizLearn.
            </p>
            <Button asChild className="mt-4">
              <Link to="/dashboard">Ke Dashboard Siswa</Link>
            </Button>
          </div>
        )}
      </QueryState>
    </PageShell>
  );
}

const count = async (
  query: PromiseLike<{ count: number | null; error: { message: string } | null }>,
) => {
  const { count: value, error } = await query;
  if (error) throw new Error(error.message);
  return value ?? 0;
};

function AdminContent() {
  const subjects = useQuery(subjectsQuery);
  const materials = useQuery(materialsQuery);
  const quizzes = useQuery(quizzesQuery);
  const students = useQuery({
    queryKey: ["student-count"],
    queryFn: async () => {
      const [profiles, admins] = await Promise.all([
        count(supabase.from("profiles").select("id", { count: "exact", head: true })),
        count(
          supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin"),
        ),
      ]);
      return Math.max(0, profiles - admins);
    },
  });
  const results = useQuery({
    queryKey: ["results", "all"],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("quiz_results")
          .select("id, student_name, subject_name, quiz_title, score, created_at")
          .order("created_at", { ascending: false })
          .limit(500),
      ),
  });

  const stats = [
    { label: "Siswa", value: students.data },
    { label: "Mata pelajaran", value: subjects.data?.length },
    { label: "Materi", value: materials.data?.length },
    { label: "Kuis", value: quizzes.data?.length },
  ];

  return (
    <>
      <h1 className="text-2xl font-bold">Dashboard Admin</h1>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s, i) => (
          <li
            key={s.label}
            className={`rounded-xl border p-4 ${i === 0 ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            <p className="text-sm opacity-80">{i === 0 ? "Jumlah siswa" : s.label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{s.value ?? "–"}</p>
          </li>
        ))}
      </ul>

      <Tabs defaultValue="mapel" className="mt-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="mapel">Mapel</TabsTrigger>
          <TabsTrigger value="materi">Materi</TabsTrigger>
          <TabsTrigger value="kuis">Kuis</TabsTrigger>
          <TabsTrigger value="nilai">Nilai</TabsTrigger>
        </TabsList>
        <TabsContent value="mapel" className="mt-4">
          <QueryState isPending={subjects.isPending} error={subjects.error}>
            <SubjectsTab subjects={subjects.data ?? []} />
          </QueryState>
        </TabsContent>
        <TabsContent value="materi" className="mt-4">
          <QueryState
            isPending={materials.isPending || subjects.isPending}
            error={materials.error ?? subjects.error}
          >
            <MaterialsTab subjects={subjects.data ?? []} materials={materials.data ?? []} />
          </QueryState>
        </TabsContent>
        <TabsContent value="kuis" className="mt-4">
          <QueryState
            isPending={quizzes.isPending || subjects.isPending}
            error={quizzes.error ?? subjects.error}
          >
            <QuizzesTab subjects={subjects.data ?? []} quizzes={quizzes.data ?? []} />
          </QueryState>
        </TabsContent>
        <TabsContent value="nilai" className="mt-4">
          <h2 className="mb-3 font-semibold">Nilai Seluruh Siswa</h2>
          <QueryState isPending={results.isPending} error={results.error}>
            {results.data?.length === 0 ? (
              <StateMessage>Belum ada siswa yang mengerjakan kuis.</StateMessage>
            ) : (
              <div className="overflow-x-auto rounded-xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Siswa</TableHead>
                      <TableHead>Kuis</TableHead>
                      <TableHead className="text-right">Nilai</TableHead>
                      <TableHead>Waktu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.data?.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.student_name || "Siswa"}</TableCell>
                        <TableCell>
                          <span className="block text-xs text-primary">{r.subject_name}</span>
                          {r.quiz_title}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {r.score}
                        </TableCell>
                        <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                          {formatDate(r.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </QueryState>
        </TabsContent>
      </Tabs>
    </>
  );
}
