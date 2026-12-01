import { jsonLdScript, localBusiness, localisedPath, pageMetadata, robotsTxt, sitemapXml } from "../implementation/server/index.ts";

// What a shop's root layout, page metadata, sitemap.xml and robots.txt routes produce for the invented Example Shop.
const site = { siteName: "Example Shop", siteAddress: "https://shop.example.com", languages: ["es", "en"], defaultLanguage: "es" };

export function homeMetadata(language: string) {
  return pageMetadata({ ...site, title: "Example Shop", description: "Lorem ipsum dolor sit amet.", path: "/", language, locales: { en: "en_GB" } });
}

export function layoutScript(): string {
  return jsonLdScript(localBusiness({
    name: "Example Shop",
    url: site.siteAddress,
    telephone: "+34 600 000 000",
    email: "hello@example.com",
    address: { city: "Madrid", country: "ES" },
    priceRange: "\u20ac\u20ac",
    openingHours: ["Tu-Fr 09:30-13:30", "Tu-Fr 16:00-19:30", "Sa 09:00-14:00"],
  }, "BikeStore"));
}

export function sitemap(): string {
  const changed = new Date("2026-03-01T00:00:00Z");
  const pages = ["/", "/services", "/services/example-category-1/example-service-1", "/gift-cards"];
  return sitemapXml(site.siteAddress, pages.map((path) => ({ path, languages: site.languages, changed })), site.defaultLanguage);
}

export function robots(): string {
  const admin = site.languages.map((language) => localisedPath("/admin", language, site.defaultLanguage));
  return robotsTxt(site.siteAddress, [...admin, "/api/"]);
}
