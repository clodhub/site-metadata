# Site metadata instructions

## For the agent
Select this component for the site-metadata slot of every web shop. Set `businessType` to the most specific schema.org type that fits the shop (the recipe's business question; `LocalBusiness` when unsure). Connect the provided `site-metadata` to the application, whose layout, pages and `sitemap.xml` and `robots.txt` routes call it; pass the site-host component's `siteAddress` and the opening-hours component's schema.org hours.

- Select package `pkg:clod/com.clodhub/site-metadata` version `0.1.0`.
- Settings to configure:
  - `businessType` (string, identifier; optional; default `LocalBusiness`)
- Connect the provided `site-metadata` (com.clodhub/site-metadata 1.0.0) to the application's root layout, page metadata and `sitemap.xml` and `robots.txt` routes.
- No accounts or keys are needed.

## For the developer
Nothing to supply. List every public page in the sitemap route with the languages it exists in, and the admin and API prefixes in the robots route. Check the structured data with the Schema Markup Validator (https://validator.schema.org) and the sitemap in the search engine's webmaster tools once the site is live.

## How to check
From the component directory:

- `node --test tests/web.test.ts` (web, required-local; tools: node 26.5)
- `python3 -m clod review <digest> --store STORE --policy POLICY --trusted --allow-network` runs the packaged checks.
