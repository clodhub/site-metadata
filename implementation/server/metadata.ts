import { BUSINESS_TYPES } from "./business-types.ts";
import { rawSettings } from "./settings.ts";

export type SiteMetadataSettings = { businessType: string };

export const DEFAULT_SETTINGS: SiteMetadataSettings = { businessType: "LocalBusiness" };

// A value still in its {{name}} form (the source, before installation renders it) takes the default.
const unrendered = (value: unknown) => typeof value === "string" && /^\{\{[A-Za-z][A-Za-z0-9_.-]*\}\}$/.test(value);
const TYPES = new Set(BUSINESS_TYPES);

function checkType(type: unknown): string {
  if (typeof type !== "string" || !TYPES.has(type)) throw new RangeError(`${JSON.stringify(type)} is not LocalBusiness or a schema.org type below it, such as BeautySalon or Store`);
  return type;
}

export function settingsFrom(raw: { businessType?: unknown }): SiteMetadataSettings {
  return { businessType: checkType(raw.businessType === undefined || unrendered(raw.businessType) ? DEFAULT_SETTINGS.businessType : raw.businessType) };
}

export const installedSettings = (): SiteMetadataSettings => settingsFrom(rawSettings);

export type Point = { lat: number; lng: number };
export type ShopFacts = {
  name: string;
  url: string;
  description?: string;
  telephone?: string;
  email?: string;
  address?: { street?: string; city?: string; postalCode?: string; region?: string; country: string };
  geo?: Point;
  priceRange?: string;
  openingHours: string[];
  image?: string;
  sameAs?: string[];
};

const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const PATH = /^\/[^?#\s]*$/;
const DAY = "(?:Mo|Tu|We|Th|Fr|Sa|Su)";
const TIME = "(?:[01][0-9]|2[0-4]):[0-5][0-9]";
// The schema.org openingHours text: days (Mo-Fr, Mo,We,Fr) and an optional time range.
const OPENING_HOURS = new RegExp(`^${DAY}(?:[-,]${DAY})*(?: ${TIME}-${TIME})?$`);

// Text on one line: runs of spaces and line ends become one space.
function text(value: unknown, what: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new RangeError(`${what} is text that is not blank`);
  return value.replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim();
}

function webAddress(value: unknown, what: string): URL {
  let url: URL | null = null;
  try {
    if (typeof value === "string") url = new URL(value);
  } catch {
    url = null;
  }
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) throw new RangeError(`${what} is an http or https address`);
  return url;
}

// An address as the caller wrote it, once it is known to be an http or https address.
function checkedAddress(value: unknown, what: string): string {
  webAddress(value, what);
  return value as string;
}

function checkLanguage(language: unknown, what: string): string {
  if (typeof language !== "string" || !LANGUAGE.test(language)) throw new RangeError(`${what} ${JSON.stringify(language)} is not a language code such as en or pt-BR`);
  return language;
}

function checkPath(path: unknown): string {
  if (typeof path !== "string" || !PATH.test(path)) throw new RangeError(`path ${JSON.stringify(path)} starts with / and has no query, fragment or spaces`);
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
}

// The site's address with the path added; the bare site for "/", as the source's canonical links are written.
function absolute(siteAddress: string, path: string): string {
  const url = webAddress(siteAddress, "siteAddress");
  if (url.search || url.hash) throw new RangeError("siteAddress has no query or fragment");
  const base = url.pathname.replace(/\/+$/, "");
  url.pathname = path === "/" ? base || "/" : base + path;
  return path === "/" && base === "" ? url.href.replace(/\/$/, "") : url.href;
}

// schema.org structured data for the shop, ready for jsonLdScript.
export function localBusiness(shop: ShopFacts, type: string = installedSettings().businessType): Record<string, unknown> {
  const data: Record<string, unknown> = { "@context": "https://schema.org", "@type": checkType(type), name: text(shop.name, "name"), url: checkedAddress(shop.url, "url") };
  if (shop.description !== undefined) data.description = text(shop.description, "description");
  if (shop.image !== undefined) data.image = checkedAddress(shop.image, "image");
  if (shop.telephone !== undefined) data.telephone = text(shop.telephone, "telephone");
  if (shop.email !== undefined) {
    if (typeof shop.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shop.email)) throw new RangeError("email is an email address");
    data.email = shop.email;
  }
  if (shop.address !== undefined) {
    const { street, city, postalCode, region, country } = shop.address;
    if (typeof country !== "string" || !/^[A-Z]{2}$/.test(country)) throw new RangeError("address.country is an ISO 3166 two-letter code such as ES");
    const address: Record<string, string> = { "@type": "PostalAddress" };
    if (street !== undefined) address.streetAddress = text(street, "address.street");
    if (city !== undefined) address.addressLocality = text(city, "address.city");
    if (region !== undefined) address.addressRegion = text(region, "address.region");
    if (postalCode !== undefined) address.postalCode = text(postalCode, "address.postalCode");
    address.addressCountry = country;
    data.address = address;
  }
  if (shop.geo !== undefined) {
    const { lat, lng } = shop.geo;
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) throw new RangeError("geo is a latitude from -90 to 90 and a longitude from -180 to 180");
    data.geo = { "@type": "GeoCoordinates", latitude: lat, longitude: lng };
  }
  if (shop.priceRange !== undefined) data.priceRange = text(shop.priceRange, "priceRange");
  if (!Array.isArray(shop.openingHours)) throw new RangeError("openingHours is a list of schema.org opening hours such as Mo-Fr 10:00-15:00");
  for (const hours of shop.openingHours) {
    if (typeof hours !== "string" || !OPENING_HOURS.test(hours)) throw new RangeError(`opening hours ${JSON.stringify(hours)} are not of the form Mo-Fr 10:00-15:00`);
  }
  if (shop.openingHours.length) data.openingHours = [...shop.openingHours];
  if (shop.sameAs !== undefined && shop.sameAs.length) data.sameAs = shop.sameAs.map((link) => checkedAddress(link, "sameAs"));
  return data;
}

// "as-needed" language prefixes, as next-intl routes them: the default language at the bare path, others under /<language>.
export function localisedPath(path: string, language: string, defaultLanguage: string): string {
  const clean = checkPath(path);
  checkLanguage(language, "language");
  checkLanguage(defaultLanguage, "defaultLanguage");
  if (language === defaultLanguage) return clean;
  return clean === "/" ? `/${language}` : `/${language}${clean}`;
}

export type PageInput = {
  title: string;
  description: string;
  siteName: string;
  siteAddress: string;
  path: string;
  language: string;
  languages: string[];
  defaultLanguage: string;
  image?: string;
  // Open Graph locales by language, such as { en: "en_GB" }; otherwise the language's likely region (en_US, es_ES).
  locales?: Record<string, string>;
};

export type PageMetadata = {
  title: string;
  description: string;
  alternates: { canonical: string; languages: Record<string, string> };
  openGraph: {
    title: string; description: string; type: "website"; url: string; siteName: string; locale: string; alternateLocale?: string[];
    images?: Array<{ url: string }>;
  };
  twitter: { card: "summary" | "summary_large_image"; title: string; description: string; images?: string[] };
};

function languagesOf(languages: unknown, language: string, defaultLanguage: string): string[] {
  if (!Array.isArray(languages) || languages.length === 0) throw new RangeError("languages lists the site's language codes");
  const list = languages.map((item) => checkLanguage(item, "language"));
  if (new Set(list).size !== list.length) throw new RangeError("languages lists each language once");
  if (!list.includes(language) || !list.includes(defaultLanguage)) throw new RangeError("languages includes the page's language and the default language");
  return list;
}

function openGraphLocale(language: string, locales: Record<string, string> | undefined): string {
  const given = locales?.[language];
  if (given !== undefined) {
    if (typeof given !== "string" || !/^[a-z]{2,3}_[A-Z]{2}$/.test(given)) throw new RangeError(`locale ${JSON.stringify(given)} is not of the form en_GB`);
    return given;
  }
  const locale = new Intl.Locale(language);
  const region = locale.region ?? locale.maximize().region;
  return region ? `${locale.language}_${region}` : locale.language;
}

// The metadata a Next.js generateMetadata returns for one page in one language.
export function pageMetadata(input: PageInput): PageMetadata {
  const language = checkLanguage(input.language, "language");
  const defaultLanguage = checkLanguage(input.defaultLanguage, "defaultLanguage");
  const languages = languagesOf(input.languages, language, defaultLanguage);
  const title = text(input.title, "title");
  const description = text(input.description, "description");
  const siteName = text(input.siteName, "siteName");
  const urlOf = (code: string) => absolute(input.siteAddress, localisedPath(input.path, code, defaultLanguage));
  const canonical = urlOf(language);
  const alternates: Record<string, string> = Object.fromEntries(languages.map((code) => [code, urlOf(code)]));
  alternates["x-default"] = urlOf(defaultLanguage);
  let image: string | undefined;
  if (input.image !== undefined && input.image !== "") {
    image = typeof input.image === "string" && input.image.startsWith("/") ? absolute(input.siteAddress, checkPath(input.image)) : checkedAddress(input.image, "image");
  }
  const others = languages.filter((code) => code !== language).map((code) => openGraphLocale(code, input.locales));
  return {
    title,
    description,
    alternates: { canonical, languages: alternates },
    openGraph: {
      title, description, type: "website", url: canonical, siteName, locale: openGraphLocale(language, input.locales),
      ...(others.length ? { alternateLocale: others } : {}),
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

const xml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

// A sitemap (sitemaps.org 0.9) with one <url> per page and language, each listing every language version (hreflang) and the
// default language as x-default, as search engines ask for multilingual sites.
export function sitemapXml(siteAddress: string, entries: Array<{ path: string; languages: string[]; changed?: Date }>, defaultLanguage: string): string {
  checkLanguage(defaultLanguage, "defaultLanguage");
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
  let count = 0;
  for (const entry of entries) {
    if (!Array.isArray(entry.languages) || entry.languages.length === 0) throw new RangeError(`${entry.path}: languages lists at least one language`);
    const languages = entry.languages.map((code) => checkLanguage(code, "language"));
    if (new Set(languages).size !== languages.length) throw new RangeError(`${entry.path}: each language once`);
    const urls = languages.map((code) => [code, absolute(siteAddress, localisedPath(entry.path, code, defaultLanguage))]);
    if (languages.includes(defaultLanguage) && languages.length > 1) urls.push(["x-default", absolute(siteAddress, localisedPath(entry.path, defaultLanguage, defaultLanguage))]);
    let changed: string | null = null;
    if (entry.changed !== undefined) {
      if (!(entry.changed instanceof Date) || Number.isNaN(entry.changed.getTime())) throw new RangeError(`${entry.path}: changed is a Date`);
      changed = entry.changed.toISOString().slice(0, 10);
    }
    for (const [, loc] of urls.slice(0, languages.length)) {
      if (++count > 50_000) throw new RangeError("a sitemap holds at most 50,000 addresses");
      lines.push("  <url>", `    <loc>${xml(loc)}</loc>`);
      if (changed) lines.push(`    <lastmod>${changed}</lastmod>`);
      if (languages.length > 1) for (const [code, href] of urls) lines.push(`    <xhtml:link rel="alternate" hreflang="${xml(code)}" href="${xml(href)}"/>`);
      lines.push("  </url>");
    }
  }
  lines.push("</urlset>");
  return lines.join("\n") + "\n";
}

// robots.txt (RFC 9309) for every crawler: the disallowed path prefixes (wildcards * and $ allowed), then the sitemap.
export function robotsTxt(siteAddress: string, disallow: string[]): string {
  const rules: string[] = [];
  for (const path of disallow) {
    if (typeof path !== "string" || !/^\/[^\s#]*$/.test(path)) throw new RangeError(`disallowed path ${JSON.stringify(path)} starts with / and has no spaces`);
    if (!rules.includes(path)) rules.push(path);
  }
  const lines = ["User-agent: *", ...(rules.length ? rules.map((path) => `Disallow: ${path}`) : ["Allow: /"]), "", `Sitemap: ${absolute(siteAddress, "/sitemap.xml")}`];
  return lines.join("\n") + "\n";
}

// The text for a <script type="application/ld+json"> element: JSON with <, >, & and the two line separators escaped, so no
// value can close the element or open a comment.
export function jsonLdScript(value: unknown): string {
  const json = JSON.stringify(value);
  if (typeof json !== "string") throw new RangeError("the structured data is not JSON");
  return json.replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
