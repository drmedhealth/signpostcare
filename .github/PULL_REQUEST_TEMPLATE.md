## Summary

<!-- What does this change and why? Link related issues (e.g. Closes #123). -->

## Type of change

- [ ] Bug fix
- [ ] Feature
- [ ] Pack content (new pack or clinical change)
- [ ] Refactor / tooling
- [ ] Documentation

## Checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass locally
- [ ] Tests added or updated (packs: TriageBench vignettes for every new red flag)
- [ ] No identifiers, free text, storage of answers, analytics or host-page events added (AGENTS.md)
- [ ] Wording is care navigation only (see the banned terms in AGENTS.md)
- [ ] UI checked in light **and** dark themes, keyboard-only, screen reader, reduced motion and 3D off
- [ ] No secrets, keys or personal health data in code, tests or screenshots
- [ ] `CHANGELOG.md` updated under "Unreleased" if user-facing

### Pack changes only

- [ ] Version bumped; `review.status` is `draft` (new or incomplete), `released` (complete,
      guideline-sourced, TriageBench passes) or `clinician-reviewed` (named sign-off on this version)
- [ ] For `clinician-reviewed`: reviewer (name, credentials) named in the linked issue
- [ ] Sources listed in `review.sources`

## Screenshots

<!-- For UI changes, include light and dark screenshots. -->
