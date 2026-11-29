# FocusFlow — a flag-controlled task workspace

Built for **WeMakeDevs Toggle Wars** (Flagsmith hackathon). FocusFlow is a small
SaaS-style task manager where every major behaviour is controlled by a
[Flagsmith](https://flagsmith.com) feature flag, so features can be rolled out,
A/B tested, targeted by segment, or killed instantly — with no redeploy.

- **Live demo:** https://rjrajput-web3.github.io/focusflow-toggle-wars/
- **Demo video (71s):** https://github.com/rjrajput-web3/focusflow-toggle-wars/releases/download/demo-v1/focusflow-demo.mp4

## Flags

| Flag | Type | What it controls |
| --- | --- | --- |
| `dark_mode` | boolean | Whole-UI theme. Instant rollout / rollback of the dark theme. |
| `kanban_board` | boolean | New Kanban board view vs classic list. Built for percentage rollout. |
| `beta_analytics` | boolean | Beta analytics panel. Target it at a segment (e.g. trait `beta_tester = true`). |
| `maintenance_mode` | boolean | Emergency kill switch: warning banner + all writes disabled. |
| `onboarding_variant` | string (`a` / `b`) | Multivariate A/B test of the onboarding hero. |
| `announcement_banner` | string | Remote-config banner text. Empty string hides the banner. |

The in-app **Flag Lab** panel shows live flag values, lets you switch identity
(anonymous / free / pro / beta tester — sent to Flagsmith via `identify()` with
traits in live mode), and — in local fallback mode — toggle flags directly.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

No configuration needed: with no Flagsmith environment ID, the app runs on a
built-in local flag store (same defaults, editable in Flag Lab).

## Go live with Flagsmith (2 minutes)

1. Create a free account at https://app.flagsmith.com and a project.
2. In the project, create the six flags above (two string flags:
   `onboarding_variant` with default `a`, `announcement_banner` with default empty).
3. Copy the **Environment ID** (client-side key) from Environment settings.
4. Create `.env` from `.env.example` and set `VITE_FLAGSMITH_ENVIRONMENT_ID=<id>`.
5. Restart. The app now polls Flagsmith every 5 seconds — flip a flag in the
   dashboard and the UI changes without a redeploy. Optional: create a segment
   on trait `beta_tester = true` and enable `beta_analytics` for it, and a
   percentage rollout on `kanban_board`.

## Deploy (zero-card)

Vercel via GitHub OAuth (no card required):

1. Push this repo to GitHub.
2. Import it in Vercel — `vercel.json` already sets the Vite build.
3. Add `VITE_FLAGSMITH_ENVIRONMENT_ID` in Vercel → Settings → Environment Variables.

## Demo script (60 seconds)

1. Open the app — dark theme, list view, onboarding variant A.
2. Flip `kanban_board` ON → board appears. Flip `dark_mode` OFF → light theme.
3. Switch identity to **Kabir · Beta tester** → beta analytics panel appears.
4. Set `onboarding_variant` to `b` → bold hero. Type text into
   `announcement_banner` → banner shows.
5. Turn `maintenance_mode` ON → kill switch: banner + writes paused.

## Stack

Vite + React + TypeScript · Flagsmith JS SDK (`flagsmith`) · localStorage for
tasks and the local flag fallback. No secrets in code — the only config is the
public client-side Environment ID.
