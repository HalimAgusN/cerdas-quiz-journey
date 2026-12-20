import { Plus } from "lucide-react";
import { useState } from "react";

import { StateMessage } from "@/components/AppHeader";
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
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Material, Subject } from "@/lib/queries";

import { DeleteButton, rowClass, run, SubjectSelect, useWrite } from "./shared";

type Draft = { subject_id: string; title: string; content: string };

export function MaterialsTab({
  subjects,
  materials,
}: {
  subjects: Subject[];
  materials: Material[];
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const save = useWrite("Materi tersimpan", () => setDraft(null));
  const remove = useWrite("Materi dihapus");
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const valid = draft && draft.subject_id && draft.title.trim() && draft.content.trim();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Materi</h2>
        <Button size="sm" onClick={() => setDraft({ subject_id: "", title: "", content: "" })}>
          <Plus /> Tambah
        </Button>
      </div>
      {materials.length === 0 && <StateMessage>Belum ada materi.</StateMessage>}
      <ul className="grid gap-3">
        {materials.map((m) => (
          <li key={m.id} className={rowClass}>
            <div className="min-w-0">
              <p className="text-xs font-medium text-primary">{subjectName(m.subject_id)}</p>
              <p className="truncate font-semibold">{m.title}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{m.content}</p>
            </div>
            <DeleteButton
              label="Hapus materi"
              description={`Materi "${m.title}" akan dihapus permanen.`}
              onConfirm={() =>
                remove.mutate(() => run(() => supabase.from("materials").delete().eq("id", m.id)))
              }
            />
          </li>
        ))}
      </ul>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Materi</DialogTitle>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(() =>
                  run(() =>
                    supabase.from("materials").insert({
                      subject_id: draft.subject_id,
                      title: draft.title.trim(),
                      content: draft.content.trim(),
                    }),
                  ),
                );
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="material-subject">Mata pelajaran</Label>
                <SubjectSelect
                  id="material-subject"
                  subjects={subjects}
                  value={draft.subject_id}
                  onChange={(subject_id) => setDraft({ ...draft, subject_id })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="material-title">Judul</Label>
                <Input
                  id="material-title"
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="material-content">Isi materi</Label>
                <Textarea
                  id="material-content"
                  required
                  rows={7}
                  maxLength={5000}
                  value={draft.content}
                  onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                />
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
    </div>
  );
}
