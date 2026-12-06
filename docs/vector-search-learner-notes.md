# Vector search learner notes (PREIshare)

Builds on [semantic-search-requirements.md](semantic-search-requirements.md) (the queries and success criteria) and [embeddings-learner-notes.md](embeddings-learner-notes.md) (what an embedding is). No schema or SQL here, only thinking I can defend to a teammate.

## 1. My plain-language definition

Vector similarity ranking means: turn the buyer's query into an embedding, compare that list of numbers with each stored property embedding, score how close the meanings are, and show the closest properties first.

## 2. How a search runs (steps I can explain)

1. A signed-in user types a plain-language query.
2. The system makes a **query embedding** with the same model used for the listings.
3. It compares the query embedding to the **stored property embeddings**.
4. Each property gets a **distance or similarity score**.
5. Results are **ranked** best first and cut to **top-K** (for example K = 5).

```text
[Query text]
     |
     v
[Query embedding] --compare--> [Stored property embeddings]
                                        |
                                        v
                     [Scores] -> [Sort best first] -> [Top-K shown]
```

## 3. Keyword search vs vector search (same query)

**Query (Q1 in the requirements):** "quiet cabin near water with good rental upside"

| Approach | What it asks | What happens to S1 ("A-frame retreat on the shore of Pine Lake, private dock, books 30+ nights a month on short-term rental sites") |
| --- | --- | --- |
| Keyword | Do the exact words "cabin", "water", "rental" and the rest all appear? | Missed. S1 never says "cabin" or "water", so the baseline returns 0 listings |
| Vector | Is the meaning nearby? | Found. A calm place on a lake that earns rental income is close to the query's idea |

**Takeaway:** investors describe an intent, and listings use many different words. Meaning-nearness finds what word overlap misses. Vector search can still miss if a listing's text is empty, misleading, or was never embedded.

## 4. Worked ranking examples (judgment, not real math)

### Example A: clear winner

Query: "family-friendly home close to good schools" (Q2). Listings from the brief's sample set.

| Listing blurb | Expected rank | Why |
| --- | --- | --- |
| S3: "four-bedroom house on a cul-de-sac, a short walk to a top-rated elementary school, fenced yard" | 1 (best) | Same intent: a family home near a school. It says "elementary school", not "good schools" |
| A three-bedroom house on a busy highway, no yard, no school mentioned (invented) | 2 (partial) | It is a home, but nothing about family life or schools |
| S7: "warehouse on an industrial park road with loading docks" | last | Unrelated meaning |

Keyword search fails here because no listing has all of "family-friendly", "good" and "schools". The baseline returns 0 listings.

### Example B: different words, same intent

Query: "cabin by the lake"
Listing: "rustic woodland retreat on the water with dock"
- **Vector should rank it high:** both mean a small getaway place beside water.
- **Keyword fails:** the listing has neither "cabin" nor "lake".

## 5. Top-K and scores (what I will check later)

- **Top-K** means return only the K nearest listings, not the whole table.
- **Top-K does not mean good.** It always returns K rows, even if all of them are poor. For the nonsense query "spaceship engine parts" (Q5), a plain top-5 would still show 5 listings. So we also need a "not close enough" cutoff, which is still an open question in the requirements.
- **Distance:** smaller usually means closer.
- **Similarity:** larger usually means closer.
- I must know which of the two our SQL returns, or I will sort the wrong way and show the worst matches first.
- A score alone is not enough later. I also want the property id, a readable title or snippet, and the score, so I can see why a result appeared.

## 6. What good ranking is not

- Not alphabetical by title.
- Not "newest first", unless we add that as a separate product rule.
- Not a keyword filter (`ILIKE`) called semantic.
- Not comparing embeddings from different models or different list lengths.
- Not showing another sponsor's listings. Ranking happens only among rows the signed-in user is allowed to read.

## 7. Assessment questions for a future match_properties-style function

I will reject agent output unless I can answer YES to all of these.

1. Does it take a **query embedding**, or take the query text and embed it the **same way** as the listings?
2. Does it compare against the **stored embedding column**, not just the description text?
3. Does it **sort best first**, in the right direction for distance or similarity?
4. Does it support **top-K** (a limit)?
5. Does each row include enough to explain the hit (property id, a readable title or snippet, and the score)?
6. Does it avoid mixing embedding sizes or models, and fail clearly if they differ?
7. In the sample data, does a different-wording match (S1 for Q1) rank above an unrelated distractor (S6 or S7)?
8. Does it run **as the signed-in user under Row Level Security**? A function that runs with its owner's rights, or with the service-role key, would bypass it (requirement SC13). A second sponsor must see none of the first sponsor's listings (SC12).
9. Does the "no real match" query (Q5) avoid showing confident-looking results?
10. If the embedding service fails, does the user get a friendly message with no key or stack text (SC11)?

## 8. Link back to requirements

Example queries from [semantic-search-requirements.md](semantic-search-requirements.md):
- Q1: "quiet cabin near water with good rental upside". S1 and S8 must be in the top 3, and S6 and S7 must not be.
- Q2: "family-friendly home close to good schools". S3 must rank first.
- Q3: "downtown condo walkable to restaurants". S4 must be in the top 2.

Success criteria this ranking model supports:
- SC3 to SC6: the expected listings rank high and the unrelated ones do not.
- SC7: the nonsense query shows no confident match.
- SC8: results come best first, in the same order every time.
- SC9: the keyword baseline returns 0 listings while semantic search finds the matches.

## 9. Open questions for later steps

- Which distance measure will pgvector use in our migration (name only for now)?
- What default K should the first search use, and what cutoff makes a result "not close enough"?
- What minimum fields should the first page show beside each ranked hit?
- How do we keep the search inside Row Level Security while it ranks?
