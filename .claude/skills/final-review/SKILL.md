---
name: final-review
description: Use before declaring the project complete. Audits scope, quality, readability and verification.
---

# Final review checklist

1. Go through every requirement in `docs/SPEC.md` and name the code and the test that confirm it. Anything without both is unfinished.
2. Confirm that every row in `docs/DECISIONS.md` is either implemented or rejected by the user. No Proposed rows remain.
3. Sign in as an Admin and as an agent in a real browser and use every screen in both themes, on a phone and a desktop width.
4. Try to reach another agent's ticket directly through the API.
5. Check that changing a ticket on one screen updates the list, board, history and dashboard.
6. Check the layer boundaries on both sides, that axios appears only in `services`, and that Zustand holds no server data.
7. Read five random files as someone new to the project. Rename whatever needs a second look, and remove abstractions with a single use that `docs/ARCHITECTURE.md` does not require.
8. Search for secrets, debug output, unfinished TODOs, unused dependencies, dead code and accidental files.
9. Run the read-only `test-reviewer` and resolve critical and high findings.
10. Run every quality gate and record the actual results.
11. Follow the README from a clean checkout. It must contain: requirements, setup, demo accounts, commands, architecture in brief, business rules, and decisions with trade-offs.
12. If there are commits, check `git log --format=full`: the author and committer are the owner, with no AI attribution anywhere.
13. Update `docs/PROGRESS.md`.

Do not report completion while a requirement is unmet. State precisely what is unfinished or unverified.
