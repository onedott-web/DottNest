# DottNest — Production Domain & SEO Implementation

## Objective
Update the existing Next.js application for its official production domain, `https://dottnest.com`. Preserve the existing design, nesting functionality, Supabase database, account settings and working Google OAuth branding.

## Instructions for Codex
Inspect the repository before editing. Use the existing architecture and JavaScript/JSX conventions. Reuse existing utilities and environment variables. Do not introduce unnecessary dependencies, redesign pages, change database schemas, or run unrelated tests. Implement all applicable changes without repeatedly asking questions. Report external dashboard actions that require the owner. Never expose secrets.

## 1. Production URL
- Use `https://dottnest.com` as the canonical production origin.
- Locate hardcoded references to `dott-nest.vercel.app` across source, metadata, email links, structured data, documentation and configuration. Replace public production references; preserve intentional development and deployment references.
- Reuse the existing site URL environment variable, or introduce `NEXT_PUBLIC_SITE_URL=https://dottnest.com` if none exists. Document it in `.env.example` without secrets.
- Normalize trailing slashes and construct absolute URLs safely.
- Keep local development functional on ports 3000 and 3001.
- Configure `www.dottnest.com` to permanently redirect to the apex domain in Vercel. Retain the Vercel deployment hostname; optionally redirect public production requests from that exact hostname after confirming auth compatibility. Never redirect localhost or arbitrary preview deployments.

## 2. Next.js metadata
Use the App Router Metadata API if the project uses App Router; otherwise use the existing router's metadata mechanism. Set `metadataBase` to the production origin. Add unique titles, descriptions and self-referencing canonical URLs for public indexable pages. Do not inherit the homepage canonical on every page.

Suggested homepage title: `DottNest — Free Laser Cutting Nesting Software`

Suggested description: `Arrange letters and irregular parts efficiently for laser cutting with DottNest, a browser-based nesting tool by OneDott. Optimize material usage and export nested layouts.`

Use the free claim only while the product remains free. Verify actual supported import/export formats from the implementation before mentioning SVG, DXF or CDR. Do not advertise unsupported native CDR compatibility.

- Homepage: focus on laser cutting nesting software, material optimization and browser-based nesting.
- Help: focus on actual import, nesting, settings and export workflows.
- Other public pages: write accurate page-specific metadata.
- Workspace: index only if it has useful public content; otherwise noindex.
- Login, signup, reset password, authentication callbacks, admin and private account pages: noindex. Protect private pages with authentication and authorization; robots directives are not security controls.
- Preserve the existing favicon and brand assets. Configure appropriate Open Graph and Twitter card metadata, including a real accessible 1200×630 image, absolute URLs, image alt text and site name DottNest. Reuse existing artwork if suitable.

## 3. Sitemap and robots
- Implement or update `app/sitemap.js` and `app/robots.js` (or equivalent for the actual router). Avoid duplicate static and generated files.
- Sitemap must contain only canonical, public, indexable, successful URLs. Exclude admin, API, authentication, private pages and query-string variants. Include only existing routes. Do not fabricate last-modified dates.
- Robots should allow crawling public content and reference `https://dottnest.com/sitemap.xml`. Avoid blocking pages that must be crawled to discover noindex directives. Do not rely on robots.txt to protect sensitive routes.
- Ensure sitemap and robots endpoints return HTTP 200 and correct content types.

## 4. Structured data and on-page SEO
- Add valid JSON-LD for WebSite and SoftwareApplication on the homepage where appropriate. Use DottNest as the application name, WebApplication as the operating context (e.g. operatingSystem: Web browser), an appropriate applicationCategory, and the canonical URL. Include an Offer with price 0 only if genuinely free; use a valid currency. Do not invent reviews, ratings or usage counts.
- Identify OneDott as the publisher using verified brand details; do not invent its official domain.
- Add BreadcrumbList only where visible breadcrumbs exist.
- Maintain one descriptive primary heading per page, meaningful semantic HTML, descriptive internal links, image alt text and accessible controls.
- Make public explanatory content available in rendered HTML, not solely in client-side canvas or animations.
- Preserve current design and responsive behavior. Optimize existing images, fonts and unnecessary client JavaScript where directly relevant; do not alter nesting precision or functionality.

## 5. Authentication regression checks
Google OAuth branding already displays the DottNest name and logo according to the owner. Do not replace the working Supabase provider callback, regenerate OAuth credentials or purchase a custom auth domain.
- Inspect actual callback and password reset routes and redirectTo logic. Ensure production redirects use the official origin and local development remains supported. Validate return paths to prevent open redirects.
- Supabase dashboard (manual): Authentication → URL Configuration → Site URL = `https://dottnest.com`. Add exact production callback/reset paths identified from code. Keep necessary local and existing deployment redirects until migration is verified; avoid broad production wildcards where possible.
- Google Cloud (manual): retain existing Supabase `/auth/v1/callback` authorized redirect URI and working branding. Confirm official domain is authorized; add JavaScript origins only as required by the implementation.
- Check email templates for old hardcoded links. Preserve Supabase confirmation token variables and flows.
- Keep Supabase project URL, keys, database URLs and user records unchanged. Existing users may need to sign in again on the new origin.

## 6. Google Search Console (manual owner actions)
1. Open https://search.google.com/search-console/ and add a Domain property for `dottnest.com`.
2. Copy Google's actual TXT verification value.
3. In Hostinger DNS for dottnest.com, add TXT record at `@` with the supplied value and TTL 300 if accepted. Preserve A, CNAME, MX and other existing records.
4. Verify ownership in Search Console and retain the TXT record.
5. Submit `https://dottnest.com/sitemap.xml` under Sitemaps.
6. Inspect the homepage and key public pages; request indexing where appropriate. Monitor indexing, canonical selection, mobile usability and Core Web Vitals. Indexing and rankings are not guaranteed or immediate.
7. If the old hostname has indexed pages, ensure corresponding permanent redirects where feasible and monitor migration. Do not assume the old hostname was indexed.

## 7. Deployment and acceptance criteria
- Update the actual site URL variable in Vercel production environment and redeploy. Do not create duplicate variables unnecessarily.
- Confirm apex HTTPS works, www redirects without loops, and assets load.
- Check homepage and public page titles, descriptions, canonical tags, OG image URLs, sitemap, robots and structured data.
- Test Google login, email signup/verification, password reset, logout, existing saved settings and protected routes. Confirm successful redirects stay on the intended origin.
- Run the existing build and targeted lint/tests relevant to changed files. Do not add random tests or perform unrelated refactoring.
- Report changed files, actual routes, environment variables, external manual actions, validation results and unresolved issues. Never claim dashboard changes or indexing were completed unless verified.

## Scope assumptions
This plan assumes dottnest.com remains the primary domain. If OneDott subdomains are adopted later, update the canonical origin and repeat the migration checks. Repository contents and live dashboard settings have not been inspected for this document; derive exact routes and supported formats from the code before implementation.
