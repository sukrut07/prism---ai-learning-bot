# PRISM academic workspace

PRISM combines an interactive optics landing page with private academic notebooks. Import a document, look up a passage, edit a presentation based on the source, export it, then practice weighted graph questions in the same notebook.

## Run locally

Use Node 24 and Python 3.11. From the repository root:

```sh
npm ci
python3.11 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m uvicorn backend.main:app --port 8765
```

In separate terminals, run `npm run dev` and `.venv/bin/python -m backend.worker`. Open [the workspace](http://127.0.0.1:5173/workspace), create an account and choose **Create DSA demo notebook**. In Tutor & research, choose **Find source passages** and enter “Dijkstra”. Open a passage, then use Creation studio to edit and export a slide deck.

Configure provider credentials in the API and worker environments to use Gemini, YouTube or Judge0. The browser never needs their keys. See [deployment](DEPLOYMENT.md), [feature status](FEATURE_REGISTER.md), [test commands](TESTING.md) and [security limitations](SECURITY.md).
