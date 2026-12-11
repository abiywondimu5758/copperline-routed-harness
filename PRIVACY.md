# Privacy and evidence handling

Private server addresses, SSH usernames/hostnames, tailnet identifiers, private connection URLs and personal host filesystem prefixes are excluded from this repository and downloadable package. Connection settings live outside the project in a mode-0600 local file inside a mode-0700 directory. No private key, password or real API token is stored in the project. Public package/provider URLs and harmless loopback fixture addresses remain for reproducibility.

Evidence redactions replace private identifiers and personal absolute path prefixes with explicit placeholders. Timing, token counts, verdicts, model identities, digests and event ordering are preserved. Redacted logs are not represented as byte-identical original logs; regenerate runtime configs rather than replaying redacted absolute paths. Model/platform versions remain because they are material evaluation evidence.

Future evaluation logs must pass the privacy scrub and secret audit before a commit or package is produced. External connection details must be supplied through COPPERLINE_PRIVATE_CONFIG or private runtime environment, not checked-in constants. The repository uses a project pseudonym for Git author/committer metadata. No repository has been pushed or published.

Previously sent chat messages and user screenshots are outside the repository and cannot be erased by editing project files. The project scrub does not claim to remove them from chat history.
