# Embeddings learner notes (PREIshare)

Short notes for a beginner. They use the example query and sample listings from [semantic-search-requirements.md](semantic-search-requirements.md). No vendor, vector size or code yet.

## What an embedding is

An embedding is a list of numbers that stands for the **meaning** of some text. For us the text is either a property description or a buyer's search phrase. It is not a keyword index, and it is not a summary a person can read.

Texts with similar meaning get lists of numbers that are close to each other. Texts with different meaning get lists that are far apart.

## A toy picture (made up, not real model output)

Real embeddings have hundreds or thousands of numbers. To see the idea, imagine 3 numbers. In this toy I label them (water and outdoors, rental income, city and nightlife) so you can picture it. Real models have no such labels.

| Text | Toy numbers | Close to the cabin? |
| --- | --- | --- |
| "Peaceful lakefront cabin, strong short-term rental history" | [0.9, 0.8, 0.1] | (the starting point) |
| "Quiet waterfront cottage, great Airbnb returns" | [0.88, 0.82, 0.12] | Yes, almost the same numbers |
| "Downtown loft with views, near nightlife" | [0.1, 0.2, 0.95] | No, far away |

The cabin and the cottage share almost no words, but their numbers are near. The cabin and the loft might both say "views", but their numbers are far. That is why embeddings can find matches that keyword search misses.

## PREIshare examples from our requirements

- **Buyer query:** "quiet cabin near water with good rental upside" (Q1).
- **Listing A (should feel close):** S1, "A-frame retreat on the shore of Pine Lake, private dock, books 30+ nights a month on short-term rental sites".
- **Listing B (should feel far):** S4, "Loft in the middle of the city, steps from restaurants and bars, high walkability".
- **Why A is closer, in my words:** the buyer wants a calm place by the water that earns rental income. A is a place on a lake that earns rental income. B is a busy city place. A and the query share an idea even though A never says "cabin", "water" or "quiet".

## Generation vs storage (do not mix these up)

| Stage | What happens | Where |
| --- | --- | --- |
| Generation | Text goes into an embedding model or service, and a list of numbers comes back | In our app's server code (later: TypeScript). It needs a secret key, which must stay server-only |
| Storage | That list of numbers is saved with the property row | In the database (later: Supabase PostgreSQL with pgvector) |

Search later does this: turn the buyer's query into numbers (generation), then compare them with the numbers saved for each property (storage and comparison). The comparing and ranking is Step 3.

## Misconceptions to watch for when reviewing agent code

- Thinking the embedding stores the original sentence. It stores numbers, not words.
- Thinking two listings must share words to be close. They do not.
- Forgetting that every embedding in one table must come from the **same model** and have the **same length**. Lists of different lengths cannot be compared.
- Mixing up "make an embedding" (generation) with "save it in the database" (storage). They are two separate steps.
- Reading one number in the list as a score a human can understand. A single number means nothing alone. Only the whole list compared with another list means something.

## What I can explain to a teammate in 60 seconds

Keyword search only finds the exact words you type. A buyer who types "quiet cabin near water" will miss a listing about "an A-frame retreat on a lake". An embedding fixes that. We send the listing text to a model, and it returns a long list of numbers that stands for the meaning of the text. We do the same for the buyer's search phrase. Texts with similar meaning get lists of numbers that are close together, so a lakeside retreat ends up near a "cabin near water" query and far from a downtown loft. We make the numbers in our server code, then save them next to each property in the database, so later we can compare them.

## Open questions before similarity ranking (Step 3)

- How do we turn "closeness" into an ordered list of properties, best match first?
- What happens if two different embedding models are mixed in one table?
- How close is "close enough"? In the requirements, the nonsense query "spaceship engine parts" must not look like a confident match, so we need a cutoff.
- When a listing is added later through the form, who creates its embedding, and when?
