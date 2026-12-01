# PawSafe — Setup & Cloud Deployment Guide

A resident-only community animal reporting application built with Next.js App Router, React, TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL, Storage), and Cloud Qwen AI report generation (with optional Gemini fallback). All community reports require login, and photos are stored in a private bucket with authenticated signed URLs.

## Local Setup (Windows / VS Code)

1. Install Node.js 22 LTS if needed.
2. Create a **new** Supabase project, open **SQL Editor**, paste the entire `supabase/schema.sql`, and run once.
   If updating an existing `reports`/`comments` database instead, ensure the comment update policy is applied:
   ```sql
   create policy comments_update on public.comments for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
   revoke update on public.comments from authenticated;
   grant update(body) on public.comments to authenticated;
   ```
3. In Supabase **Authentication -> Providers -> Email**, keep Email sign-in enabled. Set **Site URL** to `http://localhost:3000` for local testing, or your `https://<app>.vercel.app` URL in production.
4. Copy `.env.example` to `.env.local` (`Copy-Item .env.example .env.local`):
   - Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable/anon key — never `service_role`).
   - Set `AI_API_KEY` from **Groq Free Tier** (`AI_BASE_URL=https://api.groq.com/openai/v1/chat/completions`, `AI_MODEL=qwen/qwen3.8-27b`) or **OpenRouter** (`AI_BASE_URL=https://openrouter.ai/api/v1/chat/completions`, `AI_MODEL=qwen/qwen3.8-27b:free`).
   - Optionally set `GEMINI_API_KEY` (`GEMINI_MODEL=gemini-2.5-flash-lite`) from Google AI Studio as automatic backup. Manual descriptions work even without AI keys.
5. Run `npm install`, then `npm run dev`, and open `http://localhost:3000`.
6. Run `npm run typecheck` and `npm run build` before deploying to Vercel.

## Acceptance Checklist

- Register two test accounts, sign in/out, and update display name.
- Create Stray, Lost, and Found reports with optional JPG/PNG/WebP photos; confirm each appears in Community.
- Add optional phone/email contact details and verify safe rendering on Report Details.
- Test custom animal types (e.g., `Rabbit`) and confirm `Other` and case-insensitive `Dog`/`Cat` filters match accurately.
- As Account B, comment on Account A's report, edit that comment, reload to verify persistence, and confirm Account A receives an in-system notification.
- As Account A, edit report status (`In Progress` / `Resolved`) and delete personal comments/reports.
- Test **AI Assist** description generation and confirm the 20-second cooldown prevents duplicate quota burn.
