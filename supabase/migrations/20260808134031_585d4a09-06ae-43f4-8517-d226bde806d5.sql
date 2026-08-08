
CREATE TYPE public.app_role AS ENUM ('admin','sales_agent','accountant');
CREATE TYPE public.vehicle_status AS ENUM ('in_stock','reserved','sold','delivered');
CREATE TYPE public.deal_stage AS ENUM ('quote','deposit','contract','paid','delivered');
CREATE TYPE public.document_type AS ENUM ('devis','bon_de_commande','contrat','recu_acompte','facture');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  showroom_id text NOT NULL DEFAULT 'main',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.can_write(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','sales_agent'))
$$;

CREATE POLICY "roles_select" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "roles_admin_manage" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- first signed-up user becomes admin, others sales_agent
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)));
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN (SELECT count(*) FROM public.user_roles) = 0 THEN 'admin'::public.app_role
    ELSE COALESCE(NULLIF(NEW.raw_user_meta_data->>'role','')::public.app_role, 'sales_agent'::public.app_role) END);
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vin text NOT NULL UNIQUE,
  make text NOT NULL,
  model text NOT NULL,
  year integer NOT NULL,
  color text NOT NULL DEFAULT '',
  options text[] NOT NULL DEFAULT '{}',
  cost_price numeric(14,2) NOT NULL DEFAULT 0,
  sale_price numeric(14,2) NOT NULL DEFAULT 0,
  status public.vehicle_status NOT NULL DEFAULT 'in_stock',
  is_used boolean NOT NULL DEFAULT true,
  mileage integer NOT NULL DEFAULT 0,
  photos text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vehicles_select" ON public.vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "vehicles_insert" ON public.vehicles FOR INSERT TO authenticated WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "vehicles_update" ON public.vehicles FOR UPDATE TO authenticated USING (public.can_write(auth.uid())) WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "vehicles_delete" ON public.vehicles FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients TO authenticated;
GRANT ALL ON public.clients TO service_role;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "clients_select" ON public.clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "clients_insert" ON public.clients FOR INSERT TO authenticated WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "clients_update" ON public.clients FOR UPDATE TO authenticated USING (public.can_write(auth.uid())) WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "clients_delete" ON public.clients FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  stage public.deal_stage NOT NULL DEFAULT 'quote',
  agreed_price numeric(14,2) NOT NULL DEFAULT 0,
  cancelled boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.deals TO authenticated;
GRANT ALL ON public.deals TO service_role;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deals_select" ON public.deals FOR SELECT TO authenticated USING (true);
CREATE POLICY "deals_insert" ON public.deals FOR INSERT TO authenticated WITH CHECK (public.can_write(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "deals_update" ON public.deals FOR UPDATE TO authenticated USING (public.can_write(auth.uid())) WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "deals_delete" ON public.deals FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  amount numeric(14,2) NOT NULL,
  paid_at date NOT NULL DEFAULT current_date,
  method text NOT NULL DEFAULT 'especes',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.deposits TO authenticated;
GRANT ALL ON public.deposits TO service_role;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deposits_select" ON public.deposits FOR SELECT TO authenticated USING (true);
CREATE POLICY "deposits_insert" ON public.deposits FOR INSERT TO authenticated WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "deposits_update" ON public.deposits FOR UPDATE TO authenticated USING (public.can_write(auth.uid())) WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "deposits_delete" ON public.deposits FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  type public.document_type NOT NULL,
  number text NOT NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "documents_select" ON public.documents FOR SELECT TO authenticated USING (true);
CREATE POLICY "documents_insert" ON public.documents FOR INSERT TO authenticated WITH CHECK (public.can_write(auth.uid()));
CREATE POLICY "documents_delete" ON public.documents FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Business rules
CREATE OR REPLACE FUNCTION public.sync_vehicle_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; BEGIN
  v_id := COALESCE(NEW.vehicle_id, OLD.vehicle_id);
  IF TG_OP <> 'DELETE' AND NEW.cancelled = false THEN
    UPDATE public.vehicles SET status = CASE
      WHEN NEW.stage = 'delivered' THEN 'delivered'::public.vehicle_status
      WHEN NEW.stage IN ('contract','paid') THEN 'sold'::public.vehicle_status
      ELSE 'reserved'::public.vehicle_status END
    WHERE id = v_id;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM public.deals d WHERE d.vehicle_id = v_id AND d.cancelled = false AND d.id <> COALESCE(NEW.id, OLD.id)) THEN
      UPDATE public.vehicles SET status = 'in_stock' WHERE id = v_id;
    END IF;
  END IF;
  RETURN NULL;
END; $$;
CREATE TRIGGER deals_sync_vehicle AFTER INSERT OR UPDATE OR DELETE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.sync_vehicle_status();

CREATE OR REPLACE FUNCTION public.check_paid_stage()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total numeric; BEGIN
  IF NEW.stage IN ('paid','delivered') THEN
    SELECT COALESCE(sum(amount),0) INTO total FROM public.deposits WHERE deal_id = NEW.id;
    IF total < NEW.agreed_price THEN
      RAISE EXCEPTION 'Deposits (%) must cover the agreed price (%) before this stage', total, NEW.agreed_price;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER deals_check_paid BEFORE UPDATE ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.check_paid_stage();
