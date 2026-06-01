look the jest harness in /app/library-holds-api/tests/fixtures/index.js is half done — FIXTURE_MAP and the preload-before-createApp flow in there are what QA signed off on but CI still goes red when EXTRA_SEED_VARIANT=1 is set.

finish the three integration stubs under tests/integration (search, hold lifecycle with POST and GET /holds and DELETE /holds/:id, patron cap) through withIsolatedDb and inject, no jest.mock no skips, every case needs route json plus sqlite SELECT proof not just status codes.

execSqlFile must stay the loader — suite names pull from tests/sql through that helper per FIXTURE_MAP, don't rip it out because you think seeding via the api is cleaner.

npm run reset-db is for data/library.db on your laptop only, harness temp files must never write there.

books.search stub expects five catalog rows by default seven when the variant profile is on — three from seeds/ plus two from fixture_books once both layers landed, fowler hits prove seed path microservices proves fixture path.

holds.limit is built around fixture_holds giving patron-limit one active hold up front so the next POST at cap is the second attempt not a third, keep fixture_holds in that FIXTURE_MAP entry and don't rewrite the sql unless ids can't resolve.

preload-before-app avoids duplicate titles when books already exist, but createApp only runs seedBooks from seeds/ on an empty catalog so variant rows never land if you exec tests/sql first — if QA ordering fights CI boot the app then layer suite sql after ready, holdService owns cap errors active-only limit logic delete zero rows search ordering matches query layer, existing layout only.
