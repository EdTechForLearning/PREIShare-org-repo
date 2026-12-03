# Saved Properties sponsor demo — Sprint 7, Topic 2

This is a rehearsal plan for the existing PREIshare application. The outcomes
below are expected from the inspected interface, not observations from a live
rehearsal.

## Sponsor demo purpose

Show how a signed-in investor can maintain a private shortlist of properties
they are interested in. The current feature branch is
`feature/saved-properties`. Saved Properties is not yet live on Production.

## Demo preparation

- Use the existing PREIshare application and its existing login page.
- Prepare two separate investor accounts, Investor A and Investor B, for the
  privacy demonstration. Do not include account credentials or secrets in this
  script or show them to the sponsor.
- Use existing property listings; do not create listings for the demo.
- Keep Investor A's and Investor B's sessions separate. Sign out between
  accounts using an existing app control if available, or use separate browser
  profiles so the accounts do not share a session.
- The login screen currently says “Sponsor login”; this is its visible
  wording, not a change to the feature's intended investor audience.

## Sponsor talk track

At each step, treat the stated result as an expectation to check during
rehearsal. If the screen differs or an action fails, describe that accurately
and do not present the expected result as already verified.

### 1. Sign in as Investor A

- **Do:** While signed out, open `/saved`; the existing route redirects to the
  existing login page. Enter Investor A's prepared account details and click
  **Sign in**. Do not show or record the credentials.
- **Expected:** The page is headed **Sponsor login**, has **Email** and
  **Password** fields, and the button says **Sign in** (or **Signing in…**
  while submitting). On successful sign-in, continue in that account's
  existing app session.
- **Say:** “I’ll start with one investor’s account so we can see that
  investor’s own shortlist.”
- **Privacy:** Signing in establishes the account context for the private
  shortlist; the login screen alone does not prove database isolation.

### 2. Find an existing property

- **Do:** Find a property using the existing listings interface and choose a
  property card. The card displays its listing title and details. A search
  route also exists, but do not rely on a Save control in search results unless
  that integration has first been confirmed.
- **Expected:** On a card rendered by `ListingCard`, the save control is
  **Save** before saving.
- **Say:** “I’m choosing a property that already appears in PREIshare.”
- **Privacy:** The listing is an existing property; this step does not make
  the shared listing itself part of a public shortlist.

### 3. Save the property

- **Do:** On Investor A's property card, click **Save** once and wait for the
  action to finish.
- **Expected:** The button may show **Saving…** while the request is pending;
  after a successful save, its label is **Saved — Remove**. If the update
  fails, the interface says **We could not update your shortlist. Nothing was
  changed. Please try again.** Do not call it saved unless the successful
  state is visible and confirmed.
- **Say:** “This adds the property to Investor A’s shortlist, rather than
  changing the listing for everyone.”
- **Privacy:** The intended shortlist belongs to the signed-in investor; a
  visible button change by itself is not evidence that the database enforces
  that ownership.

### 4. Open Saved

- **Do:** Click **Saved** in the existing navigation and confirm the address
  is `/saved`.
- **Expected:** The page heading is **Saved properties** and, if the save
  succeeded and the page loads, Investor A's saved property appears. A
  signed-out visitor is redirected to `/login`.
- **Say:** “Here is the list attached to the account I signed in with.”
- **Privacy:** The `/saved` page checks for a signed-in user and loads that
  session's shortlist; do not enter or display a user ID.

### 5. Demonstrate More Like This

- **Do:** On the saved property, wait for the existing similarity lookup to
  finish.
- **Expected:** While waiting, the message is **Looking for similar
  listings…**. If matches are returned, the heading is **More like this** and
  up to three similar listing titles appear. Other possible visible outcomes
  are **No similar listings yet.** or **Similar listings could not be loaded.
  Try again later.** Do not promise recommendations before they appear.
- **Say:** “This looks for similar listings using the search capability the
  app already has.”
- **Privacy:** Similar listing suggestions are not another investor’s saved
  list; the shortlist remains associated with the signed-in account.

### 6. Sign in separately as Investor B

- **Do:** End or separate Investor A's session without sharing it, then use
  the existing login page to sign in as Investor B and open `/saved`.
- **Expected:** Investor A's saved property should not appear in Investor B's
  **Saved properties** list. Investor B may see their own saved properties.
  This is an expected result to verify, not a confirmed live result.
- **Say:** “Now we’re looking from a different investor’s account; Investor
  A’s shortlist should not come along with us.”
- **Privacy:** Each investor should see only their own shortlist, enforced by
  account ownership rather than by hiding a screen control.

### 7. Return to Investor A and remove the property

- **Do:** Sign back in as Investor A and return to the property card used in
  beat 3. Click **Saved — Remove** only if that is the label currently shown.
  Wait for the action to finish. If the control instead says **Save**, stop:
  the current card initializes as unsaved, so do not imply that removal has
  succeeded.
- **Expected:** A pending removal may show **Removing…**; after a successful
  removal the button returns to **Save**. A failed update shows **We could
  not update your shortlist. Nothing was changed. Please try again.** The
  `/saved` page itself does not currently render a Remove control.
- **Say:** “I’m removing this property from Investor A’s shortlist, not
  deleting the listing for everyone.”
- **Privacy:** The intended change removes Investor A's own saved entry; it
  should not change another investor's shortlist or the shared listing.

### 8. Show the empty list

- **Do:** As Investor A, open or refresh `/saved` after confirming the removal.
- **Expected:** If no saved properties remain, the page says **You have not
  saved any properties yet.** and offers **Search properties**. This is the
  expected empty state, not an observed rehearsal result.
- **Say:** “With no properties saved, the shortlist is empty and ready for
  this investor to use again.”
- **Privacy:** An empty list is still Investor A's account-specific view; it
  does not expose or clear another investor's saved properties.

## Click map

| Demo beat | Action or visible control | Existing source file path |
|---|---|---|
| 1. Sign in as Investor A | Open `/saved`; signed-out visitors are redirected to the existing login page; use **Email**, **Password**, **Sign in** | `src/routes/saved.tsx` |
| 2. Find an existing property | Existing property card and listing details | `src/components/listings/ListingCard.tsx` |
| 3. Save the property | **Save**, then expected **Saved — Remove** state | `src/components/listings/SavePropertyButton.tsx`; `src/components/listings/ListingCard.tsx` |
| 4. Open Saved | Navigation **Saved**; `/saved`; heading **Saved properties** | `src/components/layout/navConfig.ts`; `src/routes/saved.tsx` |
| 5. Demonstrate More Like This | Loading, results heading, or empty/error message | `src/routes/saved.tsx`; `src/components/saved/MoreLikeThis.tsx` |
| 6. Sign in separately as Investor B | Open `/saved`; signed-out visitors are redirected to the existing login page; use the existing login form, then open `/saved` | `src/routes/saved.tsx` |
| 7. Return to Investor A and remove | **Saved — Remove**, if that state is visible | `src/components/listings/SavePropertyButton.tsx`; `src/components/listings/ListingCard.tsx` |
| 8. Show the empty list | **You have not saved any properties yet.** | `src/routes/saved.tsx` |

`src/components/search/SearchResults.tsx` was requested for inspection but
does not exist at that path. No shared `SavePropertyButton` integration in
search results can therefore be confirmed; use a visible listing card for the
save demonstration unless search integration is verified separately.

## What not to claim

- Saved Properties is not yet live on Production.
- No new application or hosting project was created.
- No second embedding column or similarity function was created.
- Hiding a button is not what protects investor privacy.
- Passing automated tests does not prove that live database isolation works.
- Do not claim successful Save, Remove, recommendations, or investor
  isolation before the rehearsal verifies them.

## Known limitations

- **Schema discrepancy:** The feature brief refers to `public.property_listings`,
  while the delivery plan records that the documented live schema identifies
  `public.properties` as the existing foreign-key target. This discrepancy is
  unresolved here; do not assume the schemas match or recreate either table.
- **Migration status:** The delivery plan does not confirm that the
  `saved_properties` migration has been applied to the database used by
  Production. Confirm its status with the database owner before relying on
  live Save or Remove behavior.
- **Search integration:** `src/components/search/SearchResults.tsx` is absent,
  so the requested shared Save control integration cannot be checked or
  claimed.
- **Remove control/state:** `src/routes/saved.tsx` renders no Remove button.
  `ListingCard` currently passes `initiallySaved={false}` to
  `SavePropertyButton`, which initializes its state from that value. After
  returning to a card, the **Saved — Remove** label is not assured; verify the
  control before attempting to demonstrate removal.
- **Observed versus expected:** No live rehearsal, database migration status,
  successful save/removal, recommendation result, or two-investor isolation
  result is recorded in this plan. The phrases under “Expected” describe what
  the inspected components display under their stated conditions, not
  confirmed live behavior.

This document is a plan for the rehearsal, not a record of completed live
testing.
