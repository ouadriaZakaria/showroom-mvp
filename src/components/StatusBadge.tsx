import { useI18n } from "@/lib/i18n";

const styles: Record<string, string> = {
  in_stock: "bg-accent text-accent-foreground",
  reserved: "bg-warning/15 text-warning-foreground",
  sold: "bg-primary/10 text-primary",
  delivered: "bg-success/15 text-success",
  quote: "bg-secondary text-secondary-foreground",
  deposit: "bg-warning/15 text-warning-foreground",
  contract: "bg-accent text-accent-foreground",
  paid: "bg-primary/10 text-primary",
};

export function StatusBadge({ value }: { value: string }) {
  const { t } = useI18n();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
        styles[value] ?? "bg-secondary text-secondary-foreground"
      }`}
    >
      {t(value as never)}
    </span>
  );
}
