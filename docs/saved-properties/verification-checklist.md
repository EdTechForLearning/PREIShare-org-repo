# Saved Properties Verification Checklist

**Sprint:** 7, Topic 1

This checklist helps reviewers verify the Signed-in Investor Saved Properties
feature. It separates checks that run automatically from checks that require a
real browser, authenticated accounts, and a configured database.

## Status key

- **PASS** — performed and confirmed.
- **FAIL** — performed and not working as required.
- **NOT RUN** — not performed or no live evidence was recorded.

## How to run the existing checks

The scripts in `package.json` are:

- `npm run typecheck` runs `tsc --noEmit`.
- `npm run test` runs `tsx --test src/lib/listings/schema.test.ts`.

Run these commands from the repository root:

```bash
npm run typecheck
npm run test
```

The existing ownership unit tests are in
`src/server/saved-properties.test.ts`. They import and test the exported
`savedRowBelongsToUser` helper directly from `./saved-properties`. They are
pure unit tests and do not need a database, Supabase credentials, or a signed-in
session.

The test file can be run directly with:

```bash
npx tsx --test src/server/saved-properties.test.ts
```

At the time of this checklist, `package.json`'s `npm run test` script still
names only `src/lib/listings/schema.test.ts`; it does not include the new Saved
Properties test file. Updating that script is outside this Topic 1 test-only
change. The direct command above is therefore the way to run this ownership
test explicitly.

`.github/workflows/pr-ci.yml` already runs `npm run typecheck` and
`npm run test`, along with the build and lint checks, for pull requests to
`main`. No second GitHub Actions workflow is needed.

| Check | Status | Evidence | Pending action |
|---|---|---|---|
| Ownership unit tests | PASS | The six cases in `src/server/saved-properties.test.ts` passed with the direct `tsx --test` command. | Include the test file in the existing test script before relying on `npm run test` to run it automatically. |
| Existing package test suite | NOT RUN | The `schema.test.ts` suite was not re-run for this checklist. | Run `npm run test` as part of normal PR verification. |
| TypeScript check | NOT RUN | No fresh `npm run typecheck` result was recorded for this checklist. | Run `npm run typecheck`. |

## Two-investor thought experiment (Row Level Security)

Use two separate signed-in accounts, identified only as Investor A and Investor
B. Do not record passwords, tokens, or private account information.

| # | Test | Expected result | Status |
|---|---|---|---|
| R1 | Investor A saves a property using their authenticated account. | The saved row has `user_id` equal to Investor A's authenticated user ID. | NOT RUN |
| R2 | Investor B tries to retrieve Investor A's saved row. | Investor B receives no rows owned by Investor A. | NOT RUN |
| R3 | Investor B tries to remove Investor A's saved row. | The remove operation does not delete Investor A's row. | NOT RUN |

Database Row Level Security (RLS) provides the isolation. It restricts data
access even if a different investor calls the database directly. Hiding or
showing a Save button in the browser does not provide database isolation.

The `savedRowBelongsToUser` helper in `src/server/saved-properties.ts`
compares a row owner ID with the verified session user ID and rejects missing,
empty, or mismatched IDs. It supports application-side filtering and
ownership checks, but it does not replace RLS. RLS must enforce the policy at
the database for authenticated requests.

## /saved sign-in gate

The `/saved` route is implemented in `src/routes/saved.tsx`.

| # | Test | Expected result | Status |
|---|---|---|---|
| S1 | Sign out and visit `/saved`. | The route redirects to the existing `/login` route. | NOT RUN |
| S2 | Check private shortlist content while signed out. | No saved-property titles or private shortlist data are visible. | NOT RUN |
| S3 | Sign in and revisit `/saved`. | The signed-in investor can view only their own shortlist. | NOT RUN |

Do not introduce a new login or account system. Reuse the existing authentication
flow and `getUser()` sign-in check.

## Save and remove

Review the existing shared button behavior in
`src/components/listings/SavePropertyButton.tsx` and its use in
`src/components/listings/ListingCard.tsx`.

| # | Test | Expected result | Status |
|---|---|---|---|
| U1 | Save a property from a listing card or search result. | The shared Save control saves the property and changes to its saved state. | NOT RUN |
| U2 | Remove the same saved property. | The shared control removes only that investor's saved row and changes back to Save. | NOT RUN |
| U3 | Click Save twice for the same property. | The same user/property pair is not duplicated; saving remains successful and idempotent. | NOT RUN |
| U4 | Save or remove while two investors are signed in separately. | Only the signed-in investor's row is affected. | NOT RUN |
| U5 | Trigger a save or remove failure. | The existing failure alert is shown and the button does not falsely change state. | NOT RUN |
| U6 | Repeatedly activate the button during a pending request. | The pending label appears and the button is disabled until the request finishes. | NOT RUN |

Reuse `SavePropertyButton` instead of creating a second save/remove button.
Listing cards and search-result cards should continue to provide the same
save/remove behavior.

## More Like This

`src/components/saved/MoreLikeThis.tsx` reuses the existing similarity search
from `src/lib/property-search.ts`, which calls the existing `match_properties`
function.

| # | Test | Expected result | Status |
|---|---|---|---|
| M1 | Open a saved property with listing text. | The component calls the existing property search helper and loads recommendations. | NOT RUN |
| M2 | Check the recommendation list. | The current saved property is excluded. | NOT RUN |
| M3 | Count the recommendations. | No more than three recommendations are displayed. | NOT RUN |
| M4 | Check a saved property with no usable text or a search failure. | The existing loading, no-results, or error message appears appropriately. | NOT RUN |

Do not recreate pgvector, the listings tables, embedding columns, or
`match_properties`. Reuse the existing implementation and database function.

## Secrets

Do not include passwords, API keys, service-role keys, connection strings,
session tokens, or `.env` values in this checklist or in verification notes.
Use separate test accounts only when the project owner has authorized them.

## Known limitations and verification status

### Automated unit tests

The ownership helper test file passed all six direct unit-test cases:

- matching investor IDs return true;
- different IDs return false;
- missing or empty signed-in IDs return false;
- missing or empty saved-row owner IDs return false.

This automation proves only the pure ownership comparison. It does not prove
Supabase RLS, session verification, database writes, or browser behavior.

### Database schema and migration status

- `public.saved_properties` migration work is not recorded as applied.
- The Saved Properties data-model document identifies a repository/live schema
  discrepancy: the app's current listings implementation uses
  `public.property_listings`, while the documented live Supabase projects have
  `public.properties`.
- The existing migration needs human review and manual application; no migration
  application or database seeding was performed for this checklist.
- The existing `match_properties` function and search resources must be reused;
  no new vector or listing resources were created.

### Pending manual verification

The following checks remain pending until authorized test accounts and a
configured database are available:

- live RLS isolation for two investors;
- signed-out `/saved` redirect and private-data protection;
- save and remove from listing cards and search results;
- duplicate-save prevention;
- pending, failure, and only-own-row-removal behavior;
- live “More like this” recommendations;
- live `saved_properties` table, policies, and foreign-key behavior.

No manual live-database or live-RLS check is claimed to have passed. Source
review and unit tests provide code-level evidence only.
