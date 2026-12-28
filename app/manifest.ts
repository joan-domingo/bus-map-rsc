import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QuanTriga.com - Temps Real Autobusos",
    short_name: "QuanTriga",
    description:
      "Consulta els horaris i les arribades en temps real dels autobusos Moventis a diverses zones de Catalunya i Navarra: Alt Penedès, Baix Penedès, Barcelona, Carrilets, Garraf, Girona / Costa Brava, Lleida, Llobregat, Maresme, Pamplona i el Vallès.",
    start_url: "/",
    display: "standalone",
    background_color: "#088b9f",
    theme_color: "#088b9f",
    icons: [
      {
        src: "/busIcon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
    categories: ["transport", "travel"],
    lang: "ca",
    dir: "ltr",
    orientation: "any",
  };
}
