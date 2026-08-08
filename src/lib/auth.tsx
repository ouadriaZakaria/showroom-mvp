import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "sales_agent" | "accountant";

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  role: Role | null;
  name: string;
  canWrite: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  loading: true,
  role: null,
  name: "",
  canWrite: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setLoading(false);
      if (!s) {
        setRole(null);
        setName("");
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) return;
    let active = true;
    (async () => {
      const [{ data: roles }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("profiles").select("name").eq("id", uid).maybeSingle(),
      ]);
      if (!active) return;
      const list = (roles ?? []).map((r) => r.role as Role);
      setRole(list.includes("admin") ? "admin" : (list[0] ?? null));
      setName(profile?.name ?? session.user.email ?? "");
    })();
    return () => {
      active = false;
    };
  }, [session]);

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

  return (
    <Ctx.Provider
      value={{
        session,
        loading,
        role,
        name,
        canWrite: role === "admin" || role === "sales_agent",
        signOut,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
