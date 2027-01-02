## User-visible result

What can the user do now? Which device do they use, and what should they see?

## Verification

- [ ] Link the automated test for the requested outcome. For a fix, explain how to reproduce the previous failure.
- [ ] Check the relevant failure or recovery path, such as denial, disconnect or retry.
- [ ] Run `node tests/verify.mjs` and record the result.

For hardware-dependent changes, list the devices tested, the observed result and anything still simulated or untested. Keep identifiers, captures, network details and private media out of this PR. For docs-only changes, mark inapplicable checks accordingly.
