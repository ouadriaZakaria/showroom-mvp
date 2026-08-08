import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useSignedUrl(path?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!path) {
      setUrl(null);
      return;
    }
    supabase.storage
      .from("vehicle-photos")
      .createSignedUrl(path, 3600)
      .then(({ data }) => {
        if (active) setUrl(data?.signedUrl ?? null);
      });
    return () => {
      active = false;
    };
  }, [path]);
  return url;
}

export function VehiclePhoto({
  path,
  alt,
  className = "",
}: {
  path?: string | null;
  alt: string;
  className?: string;
}) {
  const url = useSignedUrl(path);
  if (!url) {
    return <div className={`grid place-items-center bg-secondary text-xs text-muted-foreground ${className}`}>—</div>;
  }
  return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}
