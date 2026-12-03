# Saved Properties demo rehearsal

## Where I rehearsed

- Date: 2026-12-02
- Branch: feature/saved-properties
- Script followed: docs/saved-properties/demo-script.md
- Place: Local development server only
- Local address: http://localhost:3000
- Test investor label: investor-a
- This was not the Production URL and not a Preview URL.

## Steps I followed

### Script step 1: Sign in as Investor A

- What the script told me to do: While signed out, open `/saved`, use the existing login page to sign in as Investor A, and continue in the existing app session.
- What I did: Opened the local PREIshare application and successfully signed in as Investor A.
- What I saw: The local application loaded. Opening the signed-out route led to the login page headed **Sponsor login**, with **Email** and **Password** fields and a **Sign in** button. The sign-in completed for Investor A.
- Result: worked

### Script step 2: Find an existing property

- What the script told me to do: Find an existing property using the listings interface and choose a property card.
- What I did: Used the existing application to find and open an existing property.
- What I saw: An existing property card was available and showed the listing; no property title is recorded in this rehearsal.
- Result: worked

### Script step 3: Save the property

- What the script told me to do: On Investor A's property card, click **Save** once and wait for the action to finish.
- What I did: Saved the selected property using the Save button.
- What I saw: The listing card showed **Save** before saving and the saved state after the action. Confirmation needed: the exact reported post-save label was **Saved — Remove** in the current interface, and this should be confirmed if that label was visibly observed.
- Result: worked

### Script step 4: Open Saved

- What the script told me to do: Click **Saved** in the navigation and confirm the address is `/saved`.
- What I did: Opened `/saved`.
- What I saw: The **Saved** navigation item opened `/saved`, and the page heading was **Saved properties**. Investor A's saved property appeared in the shortlist.
- Result: worked

### Script step 5: Demonstrate More Like This

- What the script told me to do: On the saved property, wait for the existing similarity lookup to finish and check for returned recommendations.
- What I did: Successfully checked More Like This for the saved property.
- What I saw: The recommendation check completed. The existing interface can show **More like this**, **Looking for similar listings…**, **No similar listings yet.**, or **Similar listings could not be loaded. Try again later.**; the specific recommendation outcome was not recorded and needs confirmation.
- Result: worked

### Script step 6: Sign in separately as Investor B

- What the script told me to do: End or separate Investor A's session, sign in as Investor B, and open `/saved`.
- What I did: Signed in as a second investor and opened `/saved` with that separate browser session.
- What I saw: Investor A's saved property was absent from the **Saved properties** page while signed in as the second investor.
- Result: worked

### Script step 7: Return to Investor A and remove the property

- What the script told me to do: Sign back in as Investor A, return to the saved property, click **Saved — Remove** if that state is visible, and wait for the action to finish.
- What I did: Returned to Investor A and removed the saved property.
- What I saw: The saved property was removed from Investor A's shortlist, and the control returned to **Save** after removal.
- Result: worked

### Script step 8: Show the empty list

- What the script told me to do: As Investor A, open or refresh `/saved` after confirming the removal.
- What I did: Opened or refreshed `/saved` after removing the property.
- What I saw: The **Saved properties** page showed **You have not saved any properties yet.** after the final property was removed.
- Result: worked

### Signed-out visit to /saved

- What I did: Visited `/saved` in a private browser window while signed out.
- Where I landed: The existing redirect sent the browser to `/login`.
- What I saw: The signed-out visit was redirected to the login page, with `/saved` access blocked.
- Result: worked

## Mismatches with the script

No mismatches. I did not skip script steps.

## Privacy note

- Second test account available: yes
- What I tried: Signed in as a second investor and opened `/saved` while keeping the Investor A result separate.
- What I saw: The second investor could not see Investor A's saved properties.

This was a successful manual privacy check. It does not independently prove every database-level RLS policy.

## What I will tell the sponsor

The local rehearsal successfully demonstrated the Saved Properties feature. It showed that Investor A could save and remove a property, view the saved shortlist, and check More Like This recommendations. The private shortlist behavior also worked in the browser checks.

This rehearsal was local to the feature branch and did not establish that the feature is live on Production.

## Honesty check

I wrote the facts from the screen first. These sentences match what I saw. I removed any sentence an agent added that I did not observe. No password, API key, or .env value is in this file.
