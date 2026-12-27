# Semstr 0.4 on Vercel and Supabase

Use Node 22 or newer. Run `npm ci --ignore-scripts`, `npm test`, then `npm run build`. The build reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Only a publishable browser key is accepted. Vercel serves public/ with the response headers defined in vercel.json. The existing dist/ folder is the separate offline version. Never publish the whole repository as a static folder.

## Set up a dedicated Supabase project

1. Apply semstr.sql once. Only authenticated users may call the two desk functions. The private schema uses ownership policies and verifies the Google identity against the confirmed SNU email on each request. Keep semstr_private out of the exposed schemas. Disable unused login methods.
2. In Supabase Authentication, URL Configuration, set the Site URL and allowed redirect URL to the exact production HTTPS origin with a trailing slash. Do not allow preview wildcards.
3. Create a Google OAuth web client. Use the production origin as its JavaScript origin and the exact callback shown by the Supabase Google provider as the redirect URI. Keep Google client secrets solely in Supabase Authentication, Google provider settings. Enable that provider. Use the basic email, openid and profile scopes for sign-in. The hosted app uses PKCE and requests additional Google scopes only when the student selects a connection. Google may require configuration, review or school approval. Enable Calendar, Gmail and Drive APIs in the same Google project when needed.
4. Test with two authorized SNU accounts and synthetic desks. Verify a save survives reload, stale writes report a conflict, each user sees only their desk and outside accounts cannot access records. Confirm permissions and backup export before sharing a beta. The classroom calendar and emails are reviewed on demand. Direct Blackboard and ERP connections are separate work.

## Data and migration

Session credentials are tab-scoped. Provider tokens are held in memory for the connected action. Sign out on shared devices. The private desk stores confirmed timetable, marks, grades, preferences and tasks. It does not archive mail, raw imported files or Google tokens. Keep a JSON backup before switching editions. To transfer an existing Semstr desk export Backup JSON under Data & connections, create a new desk, choose Restore backup, review and confirm. The Apps Script test remains separate. No automatic transfer or two-way sync with that test occurs.

A Vercel source upload is independent of GitHub. Future pushes require another deployment until the repository is linked.
