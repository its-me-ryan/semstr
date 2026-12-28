# Semstr 0.6 on Vercel and Supabase

Use Node 22 or newer. Run `npm ci --ignore-scripts`, `npm test`, then `npm run build`. The build reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Only a publishable browser key is accepted. Vercel serves public/ with the response headers defined in vercel.json. The existing dist/ folder is the separate offline version. Never publish the whole repository as a static folder.

## Set up a dedicated Supabase project

1. Apply semstr.sql once. Only authenticated users may call the two desk functions. The private schema uses ownership policies and verifies the Google identity against the confirmed SNU email on each request. Keep semstr_private out of the exposed schemas. Disable unused login methods.
2. In Supabase Authentication, URL Configuration, set the Site URL and allowed redirect URL to the exact production HTTPS origin with a trailing slash. Do not allow preview wildcards.
3. Create a Google OAuth web client. Use the production origin as its JavaScript origin and the exact callback shown by the Supabase Google provider as the redirect URI. Keep Google client secrets solely in Supabase Authentication, Google provider settings. Enable that provider. Use the basic email, openid and profile scopes for sign-in. Use https://semstr.vercel.app/privacy.html for the privacy policy. The hosted build uses PKCE and identity scopes only. Keep optional Google connectors disabled pending review.
   Under Authentication → Hooks, select Before User Created, Postgres, public.semstr_before_user_created. Only Supabase Auth should call this hook. The database also runs the same filter before inserting an account. A second insert check rejects identities without Google’s verified Workspace domain. Every desk operation rechecks the current linked provider record. These checks require the provider's custom_claims.hd and fail closed if it is absent. SNU Workspace membership alone does not certify current student enrolment.
4. Test with two authorized SNU accounts and synthetic desks. Verify a save survives reload, stale writes report a conflict, each user sees only their desk and outside accounts cannot access records. Confirm permissions and backup export before sharing a beta. The classroom calendar and emails are reviewed on demand. Direct Blackboard and ERP connections are separate work.

## Data and migration

Sessions are tab-scoped by default. Opting in to Keep me signed in persists the Supabase session in browser local storage. The verifier stays in the tab. Google provider tokens are excluded from both stores. Sign out on shared devices. The private desk stores confirmed timetable, marks, grades, preferences and tasks. It does not archive mail, raw imported files or Google tokens. Keep a JSON backup before switching editions. To transfer an existing Semstr desk export Backup JSON under Data & connections, create a new desk, choose Restore backup, review and confirm. The Apps Script test remains separate. No automatic transfer or two-way sync with that test occurs.

A Vercel source upload is independent of GitHub. Future pushes require another deployment until the repository is linked.
