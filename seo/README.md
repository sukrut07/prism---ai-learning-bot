# Public discovery

The Vite plugin publishes the files in this folder at the site root. Only the landing page and the read-only Graph Algorithms preview are public search results by design.

| URL | Source | Purpose |
| --- | --- | --- |
| /robots.txt | [robots.txt](robots.txt) | Crawler access rules and sitemap URL |
| /llms.txt | [llms.txt](llms.txt) | Public pages, setup, evidence and feature limitations |
| /robot.md | [robot.md](robot.md) | Human-readable guide to crawler policy |
| /sitemap.xml | [plugin.ts](plugin.ts) | Public canonical URLs generated from the page registry |
| /manifest.webmanifest | [Vite config](../vite.config.ts) | App identity and install icons |

[Page metadata](../src/seo/metadata.ts) supplies titles, descriptions, canonical URLs, Open Graph, a summary card and JSON-LD for both the initial HTML and client navigation. The server routes are defined in [frontend.py](../backend/frontend.py). Adding an indexable page requires a corresponding public route, HTML output and browser test.

## Release checklist

1. Set `PUBLIC_SITE_URL` to the actual HTTPS origin before building. Omit paths, credentials, query strings and fragments. Unset values use loopback during local development and testing.
2. Run `npm run build` and `npm run e2e:built` using the same environment. The latter runs locally, including when canonical URLs refer to another host.
3. Serve the generated site with FastAPI. Verify that each URL above responds with its own file and the sitemap links point to the deployed host. Inspect the canonical links in the source of both public pages.
4. Check that `/workspace` returns the private HTML shell with a noindex directive and an unknown path returns HTTP 404. The API verifies sessions and notebook ownership independently of crawler settings.

Never include account names, document contents, notebook IDs or bearer links in discovery files. Keep assessment answers and private runner cases on the server.
