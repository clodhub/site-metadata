import assert from "node:assert/strict";
import test from "node:test";
import {
  BUSINESS_TYPES, DEFAULT_SETTINGS, installedSettings, jsonLdScript, localBusiness, localisedPath, pageMetadata, robotsTxt, settingsFrom, sitemapXml,
} from "../implementation/server/index.ts";
import { homeMetadata, layoutScript, robots, sitemap } from "../examples/consumer.ts";
import { importRendered, placeholders } from "./render.ts";

const template = new URL("../implementation/server/settings.ts", import.meta.url);
const site = "https://studio.example.com";
const page = { title: "Services", description: "What we offer.", siteName: "Example Studio", siteAddress: site, languages: ["es", "en"], defaultLanguage: "es" };

test("the settings template renders to the defaults, and businessType must be a schema.org local business type", async () => {
  assert.deepEqual(placeholders(template), ["businessType"]);
  // The default declared in authoring/spec.json collect.
  const rendered = await importRendered<{ rawSettings: Record<string, string> }>(template, { businessType: "LocalBusiness" });
  assert.deepEqual(settingsFrom(rendered.rawSettings), DEFAULT_SETTINGS);
  assert.deepEqual(installedSettings(), DEFAULT_SETTINGS);
  assert.deepEqual(settingsFrom({ businessType: "BeautySalon" }), { businessType: "BeautySalon" });
  for (const bad of ["Organization", "Place", "BeautySaloon", "beautySalon", 7]) assert.throws(() => settingsFrom({ businessType: bad }), RangeError, String(bad));
  assert.equal(BUSINESS_TYPES.length, 131);
  for (const type of ["LocalBusiness", "HealthAndBeautyBusiness", "BeautySalon", "DaySpa", "HairSalon", "NailSalon", "Store", "Restaurant"]) assert.ok(BUSINESS_TYPES.includes(type), type);
});

test("localBusiness gives the source's JSON-LD for the same facts", () => {
  const facts = {
    name: "Example Studio", url: site, telephone: "+34600000000", email: "hello@example.com", address: { country: "ES" }, priceRange: "\u20ac\u20ac",
    openingHours: ["Tu-Fr 09:30-13:30", "Tu-Fr 16:00-19:30", "Sa 09:00-14:00"],
  };
  assert.deepEqual(localBusiness(facts), {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: "Example Studio", url: site, telephone: "+34600000000",
    email: "hello@example.com", address: { "@type": "PostalAddress", addressCountry: "ES" }, priceRange: "\u20ac\u20ac", openingHours: facts.openingHours,
  });
  const full = localBusiness({
    ...facts, address: { street: "Calle Mayor 1", city: "Madrid", region: "Madrid", postalCode: "28013", country: "ES" }, geo: { lat: 40.4168, lng: -3.7038 },
    image: `${site}/images/front.jpg`, sameAs: ["https://instagram.com/examplestudio"], openingHours: ["Tu,Th 11:00-19:00", "We,Fr 08:30-16:30", "Mo-Su"],
  }, "DaySpa");
  assert.equal(full["@type"], "DaySpa");
  assert.deepEqual(full.address, { "@type": "PostalAddress", streetAddress: "Calle Mayor 1", addressLocality: "Madrid", addressRegion: "Madrid", postalCode: "28013", addressCountry: "ES" });
  assert.deepEqual(full.geo, { "@type": "GeoCoordinates", latitude: 40.4168, longitude: -3.7038 });
  assert.deepEqual(full.sameAs, ["https://instagram.com/examplestudio"]);
  assert.equal("openingHours" in localBusiness({ ...facts, openingHours: [] }), false);
  const described = localBusiness({ ...facts, name: "Example\n Studio", description: "Massages and facials\nin the old town.  ", telephone: "+34 600\n000 000" });
  assert.equal(described.name, "Example Studio");
  assert.equal(described.description, "Massages and facials in the old town.");
  assert.equal(described.telephone, "+34 600 000 000");
  assert.deepEqual(Object.keys(described).slice(0, 5), ["@context", "@type", "name", "url", "description"]);
  for (const bad of [{ type: "Organization" }, { shop: { url: "studio.example.com" } }, { shop: { address: { country: "Spain" } } }, { shop: { email: "hello" } },
    { shop: { openingHours: ["Monday 10:00-15:00"] } }, { shop: { openingHours: ["Mo-Fr 10-15"] } }, { shop: { geo: { lat: 91, lng: 0 } } }, { shop: { name: " " } },
    { shop: { telephone: "" } }, { shop: { description: "\n" } }]) {
    assert.throws(() => localBusiness({ ...facts, ...bad.shop } as never, bad.type), RangeError, JSON.stringify(bad));
  }
});

test("localisedPath puts the default language at the bare path and the others under /<language>, as next-intl's localePrefix as-needed does", () => {
  assert.equal(localisedPath("/", "es", "es"), "/");
  assert.equal(localisedPath("/", "en", "es"), "/en");
  assert.equal(localisedPath("/services/massages", "en", "es"), "/en/services/massages");
  assert.equal(localisedPath("/services/", "es", "es"), "/services");
  assert.equal(localisedPath("/gift-cards", "pt-BR", "es"), "/pt-BR/gift-cards");
  for (const bad of ["services", "/a b", "/a?b=1", "/a#top", ""]) assert.throws(() => localisedPath(bad, "en", "es"), RangeError, bad);
  assert.throws(() => localisedPath("/", "EN", "es"), RangeError);
});

test("pageMetadata gives the source layout's alternates and Open Graph locales for each language", () => {
  const spanish = homeMetadata("es");
  assert.equal(spanish.title, "Example Studio");
  assert.deepEqual(spanish.alternates, { canonical: site, languages: { es: site, en: `${site}/en`, "x-default": site } });
  assert.deepEqual(spanish.openGraph, {
    title: "Example Studio", description: "Massages and facials in the old town.", type: "website", url: site, siteName: "Example Studio", locale: "es_ES", alternateLocale: ["en_GB"],
  });
  assert.deepEqual(spanish.twitter, { card: "summary", title: "Example Studio", description: "Massages and facials in the old town." });
  const english = homeMetadata("en");
  assert.equal(english.alternates.canonical, `${site}/en`);
  assert.equal(english.openGraph.locale, "en_GB");
  assert.deepEqual(english.openGraph.alternateLocale, ["es_ES"]);
});

test("pageMetadata for a deeper page, an image, a site under a path and derived locales", () => {
  const meta = pageMetadata({ ...page, path: "/services/massages", language: "en", image: "/images/massage.jpg" });
  assert.equal(meta.alternates.canonical, `${site}/en/services/massages`);
  assert.equal(meta.alternates.languages.es, `${site}/services/massages`);
  assert.equal(meta.openGraph.locale, "en_US");
  assert.deepEqual(meta.openGraph.images, [{ url: `${site}/images/massage.jpg` }]);
  assert.deepEqual(meta.twitter, { card: "summary_large_image", title: "Services", description: "What we offer.", images: [`${site}/images/massage.jpg`] });
  const nested = pageMetadata({ ...page, siteAddress: "https://example.com/studio/", path: "/", language: "en", image: "https://cdn.example.com/a.jpg" });
  assert.equal(nested.alternates.canonical, "https://example.com/studio/en");
  assert.equal(nested.alternates.languages.es, "https://example.com/studio");
  assert.deepEqual(nested.openGraph.images, [{ url: "https://cdn.example.com/a.jpg" }]);
  const plain = pageMetadata({ ...page, path: "/", language: "es", image: "", description: "A first paragraph\nthat spans two lines." });
  assert.equal(plain.openGraph.images, undefined);
  assert.equal(plain.twitter.card, "summary");
  assert.equal(plain.description, "A first paragraph that spans two lines.");
  const accents = pageMetadata({ ...page, path: "/servicios/depilaci\u00f3n", language: "es" });
  assert.equal(accents.alternates.canonical, `${site}/servicios/depilaci%C3%B3n`);
  for (const bad of [{ languages: ["es"], language: "en" }, { languages: ["es", "es", "en"] }, { siteAddress: "studio.example.com" }, { siteAddress: "https://x.example?a=1" },
    { title: "" }, { image: "massage.jpg" }, { locales: { en: "english" } }]) {
    assert.throws(() => pageMetadata({ ...page, path: "/", language: "en", ...bad }), RangeError, JSON.stringify(bad));
  }
});

test("sitemapXml lists every language version with its alternates and x-default", () => {
  const text = sitemap();
  assert.ok(text.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'));
  assert.equal((text.match(/<url>/g) ?? []).length, 8);
  assert.equal((text.match(/<lastmod>2026-03-01<\/lastmod>/g) ?? []).length, 8);
  assert.ok(text.includes(`<loc>${site}</loc>`));
  assert.ok(text.includes(`<loc>${site}/en/services/massages/relaxing-massage</loc>`));
  assert.equal((text.match(/hreflang="x-default" href="https:\/\/studio\.example\.com\/gift-cards"/g) ?? []).length, 2);
  assert.ok(text.trimEnd().endsWith("</urlset>"));
  const single = sitemapXml(site, [{ path: "/legal", languages: ["en"] }], "es");
  assert.ok(single.includes(`<loc>${site}/en/legal</loc>`));
  assert.equal(single.includes("xhtml:link"), false);
  assert.equal(single.includes("lastmod"), false);
  assert.ok(sitemapXml(site, [{ path: "/a&b", languages: ["es", "en"] }], "es").includes(`${site}/a&amp;b`));
  assert.throws(() => sitemapXml(site, [{ path: "/", languages: [] }], "es"), RangeError);
  assert.throws(() => sitemapXml(site, [{ path: "/", languages: ["es"], changed: new Date("nonsense") }], "es"), RangeError);
});

test("robotsTxt disallows the given prefixes and names the sitemap", () => {
  assert.equal(robots(), "User-agent: *\nDisallow: /admin\nDisallow: /en/admin\nDisallow: /api/\n\nSitemap: https://studio.example.com/sitemap.xml\n");
  assert.equal(robotsTxt(site, []), "User-agent: *\nAllow: /\n\nSitemap: https://studio.example.com/sitemap.xml\n");
  assert.equal(robotsTxt("https://example.com/studio", ["/*.json$", "/*.json$"]), "User-agent: *\nDisallow: /*.json$\n\nSitemap: https://example.com/studio/sitemap.xml\n");
  for (const bad of ["admin", "/a b", "/a\nUser-agent: evil"]) assert.throws(() => robotsTxt(site, [bad]), RangeError, bad);
});

test("jsonLdScript keeps structured data from closing its script element", () => {
  const value = { name: "</script><script>alert(1)</script>", note: "a & b <!-- c --> \u2028" };
  const text = jsonLdScript(value);
  assert.equal(/[<>&\u2028\u2029]/.test(text), false);
  assert.deepEqual(JSON.parse(text), value);
  assert.ok(layoutScript().includes('"@type":"DaySpa"'));
  assert.deepEqual(JSON.parse(layoutScript()).openingHours, ["Tu-Fr 09:30-13:30", "Tu-Fr 16:00-19:30", "Sa 09:00-14:00"]);
  assert.throws(() => jsonLdScript(undefined), RangeError);
});
