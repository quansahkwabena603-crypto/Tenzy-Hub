# Tenzy-Hub

Tenzy-Hub is focused on useful product recommendations from legitimate
sources. Recommendations will explain what a product may help with, show
where to verify its details, and display when it was last checked. The site
does not promise income or product results.

## Product recommendations

The public site currently reads `product-recommendations.json`, which is
intentionally empty until products and sources have been reviewed. Each
published product should include its name, category, summary, why it may help,
official product URL, source name, and review date. Affiliate links are
optional and are labeled clearly when present.

The header notification control lists newly published product picks. The
search searches the product recommendations. No technology-news RSS feed is
used on the public site.

## Sharing the site

Use **Share Tenzy-Hub** to open the phone's share sheet, or copy the website
link on browsers without a share sheet. Open Graph and X/Twitter metadata help
social apps show the site name and description with the link. Product
recommendations must be published before friends can browse product resources.

## Searching the site

The site search helper accepts everyday-language queries and matches them
against published product picks and page information using local keyword and
synonym matching. It does not connect to an AI provider or send search
questions off the device. This is smart search, not an AI chat model.

## Website changes

The **What’s new** control shows a `NEW` badge for update notes the visitor has
not opened yet. Add dated, visitor-facing entries to `site-updates.json` when a
site change is published so people can see what changed.

## Installable website app

Tenzy-Hub includes a web app manifest and service worker so supported browsers
can offer an **Install Tenzy-Hub** option. On Android, use the browser menu to
install or add the site to the home screen. On iPhone, open the site in Safari,
tap Share, then choose **Add to Home Screen**. This is an installable website,
not yet a separate Google Play or Apple App Store app.

## Private dashboard foundation

[`supabase/schema.sql`](supabase/schema.sql) prepares published product picks
for public reading while keeping drafts, project work, and plans owner-only.
Follow [`supabase/README.md`](supabase/README.md) to set the owner UUID before
running the schema. This is only the database foundation; the live website is
not yet connected to Supabase and no dashboard login is available yet.

The planned website-building assistant will be private to the owner, prepare
drafts for approval, and record published changes in the public update log.
It needs owner authentication and a secure server-side AI connection. Do not
put an AI provider's secret key in this static website.
