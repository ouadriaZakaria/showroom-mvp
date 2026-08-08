import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/clients/")({
  head: () => ({
    meta: [
      { title: "Clients — Showroom DZ" },
      { name: "description", content: "Fichier clients de la concession: contacts, source et historique d'affaires." },
      { property: "og:title", content: "Clients — Showroom DZ" },
      { property: "og:description", content: "Fichier clients et historique des affaires." },
    ],
  }),
  component: ClientsPage,
});

function ClientsPage() {
  const { t, lang } = useI18n();
  const { canWrite } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", source: "", notes: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("clients").insert({
        name: form.name.trim(),
        phone: form.phone.trim(),
        source: form.source.trim(),
        notes: form.notes.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      setForm({ name: "", phone: "", source: "", notes: "" });
      qc.invalidateQueries({ queryKey: ["clients"] });
      toast.success("OK");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []).filter((c) =>
    `${c.name} ${c.phone} ${c.source}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{t("clients")}</h1>
        {canWrite && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" /> {t("add_client")}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("add_client")}</DialogTitle>
              </DialogHeader>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  create.mutate();
                }}
              >
                <div className="space-y-1.5">
                  <Label>{t("name")}</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("phone")}</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    maxLength={30}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("source")}</Label>
                  <Input
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    maxLength={60}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("notes")}</Label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    maxLength={1000}
                  />
                </div>
                <Button type="submit" disabled={create.isPending}>
                  {t("save")}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Input
        placeholder={t("search")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="mb-4 h-9 w-full sm:w-64"
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr>
                {["name", "phone", "source", "created"].map((h) => (
                  <th key={h} className="data-cell text-start font-medium">
                    {t(h as never)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t hover:bg-secondary/40">
                  <td className="data-cell">
                    <Link to="/clients/$id" params={{ id: c.id }} className="text-primary hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className="data-cell" dir="ltr">
                    {c.phone || "—"}
                  </td>
                  <td className="data-cell">{c.source || "—"}</td>
                  <td className="data-cell text-muted-foreground">{formatDate(c.created_at, lang)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td className="data-cell text-muted-foreground" colSpan={4}>
                    {t("no_results")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
