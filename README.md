# PRISM academic workspace

PRISM combines an interactive optics landing page with private academic notebooks. Import a document, look up a passage, edit a presentation based on the source, export it, then practice weighted graph questions in the same notebook.

## Verify the project

[Verification results](EVALUATION_REPORT.md) · [Automated checks](.github/workflows/verify.yml) · [Test instructions](TESTING.md) · [Search and crawler files](seo/README.md)

For a key-free walkthrough, open the sample, choose Dijkstra’s algorithm and step through the simulation. Sign in and make a private copy to save progress. See the [feature register](FEATURE_REGISTER.md) for tools that require external services.

## Run locally

Use Node 24 and Python 3.11. From the repository root:

```sh
npm ci
python3.11 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m uvicorn backend.main:app --port 8765
```

In separate terminals, run `npm run dev` and `.venv/bin/python -m backend.worker`. Open the [read-only preview](http://127.0.0.1:5173/sample) or sign in to the [Study Desk](http://127.0.0.1:5173/workspace). Select **Explore sample notebook** for Graph Algorithms or **Machine Learning Fundamentals** for the second course. Use **Make private copy** to record activity in your own metrics. See the [Academy walkthrough](docs/DEMO_NOTEBOOK_GUIDE.md).

Configure provider credentials in the API and worker environments to use Gemini, YouTube or Judge0. The browser never needs their keys. See [deployment](DEPLOYMENT.md), [feature status](FEATURE_REGISTER.md), [test commands](TESTING.md) and [security limitations](SECURITY.md).
