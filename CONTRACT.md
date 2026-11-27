# Site metadata component

## Purpose and facilities
A shop is found through search engines and shared as links, so every page needs a title, a description, its address in each language and a preview card, and the site needs structured data that says what the business is, where it is and when it opens. This component gives them as plain values: `localBusiness` writes schema.org JSON-LD for LocalBusiness or one of the 130 schema.org types below it (`BeautySalon`, `DaySpa`, `Store`, `Restaurant` ...); `pageMetadata` returns the object a Next.js `generateMetadata` returns, with the canonical address, the address in every language and `x-default`, Open Graph and Twitter cards; `localisedPath` applies the as-needed language prefix (the default language at `/`, the others at `/<language>/...`); `sitemapXml` and `robotsTxt` write the two files crawlers ask for; `jsonLdScript` makes the structured data safe to put inside a script element.

Facilities: `site-metadata` (schema.org LocalBusiness structured data, Next.js page metadata with language alternates, sitemap.xml and robots.txt).

## User inputs
`businessType` is the schema.org type of the business (`LocalBusiness` by default; for example `BeautySalon`, `HealthAndBeautyBusiness` or `Store`). The facts (name, address, telephone, email, opening hours, price range) come from the shop's content and the opening-hours component, not from settings; `priceRange` is an argument because no setting grammar holds a currency sign.

- `businessType` (string, identifier; optional; default `LocalBusiness`)

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/site-metadata/`:

- `implementation/server/business-types.ts` -> `components/site-metadata/server/business-types.ts`
- `implementation/server/index.ts` -> `components/site-metadata/server/index.ts`
- `implementation/server/metadata.ts` -> `components/site-metadata/server/metadata.ts`
- `implementation/server/settings.ts` -> `components/site-metadata/server/settings.ts`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.5. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/site-metadata.json` defines `site-metadata` (com.clodhub/site-metadata) version 1.0.0.

## Required interfaces
None.

## Integration
The root layout calls `localBusiness(facts)` with the opening hours from opening-hours `openingHoursSpecification(schedule.hours)` and renders `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />` in the head. Each page's `generateMetadata` returns `pageMetadata({ title, description, siteName, siteAddress, path, language, languages, defaultLanguage })` with the path as written without a language prefix. `app/sitemap.xml/route.ts` answers `sitemapXml(siteAddress, pages, defaultLanguage)` as `application/xml`, and `app/robots.txt/route.ts` answers `robotsTxt(siteAddress, ["/admin", "/en/admin", "/api/"])` as `text/plain`. `siteAddress` is the site-host component's setting. Server only.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
No service or account.

## Verification
`tests/web.test.ts` checks the settings template and the business type list, the JSON-LD against the source layout's for the same facts and with every optional fact, the as-needed prefix rule, the metadata against the source layout's alternates and Open Graph locales, a deeper page, an image, a site under a path and accented paths, the sitemap with language alternates, `x-default` and escaping, robots.txt, and that hostile text cannot close the JSON-LD script element. The class suite (`classes/site-metadata-class/check.mjs`) checks the shared contract on any implementation.

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)

## Scenarios and presentation
A day spa in Madrid with Spanish at `/` and English at `/en` shows in search results with its opening hours and as a rich card when a client shares a treatment page. A clothes shop sets `businessType` to `ClothingStore`. A search engine reads `/sitemap.xml`, finds both language versions of every page and never indexes the admin pages.

## Updates and removal
Patch updates replace the files only; nothing is stored. Removing the component removes the structured data and the two files; pages keep the titles the application gives them.
