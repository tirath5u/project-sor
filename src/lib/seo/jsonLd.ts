/** Builders for page JSON-LD. Values only from real page copy; no ratings, counts or endorsements. */
export function webApplicationLd(url: string, description: string, featureList: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "SOR Calculator",
    url,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description,
    author: { "@type": "Person", name: "Tirath Chhatriwala", url: "https://myproduct.life" },
    featureList,
  };
}

export function ldScript(...nodes: object[]) {
  const payload = nodes.length === 1 ? nodes[0] : { "@context": "https://schema.org", "@graph": nodes.map((n) => { const { ["@context"]: _c, ...rest } = n as Record<string, unknown>; return rest; }) };
  return { type: "application/ld+json", children: JSON.stringify(payload) };
}

export function webPageLd(url: string, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    url,
    description,
    inLanguage: "en-US",
    author: { "@type": "Person", name: "Tirath Chhatriwala", url: "https://myproduct.life" },
  };
}
