# Source mapping

Reference revision: `219d7dc979278f850fe0efd83c5e11eee26c3217` of `george-mcintyre/totalsculpt` (the totalsculpt.com web monorepo). Paths below are relative to that repository's root.

- `implementation/server/metadata.ts` <-
  - the LocalBusiness JSON-LD and its script element: `web/apps/beauty-center/src/app/[locale]/layout.tsx:62-83`, with the opening hours of `:15-18`;
  - the page metadata (title, description, Open Graph with locale and site name, Twitter card, canonical address and language alternates): `web/apps/beauty-center/src/app/[locale]/layout.tsx:20-49`; the per-page variants: `web/apps/beauty-center/src/app/[locale]/about/page.tsx:17-29`, `services/page.tsx:14-18`, `services/[category]/page.tsx:23-29`, `services/[category]/[treatment]/page.tsx:29-37`, `privacy/page.tsx:8-16`;
  - the as-needed language prefix (the default language at `/`): `web/apps/beauty-center/src/i18n/routing.ts:3-7`.
  - Generalised: the business, its address and its addresses for each language were written into the layout; they are arguments here, with the schema.org type a setting (the source always wrote `LocalBusiness`). The canonical and alternate addresses are computed for any page and any number of languages instead of written for the home page and two languages, with `x-default` for the default language. Open Graph locales are given per language or derived from the language's likely region (the source wrote `es_ES` and `en_GB`). The Twitter card is `summary_large_image` only when there is an image.
  - Also: structured data is escaped for the script element.
  - Added, not in the source: `sitemapXml` and `robotsTxt`; the source served neither file.
  - Left behind: the texts of the source's titles and descriptions (`Meta.title` and the others in `messages/*.json`) and its telephone, email and site address.
- `implementation/server/business-types.ts`: new; LocalBusiness and the 130 types below it, read from schema.org 30.1 (`https://schema.org/version/latest/schemaorg-current-https.jsonld`).
- `implementation/server/settings.ts`: new; the settings template clod renders at install.
- `implementation/server/index.ts`: new; the entry module.
- `tests/web.test.ts`: new; compares the output with the source layout's JSON-LD and metadata for the same facts.
- `examples/consumer.ts`: new.
