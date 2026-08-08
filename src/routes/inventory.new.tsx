import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { VehicleForm } from "@/components/VehicleForm";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/inventory/new")({
  head: () => ({
    meta: [
      { title: "Ajouter un véhicule — Showroom DZ" },
      { name: "description", content: "Créer une fiche véhicule avec photos, prix d'achat et prix de vente." },
      { property: "og:title", content: "Ajouter un véhicule — Showroom DZ" },
      { property: "og:description", content: "Créer une fiche véhicule dans le stock de la concession." },
    ],
  }),
  component: NewVehicle,
});

function NewVehicle() {
  const { t } = useI18n();
  return (
    <AppShell>
      <h1 className="mb-4 text-lg font-semibold">{t("add_vehicle")}</h1>
      <VehicleForm />
    </AppShell>
  );
}
