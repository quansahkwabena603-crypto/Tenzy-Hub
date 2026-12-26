# Tenzy-Hub
Tenzy Hub is my personal digital home for sharing my projects, knowledge, ideas, learning journey, technology, and personal growth.  Main goal: Build my own digital foundation step by step, starting simple and upgrading it over time with better design, new features, interactive tools, and additional projects.

## Technology updates

The homepage reads `technology-updates.json`. GitHub Actions refreshes it from
the RSS feeds listed in `data/technology-feeds.json` every six hours and on a
manual workflow run. To add or remove sources, edit that feed list.

To publish your own technology updates, edit `data/technology-editorial.json`
and add an item with a `title`, `summary`, `publishedAt`, and optional `url`.
Run the **Deploy static content to Pages** workflow manually to publish it
immediately; otherwise, the next scheduled refresh will include it. Updates
from feeds and your own posts are displayed together.

The **Updates** control in the header lists recent stories and marks unseen
stories for each browser. Selecting a notification jumps to its story on the
page. While the page is open, it checks for new feed data every five minutes;
feed sources themselves refresh every six hours. These are in-page
notifications, not browser push notifications.

## Installable website app

Tenzy-Hub includes a web app manifest and service worker so supported browsers
can offer an **Install Tenzy-Hub** option. On Android, use the browser menu to
install or add the site to the home screen. On iPhone, open the site in Safari,
tap Share, then choose **Add to Home Screen**. The app shell and most recently
cached updates can be available offline. This is an installable website, not
yet a separately published Google Play or Apple App Store app.

## Private project and publishing dashboard

The Supabase database schema and owner-only access rules are prepared in
[`supabase/schema.sql`](supabase/schema.sql). Follow
[`supabase/README.md`](supabase/README.md) to create your owner account and run
the schema. This sets up the database only; the website is not connected to
Supabase until the project URL and a publishable/anon key are configured.
