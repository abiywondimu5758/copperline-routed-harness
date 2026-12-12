# Assignment 12856: publication and submission checklist

Deadline shown in the supplied screenshots: Saturday 12 December 2026, 11 PM EAT. The portal requests a GitHub repository link. No automatic submission or publication has been performed.

1. Publish the actual repository root, with src/, tests/, policy.json, documentation, runs/ and traces/ visible at the top level. Do not publish a wrapper directory containing only a ZIP or Git bundle. Do not copy upstream Pi source into the repository.
2. Push the complete preserved Git history so the pre-run prediction commit is reachable. FINAL-COMMIT.txt identifies the source commit packaged in the ZIP. The bundle is for restoring history, not for the grader to open in place of source files.
3. Confirm the grader can access the repository. For a private repository, the course's grader needs access according to its instructions. A successful push under your own account alone does not prove grader access.
4. Open the commit on GitHub and confirm src/extension.js, src/router.js, README.md and GRADER-GUIDE.md are readable. Run python3 scripts/verify-submission.py --commit HEAD before publication. Check the exact remote commit matches the package commit.
5. In the required GitHub link field use the repository URL. If the portal accepts a commit URL, use the exact /tree/<commit> view; otherwise include the exact commit in the attached submission note. Do not guess a repository URL.
6. Optional attachment: the final ZIP or a concise submission note, if supported. Attachments supplement the GitHub source link. The submission note should point to GRADER-GUIDE.md, RESULTS.md and KNOWN_GAPS.md and label v2 partial.
7. Preview carefully. Confirm assignment 12856, repository URL and commit, then submit yourself. Keep the confirmation for your records.

Suggested note, after publication:

“Copperline Week 1 Final. Repository: [insert actual URL]. Commit: [insert FINAL-COMMIT.txt value]. Start with GRADER-GUIDE.md for criterion-by-criterion source/test/result links. src/ is at repository root. Original A/B/Best results are preserved in RESULTS.md; completed v1 and partial v2 are labeled separately. Known limitations and incomplete accounting are disclosed. Upstream Pi is installed from its pinned package, not copied into this repository. Local-model/provider-price exception was approved according to the coordinator confirmation I reported.”

Do not assert a complete v2 matrix or an 80+ expected grade. Interview explanations must agree with recorded evidence.

Publication destination: https://github.com/abiywondimu5758/copperline-routed-harness. Use the final remotely verified commit, which may be newer than an earlier ZIP snapshot.

## Final evidence review before Preview

Read the repository at the exact commit you intend to submit. Confirm root src/ files, the grader guide, original result manifest and known gaps are visible. Check that any supporting note uses the same commit and still calls v2 partial. The interview should explain actual recorded choices and limitations rather than the behavior of an unrelated fixture. Extended study material is indexed in docs/README.md. A polished attachment cannot compensate for an inaccessible or incorrect GitHub link.
