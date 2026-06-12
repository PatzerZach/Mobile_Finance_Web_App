import { useEffect, useMemo, useState } from "react";

const validRoutes = new Set(["/", "/history", "/buckets", "/stats", "/settings"]);

function normalizeHash(): string {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const route = raw.startsWith("/") ? raw : `/${raw}`;
  return validRoutes.has(route) ? route : "/";
}

export function useHashRoute() {
  const [route, setRoute] = useState(normalizeHash);

  useEffect(() => {
    const handleChange = () => setRoute(normalizeHash());
    window.addEventListener("hashchange", handleChange);
    return () => window.removeEventListener("hashchange", handleChange);
  }, []);

  return useMemo(
    () => ({
      route,
      navigate(path: string) {
        window.location.hash = path;
      }
    }),
    [route]
  );
}
