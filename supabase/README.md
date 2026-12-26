# Supabase setup for Tenzy-Hub

This schema stores four kinds of content:

- **Product recommendations:** drafts are private; only published
  recommendations are visible to visitors. Each has an official source and
  the date it was checked; affiliate URLs are optional.
- **Posts:** private owner-only notes.
- **Projects:** private to the owner and never exposed to visitors.
- **Plans:** private to the owner at all times.

Row Level Security (RLS) is enabled on every table. The configured owner UUID
is stored in a private schema that browser clients cannot read or change.
Visitors can read published product recommendations but cannot create, edit,
or delete content. Posts, projects, and plans are owner-only. Do not add a
service-role or secret key to the website.

## Prepare the owner account

1. In the Supabase project, open **Authentication → Users** and create your
   owner account. Use an email and password only in Supabase; do not send them
   in chat or store them in this repository.
2. Find the owner's **UID** in the Users list and copy it for the next step.
   The UID is an identifier, not a password or API key.

## Create the tables and access rules

1. Open **SQL Editor** in the Supabase project and start a new query.
2. Open `schema.sql` from this folder in GitHub and copy its contents.
3. In the first `set_config` call, replace the all-zero UUID with the owner's
   UID from **Authentication → Users**. Keep the single quotes around it.
4. Run the complete SQL file. It stops with an error if the placeholder was
   not replaced. Running it again updates the configured owner and safely
   recreates the policies.
5. Confirm that `product_recommendations`, `projects`, and `plans` appear under
   **Table Editor**.

Keep public sign-ups disabled if the project does not need visitor accounts.
The owner-only database rules still apply even if other accounts exist.

This prepares the secure database only; it does not connect the live website
or create its dashboard. The next step is connecting the product list with
the Supabase project URL and a **publishable** (or legacy `anon`) key. Never
use a `service_role` or secret key in browser code.
