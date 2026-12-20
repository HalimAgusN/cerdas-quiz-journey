import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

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
import type { Subject } from "@/lib/queries";

import { rowClass, run, useWrite } from "./shared";

type Draft = { id: string | null; name: string; description: string };

export function SubjectsTab({ subjects }: { subjects: Subject[] }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const save = useWrite("Mata pelajaran tersimpan", () => setDraft(null));

  const submit = (d: Draft) => {
    const values = { name: d.name.trim(), description: d.description.trim() };
    save.mutate(() =>
      run(() =>
        d.id
          ? supabase.from("subjects").update(values).eq("id", d.id)
          : supabase.from("subjects").insert({ ...values, sort_order: subjects.length + 1 }),
      ),
    );
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Mata Pelajaran</h2>
        <Button size="sm" onClick={() => setDraft({ id: null, name: "", description: "" })}>
          <Plus /> Tambah
        </Button>
      </div>
      <ul className="grid gap-3">
        {subjects.map((s) => (
          <li key={s.id} className={rowClass}>
            <div className="min-w-0">
              <p className="truncate font-semibold">{s.name}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${s.name}`}
              onClick={() => setDraft({ id: s.id, name: s.name, description: s.description })}
            >
              <Pencil />
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                submit(draft);
              }}
            >
              <div className="grid gap-2">
                <Label htmlFor="subject-name">Nama</Label>
                <Input
                  id="subject-name"
                  required
                  maxLength={80}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="subject-description">Deskripsi singkat</Label>
                <Textarea
                  id="subject-description"
                  maxLength={300}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={save.isPending || draft.name.trim() === ""}>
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
