# Dishr update: four swipes and demo owner

Existing database: back up dishr_test and stop the server. Keep your own .env (not included in this ZIP); set ENABLE_TEST_PROMOTIONS=true for local testing only. Install requirements. Run migration.sql in MySQL Workbench if not already applied, then run `python migrate_swipes.py` and `python create_demo_owner.py` from this directory. Never rerun dishr_seed.sql on an existing database: it drops the database. For a fresh database run dishr_seed.sql and migration.sql first. The older db_test.sql is incompatible.

Start backend: `python -m uvicorn main:app --port 8003 --reload`. Frontend: `cd frontend`, `npm ci`, `npm run dev`. Open the URL Vite prints. Swagger: http://127.0.0.1:8003/docs.

Demo owner: The Brooklyn Warehouse (ID 46), demo.owner@dishr.ca / DishrDemo2026!. Use Restaurant owners in the frontend or POST /owners/login. The provisioning script refuses to overwrite a different owner. This is a fictional local test account, not actual verified ownership. Never deploy these credentials. Use create_owner.py for real verified owner provisioning.

Owner dashboard: Buy $50 test promotion. No real payment is processed. Each purchase lasts seven days; active boosts stack up to three for ranking (+0.25 each). Sign out and log in as a customer to see sponsored recommendations. Already-swiped restaurants are excluded, and the existing daily limit of 10 is retained.

Swipe values: liked (+1), disliked (-1), havent_been_interested (+0.5), havent_been_not_interested (-0.5). For each cuisine, score = normalized review count + 0.7 * sum(signals)/(number of signals + 2) + promotion boost. This takes effect immediately after a swipe. Old havent_been records remain neutral because interest is unknown. The frontend refreshes recommendations after each successful swipe. Left/right gestures still mean disliked/liked; use the four buttons for all options.

The two original PDF guides predate this update; follow this README instead. Live MySQL and browser testing are required.

## Community features (v6)
Existing database: back up first, then run migration_community.sql in MySQL Workbench before starting the updated backend. It creates one table without deleting existing data. Fresh installs using dishr_seed.sql already include this table; follow the earlier migration instructions as well.

- Activity: Food Explorer (10 distinct swiped restaurants) and Food Critic (5 distinct reviewed restaurants). Progress is calculated from current records, so deleting activity can remove a badge.
- Restaurant details: Report as out of business. Five distinct customer accounts trigger a warning on discovery, saved/activity and detail views. Repeated reports do not count. Other sessions see the change on refresh. Reports do not delete listings or verify closure.
- Review creation and editing reject whole-word matches against services/moderation.py. This is a basic English blocklist, not comprehensive moderation; existing reviews are unchanged.
- Discover: Add a restaurant. Signed-in customers submit name, cuisine, address, price and optional description. Listings appear immediately, without approval or ownership assignment. Exact name/address duplicates are checked (not a concurrency-safe uniqueness constraint). No image required. Community features require the live API, not offline demo mode.

Swagger: POST /restaurants/, POST /restaurants/{restaurant_id}/closure-report, GET /achievements/me. Existing review endpoints enforce the filter.

Tests: install requirements then run `python -m unittest discover -s tests`. Smoke tests use SQLite; also test on MySQL and in the browser. To demonstrate closure reports, use five separate customer accounts on the same restaurant, then refresh the catalog. Verify a repeated report does not increase the count.
