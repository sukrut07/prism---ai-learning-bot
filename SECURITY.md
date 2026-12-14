# Security and limitations

The API checks ownership for private notebook routes, hashes passwords and session tokens, and sets HTTP-only SameSite cookies. Configure COOKIE_SECURE=1 with HTTPS. Source and model text is rendered as React text. SVG export escapes text. Remote source import uses a fixed GitHub API host. Untrusted programs are submitted only to an explicitly configured external runner.

Configure upstream request-size limits, TLS, private database networking, backups and distributed account quotas before public deployment. The development API uses a per-process rate limit. Document parsing, OCR and media encoding need constrained worker isolation and production load testing. Usernames currently have no recovery or verification workflow. Device uploads are short-lived bearer grants. Review the selected external provider's data handling before submitting private coursework.

Notebook deletion is available through the authenticated API. Automated retention, institution administration, third-party security review and complete privacy lifecycle management remain pending.

Public previews use sanitized lesson snapshots. Private learning mutations require current ownership and a matching revision. Classroom membership grants access to assignment text. Search is scoped to owned notebooks and notes. YouTube embeds use a fixed privacy-enhanced host, validated IDs and a sandbox. Canvas content uses a schema allowlist and React text rendering. Hidden challenges return aggregate results. Treat recorded focus intervals and client-reported checklists as self-reported activity.

## Sharing and external processing

| Action | Who receives data | What to review |
| --- | --- | --- |
| Share notebook | Authenticated members with a valid invitation | Existing and future eligible materials become readable. Removing a member cannot recall downloaded copies. |
| Open drawing challenge | Current and future notebook members | Clear sensitive marks before sharing. Closing the board stops future access. |
| Store a vault attachment | The application database and its backups | Base64 is an encoding. Configure storage encryption and retention at deployment. |
| Request AI feedback | The configured model provider | Review the selected text, excerpts or board snapshot before submission. |
| Use browser dictation or selection | Speech provider or browser history, depending on the feature | Obtain transcription permission. Avoid sensitive excerpts in URL fragments. |

[Permission tests](backend/tests/test_workspace.py) exercise disabled invitations, revoked membership, closed boards and private downloads. Crawler exclusions cannot replace those checks.
