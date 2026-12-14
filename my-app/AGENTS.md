<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Illit Services project context

## What this is
Device repair shop web app. Clients register a broken device and choose an engineer. The device moves through 5 repair stages (Received, Diagnosed, In repair, Waiting for parts, Ready for pickup) and the client is notified at each change. Engineers manage the devices assigned to them.

This is a university project (Software System Design course). I am a student. Prefer simple, readable, well-commented code over clever abstractions. Don't add libraries unless necessary.

## Stack
- Next.js 16 (App Router, Turbopack), React, TypeScript
- Tailwind CSS with custom tokens in app/globals.css (bg-background, bg-surface, border-border, text-muted, bg-accent, text-on-accent, bg-accent-soft, bg-grey-tint). Reuse them, don't hardcode colors.
- Supabase Auth (email + password, email confirmation) and Postgres with RLS
- Browser client in `lib/supabase.ts` (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
- `@/` alias points to the project root

## Roles and routes
- Roles in `public.profiles.role`: 'client' and 'engineer'. Users can't change their own role; an admin promotes engineers via SQL.
- Client pages: `app/client/...`, layout `components/ClientLayout.tsx`.
- Engineer pages: `app/staff/...`, layout `components/EngineerLayout.tsx`.
- `app/client/layout.tsx` and `app/staff/layout.tsx` wrap pages in `components/RequireRole.tsx`.
- `lib/home-path.ts` returns the home page for the logged-in role.
- Login/signup: `app/page.tsx`. Email confirmation: `app/auth/callback/page.tsx`.

## Database (already created in Supabase)
- `profiles`, `devices` (client_id, engineer_id, name, problem, status, estimated_ready), `notifications` (user_id, device_id, message, read)
- `status` is the enum repair_status.
- Notifications are created only by database triggers.
- RLS: clients see only their devices; engineers see and update only their assigned devices, and only `status` and `estimated_ready`.
- Data helpers live in `lib/devices.ts`.

## Rules
- Never run SQL or change policies. Write schema changes to `supabase/schema.sql` and