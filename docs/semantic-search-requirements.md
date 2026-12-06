# PREIshare Semantic Search: Requirements Brief

**Date:** 2026-12-05
**Audience:** anyone planning, building or testing this slice, including beginners. It is also the thing a tester checks the finished feature against.
**Status:** requirements only. This file has no schema, no vector size, no provider choice and no code. Those are decided in later design steps and must be checked against this brief.

**How to use this file:** every sentence is a contract. If a later prompt, design or agent output adds something that is not under "In scope", compare it to "Out of scope" and say no unless this file is changed on purpose.

Related documents: [sponsor-auth-requirements.md](sponsor-auth-requirements.md) and [data-model-and-rls-matrix.md](data-model-and-rls-matrix.md) (who may read which listings), [env-var-checklist.md](env-var-checklist.md) (where secrets may live), and [handoff/sprint4-auth-listings-decisions.md](handoff/sprint4-auth-listings-decisions.md) (where search was listed as a next-sprint option).

## 1. Problem

PREIshare buyers and investors describe what they want in everyday language, such as "quiet place with rental upside". **Keyword search** only matches the exact words in a listing's text. A query like "quiet cabin near water with good rental upside" finds nothing when the listing says "A-frame retreat on the shore of Pine Lake, books 30+ nights a month on short-term rental sites", because the words "cabin", "near", "water" and "quiet" never appear in it, even though it is a strong match. **Semantic search** compares meaning instead of words: the listing text and the query are each turned into a list of numbers (an "embedding") that captures their meaning, and listings whose numbers are closest to the query's are ranked first. This slice adds a small, demonstrable version of that on sample data.

## 2. Actors

| Actor | Goal | Can do this sprint |
| --- | --- | --- |
| **Signed-in sponsor** (the only searcher that can exist today) | Find, among the listings they own, the ones that match an idea described in plain language | Type a query on a search page and see a ranked list of **their own** listings |
| **Buyer or investor** (the real future searcher) | Find any suitable listing by intent, not exact phrases | **Nothing yet.** There are no buyer accounts, and listings are readable only by their owner. This brief does not change that. See section 7 |
| **Anonymous visitor** | None | Cannot search. Search sits behind the existing sign-in |
| **PREIshare operator** (us) | Demonstrate trustworthy matches on sample data and hand off cleanly | Run the demo queries below and check each result against the criteria |
| **Coding agent** | Produce the pieces of this slice | Work only inside the in-scope list, and stop and ask if a prompt would leave it |

## 3. Decisions already made

- **Who a search covers:** the signed-in user's own listings, under the existing Row Level Security. A search must **never** return another sponsor's listing. (Row Level Security means the database itself only returns the rows the signed-in user owns.)
- **Where the search lives:** inside the existing protected `/dashboard` area, so it adds no public page.
- **Demo data:** a small set of **fake sample listings** owned by a demo sponsor account. No real sponsor's text is sent to any outside service during the tutorial.
- **Provider keys:** any key for an embedding service is a server-only secret, handled under the rules in [env-var-checklist.md](env-var-checklist.md) (never a `VITE_` name, never committed, never in the browser bundle).

## 4. Sample data the tests depend on

The demo account must contain **at least** these ten fake listings, written in plain language like this (exact wording can differ, but the **meaning** must match and the trigger words in "Not in the text" must be absent). Later steps seed them.

| ID | What the listing is | Words deliberately **not** in its text |
| --- | --- | --- |
| S1 | A-frame retreat on the shore of Pine Lake, private dock, books 30+ nights a month on short-term rental sites | cabin, water, quiet |
| S2 | Log lodge high in the mountains with a hot tub, strong winter vacation-rental income, no water nearby | water, lake |
| S3 | Four-bedroom house on a cul-de-sac, a short walk to a top-rated elementary school, fenced yard | family, schools (use "elementary school" only), friendly |
| S4 | Loft in the middle of the city, steps from restaurants and bars, high walkability | downtown, condo, walkable |
| S5 | Studio apartment in a high-rise next to the train station, no dining nearby | downtown, condo |
| S6 | 120 acres of working farmland with a drainage pond and a soybean lease | home, cabin |
| S7 | Warehouse on an industrial park road with loading docks | house, home |
| S8 | Beachfront duplex, two separately rentable units, ocean views | cabin, water, quiet |
| S9 | Office suite on the third floor of a courthouse-district building | downtown, condo |
| S10 | Wooded lot with a creek, no building, hunting use | cabin, lake |

This set lets a tester fail the feature objectively: for every example query there are matches that must rank high and non-matches that must rank low.

## 5. Example queries and what "good" looks like

For each query, the "good result" describes what a person would call a correct top of the list, using the sample set in section 4.

| # | Query | A good result | Must **not** happen | Keyword baseline on the same query |
| --- | --- | --- | --- | --- |
| Q1 | "quiet cabin near water with good rental upside" | S1 (lakeside retreat with rental income) and S8 (beachfront rentals) appear in the top 3 | S6 (farmland) or S7 (warehouse) in the top 3 | Returns **0 listings**, because no listing contains all of those words |
| Q2 | "family-friendly home close to good schools" | S3 is **ranked first** | S7 or S9 in the top 3 | Returns **0 listings** (S3 says "elementary school", not "good schools") |
| Q3 | "downtown condo walkable to restaurants" | S4 is in the top 2 | S6, S7 or S10 in the top 3 | Returns **0 listings** |
| Q4 (control) | "400 acres of working farmland" | S6 is **ranked first**, and S1 to S5 do not outrank it | Cabin, condo or home listings above S6 | May return S6 or nothing; it is only a control that the system does not push every query toward the same listings |
| Q5 (no real match) | "spaceship engine parts" | The app does **not present any result as a confident match** (an empty state or a clearly labeled low-confidence list; which one is an open question in section 8) | A normal-looking ranked list that implies strong matches | Returns 0 listings |

**Keyword baseline** means: a case-insensitive search that keeps a listing only if **every** word of the query appears in the listing's text. It is the comparison used to show why semantic search is needed.

## 6. Success criteria

Each item passes or fails on something a tester can see. "Top N" means the first N results in the order shown.

**Data**
- [ ] **SC1.** The ten sample listings in section 4 exist and belong to the demo account, each with its description text and a stored embedding. A count shows 10 listings and 10 embeddings.
- [ ] **SC2.** Every searchable listing has an embedding, and the test records which listings do not (listings created in the app after the sample load may have none; see section 7).

**Behavior**
- [ ] **SC3.** Q1 puts S1 and S8 in the top 3, and neither S6 nor S7 appears in the top 3.
- [ ] **SC4.** Q2 ranks S3 first.
- [ ] **SC5.** Q3 puts S4 in the top 2.
- [ ] **SC6.** Q4 ranks S6 first, and no listing from S1 to S5 is above it.
- [ ] **SC7.** Q5 does not show any result as a confident match.
- [ ] **SC8.** Results are shown **best match first**, and the same query run twice returns the same order.
- [ ] **SC9.** On Q1 to Q3 the keyword baseline returns 0 listings while semantic search returns the matches above. The test records both, so a beginner can point at the exact words that are missing.
- [ ] **SC10.** An empty or blank query shows a clear message and does not run a search. A very long query (over 1,000 characters) is rejected with a clear message and does not crash.
- [ ] **SC11.** The page shows a loading state while searching, and a friendly error with no key, SQL or stack text if the search fails (for example if the embedding service is unreachable).

**Security and privacy** (these are also pass or fail)
- [ ] **SC12.** With a second sponsor account that owns no matching listings, Q1 returns no listing from the demo account. A signed-out request to the search page redirects to `/login` and the response contains no listing text.
- [ ] **SC13.** The search runs as the signed-in user under Row Level Security. A search that bypasses it (for example a database function that runs with its owner's rights, or the service-role key) fails this criterion.
- [ ] **SC14.** The embedding service's key does not appear in the browser bundle, the tracked files or the git history, and no `VITE_` name holds it (the checks in [env-var-checklist.md](env-var-checklist.md) are re-run).

**Handoff**
- [ ] **SC15.** In-scope and out-of-scope boundaries are respected in everything produced, and the handoff states which criteria passed, which failed and which were not run.

## 7. In scope and out of scope

### In scope

- A plain-language explanation of embeddings and similarity, written for beginners.
- A way to store an embedding with each listing in Supabase PostgreSQL using the pgvector extension, added by a **new** migration file (the existing migration is not edited).
- Server-side code that turns listing text, and the user's query, into embeddings using one embedding service chosen in the design step.
- A small, repeatable way to **load and embed the ten sample listings** for the demo account.
- A similarity search that returns the signed-in user's listings, best match first, using Row Level Security.
- One search page under the existing `/dashboard` area with a query box, a results list, and loading, empty and error states.
- A test record covering Q1 to Q5 and SC1 to SC15, and a handoff.

### Out of scope (explicit non-goals)

- **Making listings readable by other users** (a buyer marketplace, public published listings, a new "buyer" role). That is a separate decision and a change to [sponsor-auth-requirements.md](sponsor-auth-requirements.md). Do not weaken any policy to make search show more.
- Map search, filters (price, bedrooms, status), saved searches and alerts.
- Payments, messaging and notifications.
- Embedding at production scale: billing and rate-limit operations, batch jobs, queues, re-embedding schedules.
- **Automatic embedding of new or edited listings.** The slice loads the sample set. Whether a listing added later through the form is embedded is open (section 8), and until decided it is not searchable.
- Advanced ranking: personalization, business rules, blending keyword and vector scores beyond a basic demonstration.
- Embedding images, documents or other languages.
- Design polish, mobile work, and new sign-in methods.
- Any change to who can see which rows.

## 8. Assumptions and open questions

**Assumptions**
- The free tier of Supabase is enough for ten sample rows.
- One embedding model and one vector size are used everywhere. They are chosen in the design step and must stay consistent from storage to search.
- The listing text used for matching is what the app already stores about a listing (its title, description, type and location). The design step decides exactly which fields are combined.
- The demo uses fake listings only, so sending their text to an outside embedding service is acceptable for the tutorial. **Real sponsor listings must not be sent without a separate decision.**

**Open questions** (resolve in the design step, and record the answer here)
1. Which embedding service, which model, which vector size and which distance measure (for example cosine)? **Answered:** an OpenAI-style embeddings service, model `text-embedding-3-small`, 1536 numbers, cosine distance (see [embedding-data-model.md](embedding-data-model.md) and [match-properties-contract.md](match-properties-contract.md)). The service is a tutorial default, not a confirmed team decision.
2. For Q5, show an empty state or a labeled low-confidence list, and what similarity cutoff marks "not a confident match"? **Answered 2026-12-06:** an empty state. Matches scoring below **0.25** are dropped on the server. Measured: nonsense queries top out at 0.166 and correct answers start at 0.357. See [match-properties-contract.md](match-properties-contract.md), section 7, for the data and its limits.
3. Should a listing created or edited through the form be embedded automatically? If not, how does the operator re-run the load?
4. How should a future buyer-facing search read listings without weakening the owner-only policies (for example a deliberate published-listings policy)? This brief does not answer it.
5. What is the acceptable search time on the demo data? (Suggested: under 5 seconds in development, with a loading state shown meanwhile.)

## 9. Handoff note for later steps

Every later step must be checkable against Q1 to Q5 and SC1 to SC15. If a prompt would add out-of-scope work, cut it. If a result does not match a criterion, record it as a failure rather than adjusting the criterion to fit.
