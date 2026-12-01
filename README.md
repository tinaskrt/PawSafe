<<<<<<< HEAD
# PawSafe — setup guide

A resident-only community animal reporting application. Next.js App Router, TypeScript, Tailwind CSS, Supabase Auth/Postgres/Storage and optional Gemini-assisted descriptions. No volunteer/admin UI or pre-publication approval. All community reports require login. Photos are optional for safety and stored in a private bucket with authenticated read access.

## Windows / VS Code
1. Extract the ZIP into a new folder, not over your old project. Open the `pawsafe` folder in VS Code. Install Node.js 22 LTS if needed.
2. Create a NEW Supabase project. In its SQL Editor, paste the entire `supabase/schema.sql` and run once. Do not run it over the old database.
   If you are updating an existing project, run this migration once to add optional contact details and allow custom animal types and conditions:
   ```sql
   alter table public.reports add column if not exists contact_info text;
   alter table public.reports drop constraint if exists reports_animal_check;
   alter table public.reports add constraint reports_animal_length_check check (char_length(animal) between 1 and 50);
   alter table public.reports add constraint reports_condition_length_check check (char_length(condition) between 1 and 100);
   ```
3. In Supabase Authentication, enable Email sign-in. Set Site URL to `http://localhost:3000` for local testing. Keep email confirmation enabled for real deployment; for local testing only you may disable it. If enabled, confirm the registration email before signing in.
4. Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`). Set the Supabase project URL and publishable/anon key from the project's Connect/API settings. Never use the service-role key in the browser. Optionally set your own Gemini API key and a model available to your account. The AI key stays server-side; manual descriptions work without it. Do not commit `.env.local`.
5. In VS Code terminal run `npm.cmd install`, then `npm.cmd run dev`. Open http://localhost:3000. If port 3000 is occupied, stop the old server or use the displayed port and update Supabase redirect settings.
6. Run `npm.cmd run typecheck` and `npm.cmd run build` before deployment. On Vercel import the project and set the same environment variables, then update Supabase Site URL to the deployed HTTPS address.

## Acceptance tests (not executed here)
- Register two separate test accounts, sign in/out, update display name.
- Create a Stray, Lost and Found report; upload a small JPG; confirm each appears in Community.
- Add an optional phone number or email to a report; verify it appears as a clickable contact on the report details page, and can be edited or removed.
- Enter custom animal types and observed conditions when creating and editing reports.
- Filter by category, animal and status; search by barangay or title.
- As account B, comment on account A's report; A receives a notification (refresh interval 30 seconds). Open notification to see report.
- As A, edit report and mark Resolved. As B, verify direct database update/delete of A's report is rejected by RLS.
- Delete a personal comment and report; confirm related comments and notifications are removed.
- Try AI Assist with configured Gemini key, then without a key; confirm manual posting works.
- Check mobile navigation and keyboard accessibility.

## Scope and limitations
The nine core features are implemented in source. Optional map, email notifications and community analytics are intentionally excluded. Pages are client-side views in a shared layout, not separate deep-linkable routes. No real-time push; notification polling is every 30 seconds. No dedicated admin interface; authorized maintainers use Supabase to moderate content. Before public launch establish an accessible support/contact channel, moderation process, abuse prevention and API rate limits, privacy policy, backups, storage cleanup, and security review. Optional report contact information is visible to signed-in community members; only share contact details you are comfortable making public. AI input is sent to Gemini; avoid personal details. Report information is community-submitted and not verified. This system does not dispatch rescue services. Do not share precise private addresses or approach unfamiliar animals. Dependency installation and live integration tests could not be completed in the generation environment; verify locally using the checklist.
=======
# PawSafe
>>>>>>> 46bb14e2c7804cb4b7314345132e4054ae4cd455
