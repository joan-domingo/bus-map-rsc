export function StructuredData() {
  const baseUrl = "https://quantriga.com";

  const webApplication = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "QuanTriga.com",
    description:
      "Consulta horaris i arribades en temps real dels autobusos Moventis a diverses zones de Catalunya i Navarra, com ara Alt Penedès, Baix Penedès, Barcelona, Carrilets, Garraf, Girona / Costa Brava, Lleida, Llobregat, Maresme, Pamplona i les comarques del Vallès. El mapa interactiu mostra les parades i les línies.",
    url: baseUrl,
    applicationCategory: "TransportationApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
    },
    author: {
      "@type": "Person",
      name: "Joan Domingo",
    },
    provider: {
      "@type": "Organization",
      name: "QuanTriga.com",
      url: baseUrl,
    },
    featureList: [
      "Temps real d'arribada de busos",
      "Mapa interactiu de parades",
      "Informació de Moventis",
      "Consulta per ubicació",
    ],
    keywords:
      "bus, autobús, temps real, tiempo real, mapa busos, parada bus, Moventis, N80, C30, E3, N65, N62, X30, C18, 806, Cerdanyola del Vallès, Barcelona, Sabadell, Terrassa, Sant Cugat, Badalona, Barberà del Vallès, Castellbisbal, Alt Penedès, Baix Penedès, Carrilets, Garraf, Girona, Costa Brava, Lleida, Llobregat, Maresme, Pamplona, Vallès Occidental, Vallès Oriental",
    inLanguage: "ca",
    audience: {
      "@type": "Audience",
      audienceType: "Usuaris de transport públic",
    },
  };

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "QuanTriga.com",
    url: baseUrl,
    logo: `${baseUrl}/busIcon.svg`,
    description:
      "Aplicació web per consultar horaris i arribades en temps real dels autobusos Moventis a diverses zones de Catalunya i Navarra.",
    sameAs: ["https://github.com/joan-domingo/bus-map-rsc"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Service",
      availableLanguage: ["Catalan", "Spanish"],
    },
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "QuanTriga.com",
    url: baseUrl,
    description:
      "Consulta els horaris i les arribades en temps real dels autobusos Moventis a diverses zones de Catalunya i Navarra, inclosos el Penedès, Barcelona, Garraf, Girona / Costa Brava, Lleida, Llobregat, Maresme, Pamplona i el Vallès.",
    inLanguage: "ca",
    potentialAction: {
      "@type": "SearchAction",
      target: `${baseUrl}/linies`,
    },
  };

  const structuredDataArray = [webApplication, organization, website];

  return (
    <>
      {structuredDataArray.map((data) => (
        <script
          key={data["@type"]}
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data requires this, content is sanitized
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
