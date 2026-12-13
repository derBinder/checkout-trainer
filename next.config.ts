import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vorgerendertes Gerüst beim Klick, Nutzerdaten streamen hinter Suspense nach.
  cacheComponents: true,
  // Aus: Das sitzungsbezogene App Shell bringt ohne Cache für Nutzerdaten nichts
  // und verdoppelt Sitzungs- und Datenabfragen je Seitenaufruf.
  partialPrefetching: false,
  // PGlite lädt seine WASM-Dateien zur Laufzeit von der Platte; gebündelt
  // durch webpack findet es sie nicht mehr.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Private App: Der Header deckt auch API, Icons und die globale Fehlerseite ab,
  // die das robots-Meta-Tag des Sprach-Layouts nicht erreicht.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
