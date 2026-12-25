# Rill Inspection Lab — Vercel edition

Unzip the project. Open a terminal in the folder containing package.json.
Use Node.js 24 and npm. Deploy the whole folder, including api and lib.

    npx vercel@latest --prod

Alternatively import this directory through a Git repository on Vercel.
Framework Vite, build command npm run build, output dist. No environment
variables are required for browser mode. Do not copy just the original Cloudflare worker.

## Run locally

    npm ci
    npm test
    npm run dev

## Default browser mode

This independent engineering demonstration uses synthetic roof geometry and a
fixed 16 x 16 score map. Jobs, retry timing, tenant denials and reviewer history
are simulated in the browser. History is saved locally per browser and origin.
Browser mode is not a security boundary. Do not enter real inspection data.

Try Processing > Submit inspection > Review prediction > Reject finding.
Open v2 processing, enable Lose acknowledgement, reprocess, retry, and send
10 duplicates. Check the original rejection and the two masks. Test the other
tenant. Guide > Start fresh workspace creates a new set of demo identities.

## Optional Vercel Functions + PostgreSQL mode

Connect a dedicated PostgreSQL database to Vercel. Set these environment
variables for the target deployment, then redeploy the whole project.

- DATABASE_URL — server-only pooled Postgres connection string from your provider.
  Use an encrypted connection. Never add a VITE_ prefix to this secret.
- VITE_USE_API — true (exact lowercase value)

The function needs create-table permission on first use and read/write access
to rill_demo. It creates anonymous demo identities and stores one JSONB history
per identity. Each update locks its row, and background processing uses waitUntil.
The app fetches both test identities so the viewer can switch between them.
This is a demonstration of scoped operations, not production authentication,
a durable queue, or a full ML deployment. Use a protected preview or restrict
public access to avoid database abuse. Fresh workspaces leave old rows in place.
Use Vercel's dev command for local function testing. Plain Vite has no function host.

The tests cover the shared state logic and browser adapter. Validate database
connectivity and function execution in your deployment before sharing server mode.
