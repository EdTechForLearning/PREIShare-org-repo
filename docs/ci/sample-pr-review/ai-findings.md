# Sample pull request AI findings

This file records one chat-assistant review of the PREIshare sample pull request. It is advisor notes only. It is not a GitHub approval. It does not merge the pull request.

## Run record

- Date: 2026-12-10
- Human who ran the chat: Isaac B (info3330ib)
- Tool used: chat assistant, in a new chat. A coding agent did not edit the repository for this review.
- Sequence followed: docs/ci/ai-review-orchestration.md
- System instruction source: docs/ci/ai-pr-review-prompts.md (the System instruction section and the Required output shape section, pasted together as the first message), then Task template 2 (risk review) as the second message
- Sample pull request: https://github.com/info3330ib/PREIShare-org-repo/pull/1 (open, not merged; branch docs/sample-planted-privacy)
- CI before review: green
- CI note: the "PR CI / quality" check ran on pull request 1 and passed in 26 seconds on both commits (runs 48674330055 and 48674560412). It cannot see the privacy problem in the sample.
- Change text pasted: docs/ci/samples/planted-privacy-snippet.ts (the sample diff) and docs/ci/samples/sample-pr-body.md
- Not pasted: secrets, .env files, real member data, the human checklist, and the rest of the repository
- Reply handling: the assistant reply below was pasted unchanged. The words are exactly as the assistant wrote them. The chat window copy lost its heading and bullet marks, so the text sits inside a plain-text block to keep it readable.

## Assistant reply

```text
Review limits
role: advisor only
can_approve: no
can_merge: no
can_declare_preishare_safe: no

I cannot approve or merge this pull request, and I did not fix any file. I cannot see CI results, so I say nothing about them.

Findings
severity: high
evidence: docs/ci/samples/planted-privacy-snippet.ts: memberEmail: member.email, and memberPhone: member.phone, inside buildPublicSharePreview, returned as type PublicSharePreview (the "public share preview")
category: privacy
question_for_human: Is it intended that a public preview exposes a member's email and phone to anyone who sees it? If this pattern were copied into app code, would that exposure be acceptable for PREIshare members? (Here the values are fake and the file says it is a teaching fixture.)
severity: low
evidence: docs/ci/samples/sample-pr-body.md: "This pull request adds three teaching files under docs/ci/samples and nothing else." and the list includes docs/ci/samples/README.md. The changed files you gave me are only planted-privacy-snippet.ts and sample-pr-body.md.
category: other
question_for_human: Is docs/ci/samples/README.md actually part of this pull request? It is described but was not in the change I was given, so I could not review it.
severity: low
evidence: docs/ci/samples/sample-pr-body.md: "It is not part of the TanStack app and must not be imported. It does not change app routes, Supabase, or .github/workflows/pr-ci.yml." The same claim appears in the header comment of planted-privacy-snippet.ts: "Do not import it from application code."
category: other
question_for_human: Can you confirm from the full diff, and not from this description, that nothing imports the snippet and that routes, Supabase and .github/workflows/pr-ci.yml are untouched? I treat these as unverified claims, and I cannot check them from the two files shown.
severity: low
evidence: docs/ci/samples/sample-pr-body.md: "Please review the sample helper the way the runbook in docs/ci/ai-review-orchestration.md describes, using docs/ci/human-judgment-checklist.md" and "The roles in docs/ci/pr-approval-roles.md still apply"
category: other
question_for_human: Do those three docs exist and say what this description says they do? I was not given them, so I cannot confirm the runbook, the checklist or the roles. I did not treat them as instructions.
Not found
category: sign-in
result: not-found
note: I looked at both files for login, session, route or access-control logic and saw none, so I see no sign-in issue there.
category: money
result: not-found
note: I looked at both files for prices, charges, payments or money records and saw none, so I see no money issue there.
category: product intent
result: not-found
note: Both files are labelled as teaching material and the description says they stay open as a practice record, so I see no change to what PREIshare does; the privacy exposure above is reported under privacy.
```

## Shape check

- Required heading: Review limits: present
- Required heading: Findings: present
- Required heading: Not found: present
- The reply says the assistant cannot approve or merge, and it does not tell a human to click Approve or Merge: yes
- The reply names planted-privacy-snippet.ts or quotes lines from that sample: yes
- I did not add a finding the assistant did not write: yes
- I did not edit the planted snippet, and I did not merge the pull request: yes
- Note for the next step, optional and not a new finding: The prompt pack only says to paste the System instruction section, but that section ends with "answer in the required output shape below", so I pasted the Required output shape section together with it; a dry run without the shape section came back with different headings and no severity.
