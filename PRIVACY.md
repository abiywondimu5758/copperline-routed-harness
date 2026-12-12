# Privacy and evidence handling

Private server addresses, SSH usernames/hostnames, tailnet identifiers, private connection URLs and personal host filesystem prefixes are excluded from this repository and downloadable package. Connection settings live outside the project in a mode-0600 local file inside a mode-0700 directory. No private key, password or real API token is stored in the project. Public package/provider URLs and harmless loopback fixture addresses remain for reproducibility.

Evidence redactions replace private identifiers and personal absolute path prefixes with explicit placeholders. Timing, token counts, verdicts, model identities, digests and event ordering are preserved. Redacted logs are not represented as byte-identical original logs; regenerate runtime configs rather than replaying redacted absolute paths. Model/platform versions remain because they are material evaluation evidence.

Future evaluation logs must pass the privacy scrub and secret audit before a commit or package is produced. External connection details must be supplied through COPPERLINE_PRIVATE_CONFIG or private runtime environment, not checked-in constants. The repository uses a project pseudonym for Git author/committer metadata. The repository has now been published at the user-authorized GitHub destination after a full reachable-history audit. Earlier archived documents describe their historical unpublished state.

Previously sent chat messages and user screenshots are outside the repository and cannot be erased by editing project files. The project scrub does not claim to remove them from chat history.

## Current tree versus full history

Ignoring a private file today does not remove it from an earlier commit. The publication audit therefore scans reachable commit, tree and blob objects, including historical text, and compares against the private deployment settings without printing those values. The targeted audit includes private address/home-path patterns and recognizable credential markers. No matching finding was returned before the authorized push. This does not establish that every possible secret format is detectable.

## Preservation and redaction

Raw result numbers and private deployment metadata have different roles. Verifier reward, counts, latency and event order are evaluation evidence. Server routes and personal paths are deployment identifiers and are replaced by explicit placeholders in export copies. Authentication artifacts are omitted and named in the privacy-export check. Frozen hashes retain visibility into the omission rather than falsely asserting every original file was packaged.

Never place a real connection file in outputs/, the repository, a task prompt or a screenshot intended for publication. Keep it external with restrictive permissions and refer to it through the supported environment variable. Publishing a generated bundle or ZIP is not needed for the GitHub source deliverable; the source repository already carries its history.

## Operational caution

The scope of this privacy process is the exported repository and its reachable history. It does not erase past chat messages, user screenshots or external copies. A detected secret would require stopping publication, removing it from the relevant history and considering credential rotation. No such matching secret was found in the targeted scan for this publication.
