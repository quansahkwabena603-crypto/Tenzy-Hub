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
