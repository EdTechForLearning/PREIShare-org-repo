# Saved Properties verification checklist

What this checks: that one investor's private shortlist stays private, and that the pieces built for Saved Properties still do what they claim. Part of it runs by itself, and part needs a person. This file is the person's half.

No secret belongs here. Do not paste a service role key, an anon key, a password or a live project URL into this file or into the test.

## 1. Run the checks that already exist

Open a terminal in the project folder (the one with `package.json`) and run the scripts the repo already has:

```bash
npm run typecheck
npm run lint
npm run test
```

These are the same scripts `.github/workflows/pr-ci.yml` runs on every pull request, in the order lint, typecheck, test, build. Do not add a second GitHub Actions workflow or a new file under `.github/workflows` for this feature.

The automated ownership check is `src/server/saved-properties.test.ts`. It imports the real `savedRowBelongsToUser` from `src/server/saved-properties.ts` and checks:

- the same investor id on the row and in the session is a match
- a different investor id is not a match
- a missing signed-in id (null, undefined, empty) is not a match
- a missing row id is not a match, and two missing ids are not a match
- ids are compared exactly, with no trimming or case folding

That test needs no account and no network. It only proves the small helper. It does not prove the database rules, so sections 2 to 6 still need a person.

Tip if you also run `npm run build` locally: delete the `.output` folder before running the tests again. A leftover build folder makes the test run fail even though the code is fine. CI is not affected, because it tests before it builds.

## 2. Two-investor thought experiment (Row Level Security is the lock)

- Investor A saves a property. The saved row stores A's user id, the same id `auth.uid()` returns for A.
- Investor B signs in. B's shortlist must not contain A's row.
- B must not be able to remove A's row, and must not be able to save a row that claims to belong to A.
- Hiding the Save or Remove button in the browser is not the protection. Row Level Security on `saved_properties` is. It lets `authenticated` people select, insert, update and delete only rows where `user_id = auth.uid()`. The server functions also take the owner from the signed-in session and never from the request.
- `savedRowBelongsToUser` has to agree with that database rule. It does not replace it.

How this was checked against the real database is recorded in `docs/saved-properties/data-model.md` (verification results). Repeat it if the migration, the policies or the table privileges ever change.

## 3. The /saved sign-in gate

- Signed out, open `/saved` (`src/routes/saved.tsx`). Expect a redirect to `/login`, the same signed-out behavior as `/dashboard`.
- The redirect runs in `beforeLoad`, before the loader asks for any rows.
- Signed in, open `/saved`. Expect only your own saved properties, or the empty message with a link to search.
- The address has no user id in it. Adding something like `?user_id=` to the address must not change whose shortlist you see.
- Do not build a new login system for this check.

## 4. Save and remove

Both places use the one shared control, `src/components/listings/SavePropertyButton.tsx`. Do not build a second button.

- On a listing card (`src/components/listings/ListingCard.tsx`, shown on `/dashboard/listings`): Save adds the property for the signed-in investor only. The control then offers Remove. Remove drops that investor's row only.
- On search results (`src/components/search/SearchResults.tsx`, shown on `/search`): the same Save and Remove behavior.
- On `/saved`: the button starts as saved, and Remove works.
- A failed save or remove leaves the label unchanged and shows the plain message.

Known gap to confirm by eye, not hide: the card and search results currently start every button as "Save" even for a property already saved. Clicking it still works. On `/saved`, removing a property makes its row disappear without a reload (confirmed in a browser, one account, 2026-12-10).

## 5. More Like This

- `src/components/saved/MoreLikeThis.tsx` reuses the existing similarity helper, `searchPropertiesByText` in `src/lib/property-search.ts`, which calls the existing `match_properties` database function.
- It must not add a second embedding column, a new pgvector migration, a second match function, or a recreated `property_listings` table. Check the diff for any of those.
- It must not read the `saved_properties` table to find what other investors saved.
- The saved property itself is not listed in its own results, and at most three results show.

## 6. Before the pull request

- [ ] `npm run typecheck`, `npm run lint` and `npm run test` pass.
- [ ] No new file under `.github/workflows`.
- [ ] No secret in any committed file.
- [ ] Sections 2 to 5 were walked through by a person, with two real accounts for section 2.
- [ ] A human reviews and approves before anyone merges. A green check means the commands passed. It is not permission to merge.
