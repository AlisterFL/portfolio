import type { NextConfig } from "next";

// Lien unique d'Idle Ski Empire (08/12/2026) : /idle-ski-empire/get et /ski envoient un iPhone ou un iPad vers l'App Store et un
// appareil Android vers Google Play, d'après l'en-tête User-Agent ; tout autre appareil voit la page public/idle-ski-empire/get.html.
const LIENS_JEU = ["/idle-ski-empire/get", "/ski"];
const APP_STORE = "https://apps.apple.com/app/id6831555717";
const GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=com.alisterflandrinck.skiresorttycoon";

const nextConfig: NextConfig = {
  async redirects() {
    return LIENS_JEU.flatMap((source) => [
      {
        source,
        has: [{ type: "header" as const, key: "user-agent", value: ".*(?:iPhone|iPad|iPod).*" }],
        destination: APP_STORE,
        permanent: false,
      },
      {
        source,
        has: [{ type: "header" as const, key: "user-agent", value: ".*Android.*" }],
        destination: GOOGLE_PLAY,
        permanent: false,
      },
    ]);
  },
  async rewrites() {
    return [
      // Politique de confidentialité d'Idle Ski Empire : page statique autonome (public/), servie sans « .html ».
      { source: "/idle-ski-empire/privacy", destination: "/idle-ski-empire/privacy.html" },
      // Page d'assistance du jeu (URL d'assistance de la fiche App Store), servie de même.
      { source: "/idle-ski-empire/support", destination: "/idle-ski-empire/support.html" },
      // Cartons ! : politique de confidentialité, conditions d'utilisation et assistance (pages statiques autonomes, 10/12/2026).
      { source: "/cartons/privacy", destination: "/cartons/privacy.html" },
      { source: "/cartons/terms", destination: "/cartons/terms.html" },
      { source: "/cartons/support", destination: "/cartons/support.html" },
      // Magma : Puzzle des Lavi (10/12/2026) : accueil, confidentialité, conditions et assistance, pages statiques de public/magma/.
      { source: "/magma", destination: "/magma/index.html" },
      { source: "/magma/privacy", destination: "/magma/privacy.html" },
      { source: "/magma/terms", destination: "/magma/terms.html" },
      { source: "/magma/support", destination: "/magma/support.html" },
      // My Island Resort (ex Idle Island Empire, adresse gardée) : politique de confidentialité, page statique autonome.
      { source: "/idle-island-empire/privacy", destination: "/idle-island-empire/privacy.html" },
      // Quai 13 (31/12/2026) : jeu de soirée, pages statiques de public/quai13/ (fabriquées par tools/en-ligne.mjs du jeu).
      { source: "/quai13", destination: "/quai13/index.html" },
      // Lien unique du jeu : la page de secours (ordinateur, appareil inconnu).
      ...LIENS_JEU.map((source) => ({ source, destination: "/idle-ski-empire/get.html" })),
    ];
  },
};

export default nextConfig;
