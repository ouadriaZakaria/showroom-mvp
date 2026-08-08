import { createFileRoute, Link, useParams, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { VehiclePhoto } from "@/components/VehiclePhoto";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { formatDZD, formatDate, vatOnMargin } from "@/lib/format";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/inventory/$id")({
  head: () => ({
    meta: [
      { title: "Fiche véhicule — Showroom DZ" },
      { name: "description", content: "Détail du véhicule: prix, marge, TVA sur marge, options, photos et affaires." },
      { property: "og:title", content: "Fiche véhicule — Showroom DZ" },
      { property: "og:description", content: "Détail complet d'un véhicule du stock." },
    ],
  }),
  component: VehicleDetail,
});

function VehicleDetail() {
  const { id } = useParams({ from: "/inventory/$id" });
  const { t, lang } = useI18n();
  const { canWrite, role } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["vehicle-detail", id],
    queryFn: async () => {
      const [vehicle, deals] = await Promise.all([
        supabase.from("vehicles").select("*").eq("id", id).single(),
        supabase.from("deals").select("*, clients(name)").eq("vehicle_id", id).order("created_at", { ascending: false }),
      ]);
      if (vehicle.error) throw vehicle.error;
      return { vehicle: vehicle.data, deals: deals.data ?? [] };
    },
  });

  if (isLoading || !data) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </AppShell>
    );
  }

  const v = data.vehicle;
  const vat = vatOnMargin(Number(v.sale_price), Number(v.cost_price));

  async function remove() {
    const { error } = await supabase.from("vehicles").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("OK");
    navigate({ to: "/inventory" });
  }

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/inventory" className="text-xs text-muted-foreground hover:underline">
            ← {t("inventory")}
          </Link>
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            {v.make} {v.model} <span className="text-muted-foreground">{v.year}</span>
            <StatusBadge value={v.status} />
          </h1>
        </div>
        <div className="flex gap-2">
          {canWrite && (
            <Button asChild size="sm" variant="outline">
              <Link to="/inventory/edit/$id" params={{ id }}>
                {t("edit_vehicle")}
              </Link>
            </Button>
          )}
          {role === "admin" && (
            <Button size="sm" variant="ghost" onClick={remove}>
              {t("delete")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border bg-card p-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
              <Row label={t("vin")} value={<span className="font-mono text-xs">{v.vin}</span>} />
              <Row label={t("color")} value={v.color || "—"} />
              <Row label={t("mileage")} value={`${v.mileage.toLocaleString()} km`} />
              <Row label={t("cost_price")} value={formatDZD(v.cost_price, lang)} />
              <Row label={t("sale_price")} value={formatDZD(v.sale_price, lang)} />
              <Row label={t("margin")} value={formatDZD(Number(v.sale_price) - Number(v.cost_price), lang)} />
              <Row label={t("used")} value={v.is_used ? t("used") : t("new_vehicle")} />
              <Row label={t("created")} value={formatDate(v.created_at, lang)} />
            </div>
            {v.options?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {v.options.map((o: string) => (
                  <span key={o} className="rounded-full bg-secondary px-2 py-0.5 text-xs">
                    {o}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("photos")}</h2>
            <div className="flex flex-wrap gap-3">
              {(v.photos ?? []).length === 0 && <p className="text-xs text-muted-foreground">—</p>}
              {(v.photos ?? []).map((p: string) => (
                <VehiclePhoto key={p} path={p} alt={v.model} className="size-28 rounded-md border" />
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("deals")}</h2>
            {data.deals.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("no_results")}</p>
            ) : (
              <ul className="divide-y text-sm">
                {data.deals.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-2">
                    <Link to="/deals/$id" params={{ id: d.id }} className="text-primary hover:underline">
                      {(d.clients as { name: string } | null)?.name}
                    </Link>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground">
                      {formatDZD(d.agreed_price, lang)}
                      {d.cancelled ? (
                        <span className="text-destructive">{t("cancelled")}</span>
                      ) : (
                        <StatusBadge value={d.stage} />
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("vat_margin")}</h2>
            {v.is_used ? (
              <dl className="space-y-2 text-sm">
                <Row label={t("tax_base")} value={formatDZD(vat.base, lang)} />
                <Row label="TVA 19%" value={formatDZD(vat.vat, lang)} />
                <Row label={t("total_ht")} value={formatDZD(vat.totalHT, lang)} />
                <Row label={t("total_ttc")} value={<b>{formatDZD(vat.totalTTC, lang)}</b>} />
              </dl>
            ) : (
              <p className="text-xs text-muted-foreground">{t("new_vehicle")}</p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="w-full">
            {t("details")}
          </Button>
        </aside>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
