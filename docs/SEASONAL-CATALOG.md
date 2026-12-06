# Seasonal catalog migration

Jikan public API was discontinued 2026-10-01. Seasonal Planner now uses the official MAL public season endpoint through the existing MAL-only proxy. It does not request list_status, user identifiers or user tokens.

Deploy the new GET-only /api/seasonal route to mal-awc2027 (production MAL proxy). The implementation is in worker.js; merge only this route into the active Worker script, preserving existing routes, CORS, MAL_CLIENT_ID secret and bindings. Do not deploy worker.js wholesale over a differing live script. Do not modify vonpeco-challenges-sync, D1, Schedule or Cloudinary. Staging route is in cloudflare/worker-mal-staging.js.

Before merging the frontend, verify HTTP 200 with real nonempty data from:
https://mal-awc2027.madcapsoru.workers.dev/api/seasonal?year=2027&season=winter&page=1

Check browser CORS from https://vonpeco.github.io and no personal list data. The existing local and encrypted planner selection schemas are unchanged.
