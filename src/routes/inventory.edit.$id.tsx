import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { VehicleForm } from "@/components/VehicleForm";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/inventory/edit/$id")({
  head: () => ({
    meta: [
      { title: "Modifier le véhicule — Showroom DZ" },
      { name: "description", content: "Mettre à jour la fiche véhicule: prix, statut, options et photos." },
      { property: "og:title", content: "Modifier le véhicule — Showroom DZ" },
      { property: "og:description", content: "Mettre à jour une fiche véhicule du stock." },
    ],
  }),
  component: EditVehicle,
});

function EditVehicle() {
  const { id } = useParams({ from: "/inventory/edit/$id" });
  const { t } = useI18n();
  const { data, isLoading } = useQuery({
    queryKey: ["vehicle", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicles").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell>
      <h1 className="mb-4 text-lg font-semibold">{t("edit_vehicle")}</h1>
      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : (
        <VehicleForm
          initial={{
            id: data.id,
            vin: data.vin,
            make: data.make,
            model: data.model,
            year: data.year,
            color: data.color,
            options: data.options ?? [],
            cost_price: Number(data.cost_price),
            sale_price: Number(data.sale_price),
            mileage: data.mileage,
            is_used: data.is_used,
            photos: data.photos ?? [],
          }}
        />
      )}
    </AppShell>
  );
}
