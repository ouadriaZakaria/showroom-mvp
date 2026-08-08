import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { LayoutDashboard, Car, Users, Kanban, LogOut, Languages } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

const nav = [
  { to: "/", key: "dashboard", icon: LayoutDashboard },
  { to: "/inventory", key: "inventory", icon: Car },
  { to: "/clients", key: "clients", icon: Users },
  { to: "/deals", key: "deals", icon: Kanban },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { session, loading, role, name, signOut } = useAuth();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/auth", replace: true });
  }, [loading, session, navigate]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        {t("loading")}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="no-print fixed inset-y-0 z-30 hidden w-56 flex-col border-e border-sidebar-border bg-sidebar md:flex ltr:left-0 rtl:right-0">
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            DZ
          </span>
          <span className="text-sm font-semibold">{t("app")}</span>
        </div>
        <nav className="flex-1 space-y-1 p-2">
          {nav.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <item.icon className="size-4" />
                {t(item.key)}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3 text-xs">
          <div className="truncate font-medium">{name}</div>
          <div className="text-muted-foreground">
            {role ? t(role) : ""} {role === "accountant" ? `· ${t("readonly")}` : ""}
          </div>
        </div>
      </aside>

      <div className="ltr:md:pl-56 rtl:md:pr-56">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-card/80 px-4 backdrop-blur">
          <nav className="flex gap-1 overflow-x-auto md:hidden">
            {nav.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-md px-2.5 py-1.5 text-xs ${
                    active ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                  }`}
                >
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>
          <div className="hidden text-sm font-medium md:block">{t("app")}</div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setLang(lang === "fr" ? "ar" : "fr")}>
              <Languages className="size-4" />
              {lang === "fr" ? "العربية" : "Français"}
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="size-4" />
              <span className="hidden sm:inline">{t("logout")}</span>
            </Button>
          </div>
        </header>
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
