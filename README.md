<div align="center">

<img src="https://timetable-management-project.vercel.app/readme/timetable-banner.png" width="960" alt="Timetable Manager. Plan classes, teachers and weekly schedules.">

[Open the app](https://timetable-management-project.vercel.app/) · [Set up locally](#local-setup) · [Run checks](#verification)

![Node.js 24 LTS](https://img.shields.io/badge/Node.js-24%20LTS-386641?style=flat-square)
![Next.js 16](https://img.shields.io/badge/Next.js-16-202642?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-3B54B5?style=flat-square)
![Supabase](https://img.shields.io/badge/Data%20%26%20auth-Supabase-087F5B?style=flat-square)

</div>

## What you can do

| Area | Tools |
| --- | --- |
| **Timetables** | Create, search, rename, and delete weekly schedules. |
| **Classes** | Organize classes and sections, then edit the schedule for each section. |
| **Teaching** | Manage teachers and subjects, assign them to periods, and review same-period conflicts within a timetable. |
| **Periods** | Set start and end times, choose teaching days, and designate lunch periods. |
| **Google sign-in** | Sign in with Google when the Supabase Google provider is configured. |
| **Appearance** | Choose light, dark, or system mode. Your choice is saved in your browser. |

## Timetable views

| Weekly view · dark | Daily view · light |
| :---: | :---: |
| <img src="https://timetable-management-project.vercel.app/readme/weekly-dark.png" width="640" alt="Dark weekly timetable on a wide display"> | <img src="https://timetable-management-project.vercel.app/readme/daily-light.png" width="230" alt="Light daily timetable with day picker on a phone"> |

The weekly grid fits wider layouts. On narrower screens, the day picker gives each period room for its time, subject, and teacher.

## Local setup

Install **Node.js 24 LTS** and npm. The repository's `.nvmrc` records the tested Node patch.

```sh
git clone https://github.com/Vaibhavsh0120/Timetable-Management-Project.git
cd Timetable-Management-Project
npm ci
```

1. Copy [`.env.example`](.env.example) to `.env.local`. For the app, set `NEXT_PUBLIC_SUPABASE_URL` and either `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or the existing `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep the remaining optional credentials out of client code and source control.
2. For a fresh Supabase project, run [the bootstrap SQL](supabase/bootstrap.sql) in the SQL Editor, then apply the files in [`supabase/migrations/`](supabase/migrations/) in timestamp order. For an existing project, review its schema and migration history before applying pending changes.
3. Enable email authentication. In **Authentication → URL Configuration**, set the Site URL and allow `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?type=recovery`. Add the equivalent URLs for your deployed domain.
4. Run `npm run dev` and open [localhost:3000](http://localhost:3000).

### Google sign-in

Create a **Web application** OAuth client in Google Auth Platform. Set the authorized JavaScript origin to your app origin and the authorized redirect URI to `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. Enter the client ID and secret under **Authentication → Sign In / Providers → Google** in Supabase. Add the app’s `/auth/callback` to the Supabase redirect allowlist. [Supabase Google sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## How it fits together

```mermaid
flowchart LR
  Browser["Browser · React and shadcn/ui"]
  Next["Vercel · Next.js routes and auth proxy"]
  Auth["Supabase Auth"]
  Data["PostgreSQL · Row-level security"]
  Browser --> Next
  Next --> Auth
  Browser --> Auth
  Browser -->|"Authenticated reads and writes"| Data
```

Page routes live in [`src/app`](src/app). Shared controls and theme surfaces live in [`src/components`](src/components) and [`src/styles`](src/styles). Timetable data access lives in [`src/hooks`](src/hooks). The auth callback exchanges verification and recovery codes, while database policies enforce account ownership for data access.

## Verification

```sh
npm run check
npm audit --omit=dev
```

To run the same checks on GitHub, select **Actions → Manual checks → Run workflow**. The workflow runs on demand and builds with placeholder Supabase settings. For Vercel, use the Next.js preset, Node 24.x, and the public Supabase variables for each deployment environment.

If the app loads but sign-in or schedules fail, check the Supabase project status and Auth redirect allowlist. [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
