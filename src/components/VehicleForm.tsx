import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { VehiclePhoto } from "@/components/VehiclePhoto";

export type VehicleValues = {
  id?: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  color: string;
  options: string[];
  cost_price: number;
  sale_price: number;
  mileage: number;
  is_used: boolean;
  photos: string[];
};

const empty: VehicleValues = {
  vin: "",
  make: "",
  model: "",
  year: new Date().getFullYear(),
  color: "",
  options: [],
  cost_price: 0,
  sale_price: 0,
  mileage: 0,
  is_used: true,
  photos: [],
};

export function VehicleForm({ initial }: { initial?: VehicleValues }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [v, setV] = useState<VehicleValues>(initial ?? empty);
  const [optionsText, setOptionsText] = useState((initial?.options ?? []).join(", "));
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof VehicleValues>(k: K, value: VehicleValues[K]) => setV((p) => ({ ...p, [k]: value }));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const paths: string[] = [];
      for (const file of Array.from(files).slice(0, 8)) {
        const path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error } = await supabase.storage.from("vehicle-photos").upload(path, file);
        if (error) throw error;
        paths.push(path);
      }
      set("photos", [...v.photos, ...paths]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload error");
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      vin: v.vin.trim().toUpperCase(),
      make: v.make.trim(),
      model: v.model.trim(),
      year: Number(v.year),
      color: v.color.trim(),
      options: optionsText
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
      cost_price: Number(v.cost_price),
      sale_price: Number(v.sale_price),
      mileage: Number(v.mileage),
      is_used: v.is_used,
      photos: v.photos,
    };
    const res = v.id
      ? await supabase.from("vehicles").update(payload).eq("id", v.id).select("id").single()
      : await supabase.from("vehicles").insert(payload).select("id").single();
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    toast.success("OK");
    navigate({ to: "/inventory/$id", params: { id: res.data.id } });
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={t("vin")}>
          <Input value={v.vin} onChange={(e) => set("vin", e.target.value)} required maxLength={32} />
        </Field>
        <Field label={t("make")}>
          <Input value={v.make} onChange={(e) => set("make", e.target.value)} required maxLength={40} />
        </Field>
        <Field label={t("model")}>
          <Input value={v.model} onChange={(e) => set("model", e.target.value)} required maxLength={60} />
        </Field>
        <Field label={t("year")}>
          <Input
            type="number"
            value={v.year}
            onChange={(e) => set("year", Number(e.target.value))}
            min={1950}
            max={2100}
          />
        </Field>
        <Field label={t("color")}>
          <Input value={v.color} onChange={(e) => set("color", e.target.value)} maxLength={30} />
        </Field>
        <Field label={t("mileage")}>
          <Input type="number" value={v.mileage} onChange={(e) => set("mileage", Number(e.target.value))} min={0} />
        </Field>
        <Field label={`${t("cost_price")} (DZD)`}>
          <Input
            type="number"
            value={v.cost_price}
            onChange={(e) => set("cost_price", Number(e.target.value))}
            min={0}
          />
        </Field>
        <Field label={`${t("sale_price")} (DZD)`}>
          <Input
            type="number"
            value={v.sale_price}
            onChange={(e) => set("sale_price", Number(e.target.value))}
            min={0}
          />
        </Field>
        <div className="flex items-center gap-3 pt-6">
          <Switch checked={v.is_used} onCheckedChange={(c) => set("is_used", c)} id="used" />
          <Label htmlFor="used">{t("used")}</Label>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label={t("options")}>
            <Textarea
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              rows={2}
              maxLength={800}
              placeholder="GPS, Cuir, Toit ouvrant"
            />
          </Field>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <Label className="text-sm">{t("photos")}</Label>
        <div className="mt-3 flex flex-wrap gap-3">
          {v.photos.map((p) => (
            <div key={p} className="relative">
              <VehiclePhoto path={p} alt={v.model} className="size-24 rounded-md border" />
              <button
                type="button"
                onClick={() => set("photos", v.photos.filter((x) => x !== p))}
                className="absolute -top-2 -end-2 grid size-5 place-items-center rounded-full bg-destructive text-xs text-destructive-foreground"
              >
                ×
              </button>
            </div>
          ))}
          <label className="grid size-24 cursor-pointer place-items-center rounded-md border border-dashed text-xs text-muted-foreground">
            + {t("upload_photos")}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {t("save")}
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate({ to: "/inventory" })}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
