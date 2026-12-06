# Semantic search verification report (PREIshare)

## Scope checked
- Requirements source: `docs/semantic-search-requirements.md`
- UI: `src/routes/search.tsx`
- API: `src/routes/api/properties/search.ts`
- Search helper: `src/lib/property-search.ts`
- Database function: `supabase/migrations/20250315000001_match_properties_function.sql` (contract: `docs/match-properties-contract.md`)
- Seed inputs: `data/sample-properties.json`, `scripts/seed-property-embeddings.ts`

## Environment
- Date tested: 2026-12-06
- Supabase project (ref only): `otlxvalmsxmeblgtyxuy`. The pgvector migration and the `match_properties` migration are applied there.
- App run method: local dev server (`npm run dev`, http://localhost:3000), driven in Microsoft Edge by an automated script. The deployed Vercel site was tested by hand by Isaac B after a redeploy (see "Live site" below).
- Embedding model / dimension expected: OpenAI-style service, `text-embedding-3-small`, **1536** numbers (`EMBEDDING_DIMENSIONS`, and `extensions.vector(1536)` in the table). The service is a tutorial default, not a confirmed team decision.
- **How the searches were run (read this before trusting the table).** The automated checks were run by Claude Code, not by a person clicking through the demo account. The agent has no password for the demo sponsor, so each run signed in as a **temporary test user holding copies of the same ten stored vectors and texts**, then deleted that user and the copies. The code path is identical (page, API route, helper, database function, Row Level Security), but nobody had yet repeated the queries signed in as the real demo sponsor. Isaac B has since done that for Q1 to Q3 on localhost (section "Check as the real demo sponsor" below). After every run the ten real sample rows were confirmed unchanged and the table held exactly those 10 rows.

## Data checks
| Check | Result | Notes |
| --- | --- | --- |
| Sample properties present | PASS | row count: 10 of 10 sample ids, 10 rows in the whole table, all owned by one account (the demo sponsor) |
| Embeddings non-null for all samples | PASS | null count: 0 embeddings, 0 model names. All 10 vectors are 1536 numbers long, all from `text-embedding-3-small` |
| Seed script re-runnable without breaking search | PASS | Run for real a second time against the live project: "10 of 10 sample listings now have an embedding", still 10 rows, 0 null, same owner. The rows were rewritten in place (`updated_at` moved and the vectors were regenerated), with no duplicates. Search was checked after it |

## Query results (semantic)
Scores are `similarity` (1 minus cosine distance, higher is closer), exactly as the page showed them. S-numbers are the sample ids from the requirements brief. "Raw" results are what the page showed before the relevance floor was added (see the refine cycle); the third column is the final behaviour.

| # | Query | Top 3 results (title and score) | Sensible neighbors? | Notes |
| --- | --- | --- | --- | --- |
| Q1 | quiet cabin near water with good rental upside | S2 Log lodge in the mountains 0.564; S1 A-frame retreat on Pine Lake 0.551; S8 Beachfront duplex 0.436 | PARTIAL | S1 and S8 are in the top 3 and S6/S7 are not, so SC3 passes. But S2 (a mountain lodge with **no water**) ranks first, narrowly (0.013 above S1). Positions 4 and 5 (S3 0.351, S10 0.350) are unrelated and still shown |
| Q2 | family-friendly home close to good schools | S3 Four-bedroom house on a cul-de-sac 0.625; S4 Loft in the city 0.304; S8 Beachfront duplex 0.265 | YES (first) | S3 is clearly first, 0.32 ahead. Only 3 results survive the floor. The loft and duplex are weak filler, not real neighbours |
| Q3 | downtown condo walkable to restaurants | S4 Loft in the middle of the city 0.566; S5 Studio by the train station 0.415; S8 0.328 | YES | S4 first. S5 second is the "no dining nearby" trap: city-like, but it should rank below S4, and it does |
| Q4 (control) | 400 acres of working farmland | S6 120 acres of working farmland 0.726; S7 Distribution building 0.362; S10 Wooded lot 0.342 | YES | S6 is first by a wide margin and nothing from S1 to S5 is above it. The control passes |
| Q5 (no real match) | spaceship engine parts | before the floor: S4 0.132, S7 0.118, S6 0.117, S1 0.104, S5 0.099. **Now: no results** | YES (after refine) | Before the refine this showed five low-scoring results as a normal list (SC7 failed). Now the page shows "No close matches" |

## Keyword-trap check
- Trap query (paraphrase, not exact listing text): **"good place for kids to grow up, near a primary school"** (T2). Two more: "somewhere calm to relax by the shore that earns money from vacationers" (T1) and "apartment close to cafes and bars, no car needed" (T3).
- Expected kind of property: T2 the family house with the elementary school (S3). T1 the lakeside retreat and the beachfront duplex (S1, S8). T3 the city loft (S4).
- Actual top results: T2 S3 0.468, then S5 0.253. T1 S8 0.439, S1 0.439, S2 0.411. T3 S4 0.553, S5 0.502, S3 0.305.
- Did semantic search beat exact-keyword matching? **YES**
- Evidence (one sentence): S3 says "elementary school" and never "primary school", yet it ranked first for T2 at 0.468 with the next result at 0.253, while the keyword baseline (every query word must appear in the listing text) returned 0 listings for T1, T2, T3 and for the requirement queries Q1, Q2 and Q3.
- **Caveats.** The keyword baseline was simulated in a script over the same title and summary text, not run as a database query. T1 is not a pure zero-overlap trap: some single words ("shore", "vacationers") do occur in S1 and S8, only the full set does not. The sample set is small, and S3 is the only school listing, so a win there is easier than it would be on a large data set.

## Check as the real demo sponsor
Run by Isaac B on 2026-12-06, signed in as the demo sponsor, on the local dev server at `/search`. The results were pasted back and compared with the automated runs above.

| Query typed | Results shown (title and score) | Matches the automated run? |
| --- | --- | --- |
| quiet cabin near water with good rental upside | 5 results: Log lodge 0.564, A-frame retreat 0.551, Beachfront duplex 0.436, Four-bedroom house 0.351, Wooded lot 0.350 | YES, identical order and scores |
| family-friendly home close to good schools | 3 results: Four-bedroom house 0.625, Loft 0.304, Beachfront duplex 0.265 | YES, identical (3 results after the floor) |
| downtown condo walkable to restaurant (typed in the singular) | 5 results: Loft 0.564, Studio by the train station 0.420, Office suite 0.335, Beachfront duplex 0.328, Distribution building 0.261 | Close. A slightly different query: top two as expected and the scores differ in the third decimal. The third and fourth results swap places (Office suite 0.335 now above Beachfront duplex 0.328), and the fifth differs (Distribution building 0.261 instead of Four-bedroom house 0.255). All of those are weak, close scores |

This closes the gap noted in the Environment section for the page, API and ranking: the real account sees its own ten listings, best match first, with the server's scores. The second-account and signed-out isolation checks above still rest on temporary accounts. Isaac B also searched "spaceship engine parts" as the demo sponsor: the page showed no results and the empty-state message "No close matches. Try describing the property in different words…", which confirms SC7 on the real account.

**Live site (Vercel), tried by Isaac B in two rounds.**
- **Before the fix:** searching on the production site showed "Search is not available right now. Please try again in a moment." That is the designed friendly failure, with no key, SQL or detail shown. The cause was a missing `EMBEDDING_API_KEY`: Isaac's Vercel variable list held only the three Supabase variables and no embedding key.
- **Fix:** `EMBEDDING_API_KEY` was added in Vercel as a Production secret (never a `VITE_` name), and the site was redeployed. An unauthenticated request to the live route returned the expected 401 before the redeploy, so the search code was already deployed.
- **After the fix:** Isaac B reported the live site returns **the same results as localhost**. The exact queries and scores on the live site were not pasted back, so this line rests on that report. The key name is in Vercel only as a secret, and the service-role key is not there (security checklist row 1.6).

## Safety / edge cases
| Case | Expected | Actual | PASS / FAIL |
| --- | --- | --- | --- |
| Empty query | Clear error or empty list, no crash | Page: message "Type what you are looking for.", **no request sent**. API: 400 with the same message and an empty list | PASS |
| Whitespace only, or a body with no query | Same as empty | API: 400, empty list, same message | PASS |
| Over 1000 characters | Rejected clearly, no crash | API: 400 "Please keep the search under 1000 characters." (the page input also stops at 1000, so it cannot be tested by typing) | PASS |
| Nonsense tokens | Low similarity or empty, no crash | "asdkjh qwpoe zzxx" and "!!!???": 200 with no results (raw best scores 0.129 and 0.122). Six nonsense queries in all, every one empty after the floor | PASS |
| Very short query | Stable response | "cabin": S2 0.389, S1 0.316, S10 0.254, the same order on two runs. "a": no results (raw best 0.172), no crash | PASS |
| Signed out | Redirect to login, no listing text | Page: redirected to `/login`, page text has no listing content. API: 401, empty list | PASS |
| A second account with no listings | Sees none of the demo account's listings | Q1 returned 0 results and no listing text | PASS |
| Embedding service fails | Friendly error, no key or detail | With a wrong model name the route answered 500 "Search is not available right now…" with no model, key or status in the body, and the server log held only the error code | PASS |

## Refine cycle (required)
- **Failing example:** query "spaceship engine parts". Actual: five results, S4 0.132, S7 0.118, S6 0.117, S1 0.104, S5 0.099, shown as an ordinary ranked list. Expected (SC7): no result presented as a confident match.
- **Suspected layer:** the helper. The database function returns the top K by design, and nothing dropped weak matches. (Direction and order were checked and are correct: ascending distance in SQL, scores descending on the page.)
- **Change made (files touched):** `src/lib/property-search.ts` (new `MIN_SIMILARITY = 0.25`, matches below it are dropped, order and scores of the rest untouched), `src/routes/search.tsx` (empty-state wording, now "No close matches…"), `docs/match-properties-contract.md` and `docs/semantic-search-requirements.md` (the decision and the data). Unit tests were added for the floor.
- **How 0.25 was chosen, and a suggestion that was rejected.** An earlier note suggested 0.40 from five queries. Re-measured on 18 queries, that would have hidden right answers: "farm" tops out at 0.357, "warehouse" at 0.378, "cabin" at 0.389. Six nonsense queries top out at 0.166. The two groups do not overlap, and 0.25 sits in the gap with margin on both sides (0.084 above the nonsense, 0.107 below the weakest correct answer).
- **Re-test result:** Q5 and all six nonsense queries now return nothing. The 12 queries with a known right answer all still return results (none lost to the floor), and the same 11 of 12 still get the expected listing first. Q1 to Q4 keep their order. The route and page test suites pass.
- **Keep or revert decision:** **Keep.** One miss in the 12 is unchanged by the floor: "cabin" returns the mountain lodge (S2) ahead of the A-frame retreat (S1).
- **Ranking tweak considered and rejected:** the Q1 weakness (S2 above S1). Cause is the sample text, not code: S2's summary reads like a cabin with strong rental income, while S1 expresses "water" and "quiet" only through "Pine Lake", "dock" and "loons". Editing S1 or S2 to fix the order would be tuning the data to the test, and SC3 passes as written, so it was left alone and listed below. No score "boost" was added.

## Requirements traceability
| Requirement / success criterion | Met? | Evidence |
| --- | --- | --- |
| SC1: ten sample listings with text and a stored embedding, owned by the demo account | YES | 10 rows, 10 embeddings, one owner, rechecked after a real re-seed |
| SC2: every searchable listing has an embedding, and the test records which do not | YES (for the samples) | 0 of 10 missing. A listing created in the app after the load has no embedding until a load is run: known, by design |
| SC3: Q1 puts S1 and S8 in the top 3, neither S6 nor S7 | YES | top 3 is S2, S1, S8. Note S2 first |
| SC4: Q2 ranks S3 first | YES | S3 0.625, next 0.304 |
| SC5: Q3 puts S4 in the top 2 | YES | S4 first, S5 second |
| SC6: Q4 ranks S6 first, nothing from S1 to S5 above it | YES | S6 0.726, next 0.362 |
| SC7: Q5 shows no confident match | YES (after the refine) | NO before it. Now empty state. Depends on the 0.25 floor, tuned on this data only |
| SC8: best match first, same query twice gives the same order | YES | order identical on repeats. Scores can differ in the 4th decimal between calls, because the embedding service returns slightly different numbers (about 0.0001), seen in a separate measurement; the order only changes between listings within roughly 0.001 |
| SC9: on Q1 to Q3 the keyword baseline returns 0 and semantic search returns the matches | YES | baseline 0 listings for Q1, Q2, Q3 (and T1 to T3), simulated in a script, not a database query |
| SC10: blank query shows a message and does not search. Over 1000 characters is rejected | YES | no request sent for a blank page query. API 400 for blank and for 1001 characters |
| SC11: loading state while searching. Friendly error with no key, SQL or stack | YES | loading state and disabled button observed. Failure paths checked with a real provider failure and with simulated 500, 401 and network failures |
| SC12: second sponsor gets none of the demo listings. Signed-out request redirects to `/login` with no listing text | YES | tested with two temporary accounts and signed out. The real demo sponsor also saw only their own listings (section "Check as the real demo sponsor") |
| SC13: search runs as the signed-in user under Row Level Security | YES | function is `SECURITY INVOKER`. Live check: signed-out role cannot execute it, signed-in can. The route uses the user's own client. The isolation test above would fail otherwise |
| SC14: the embedding key is not in the browser bundle, tracked files or history, and no `VITE_` name holds it | YES | zero hits for key-shaped strings in files and in all history, zero for the real key value (compared without printing it), zero `VITE_EMBEDDING` names, zero server-only names in the built client files, `.env.local` ignored and untracked. The key is read only in `generate.ts` and the seed script |
| SC15: boundaries respected, handoff states passed, failed and not run | YES | this report |

## Remaining limitations (honest handoff)
- **What this tutorial slice does not do yet:**
  - No filters (price, type, place), no maps, no buyer-facing search: results are the signed-in user's own listings only.
  - **No automatic embedding.** A listing created or edited in the app has no embedding or a stale one, and is not found until someone re-runs a load. The seed script only handles the ten samples.
  - No production embedding jobs, queues, batching, or search-time monitoring.
  - **No rate limit on the search route.** Each search is one paid embedding call. Only signed-in users can reach it, but one user could run up cost.
  - No vector index (not needed at ten rows).
- **Not run or not proven:**
  - **The live site was confirmed by hand only.** After the key was added and the site redeployed, Isaac B reported the same results as localhost. No automated run was made against the live site, and its scores were not pasted back. Only the Production scope of Vercel's variables was checked.
  - Search speed was not measured, so the 5-second target (open question 5) is unchecked.
- **Known ranking weaknesses on the sample set:**
  - Q1 and "cabin" put the mountain lodge (S2, no water) ahead of the lakeside A-frame (S1). Cause: sample text, not code.
  - The relevance floor removes the worst results, not every irrelevant one. Unrelated listings still appear with their real scores when they clear 0.25 (Q1 shows S3 at 0.351 and S10 at 0.350). Two results sit only just above the floor: S5 at 0.253 for T2 and S10 at 0.254 for "cabin".
  - **The 0.25 floor is tuned on ten listings and 18 queries and depends on this embedding model.** A different model or a bigger data set needs it re-measured. Very general real queries (for example "investment property") were not measured and might fall under it.
  - Short single-word queries score lower than long ones (the lowest correct top score was 0.357), which is why a higher floor would have been wrong.
- **Other notes:**
  - The page is a standalone `/search`, not inside `/dashboard` as the brief first said. This keeps the same sign-in gate. Moving it is a file move.
  - In dev, the browser console shows `Cannot use 'in' operator … 'subscribe'` from the scaffold's router devtools panel. It also appears on `/login` and `/about`, so it is not from this work.
  - One check in the page test suite (signed-out redirect) failed once, directly after code edits while the dev server was recompiling, and passed on a full re-run and in 4 of 4 direct checks. The check read the address before the redirect finished; the test was not changed.
- **Follow-ups for the next topic:** set `EMBEDDING_API_KEY` in Vercel and test the deployed page; repeat Q1 to Q3 once as the real demo sponsor; decide whether to rewrite the S1 or S2 sample text so the water listing wins Q1; add embedding on create and edit, and a re-embed command; add a rate limit; re-measure the floor whenever the model or the data set changes.

## Sign-off
- Checks run by: Claude Code (agent), 2026-12-06, as described above.
- Verified by: Isaac B, who repeated Q1 to Q3 as the real demo sponsor on localhost (results above match the automated runs).
- Ready to demo to a stakeholder? **YES**, locally (`npm run dev` with `.env.local` set) and on the deployed site (hand-checked after the redeploy).
- Blockers before demo: none. Open choice, not a blocker: whether to reword the S1 or S2 sample text so the lakeside listing ranks above the mountain lodge for Q1. Each search is a paid embedding call and the route has no rate limit, so keep the live URL to people you trust.
