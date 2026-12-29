# AI Vision for PSA Grading

Unofficial sports-card condition estimator. Upload a photo and the app measures centering and looks for corner, edge, and surface wear. Results are educational estimates on a PSA-style 7–10 scale. They are **not** PSA grades and they are not a substitute for professional grading.

The original repository was a README plus dependency manifests. This tree now contains a runnable Next.js app, a Python heuristic/training package, tests, and CI.

## What you can run today

- Browser app: drag-and-drop or file-picker upload, photo-quality checks, subgrades, local history
- Python CLI: same heuristic pipeline for a photo on disk
- Optional training script: EfficientNetB0, only if you supply labeled photos

No trained weights are bundled. No accuracy percentage is claimed.

## Repository layout

```
frontend/          Next.js 15 app (TypeScript, Tailwind)
model/             Python package, CLI, optional trainer
supabase/          Proposed schema notes only; not wired up
docs/AUDIT-2026-12.md
.github/workflows/ci.yml
```

## Prerequisites

- Node.js 20 or newer
- Python 3.12 or newer
- npm

## Frontend

```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint via Next.js |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |

Copy `frontend/.env.example` only if you later add Supabase. The current app does not call a backend. Estimates stay in `localStorage`.

## Model / CLI

Heuristic path (no TensorFlow required):

```bash
cd model
python3 -m pip install -r requirements-ci.txt
python3 predict.py /path/to/card.jpg
python3 -m pytest -q
python3 -m ruff check psa_grader tests train.py predict.py
```

Training path:

```bash
cd model
python3 -m pip install -r requirements.txt
# Add photos under data/7, data/8, data/9, data/10. See data/README.md.
python3 train.py --data-dir data
```

`train.py` exits with a clear error if the dataset is missing. It does not download images.

## How the estimate is produced

1. Reject unsupported file types and oversized files.
2. Check resolution, portrait framing, exposure, and blur.
3. Detect the card against the background and measure border widths.
4. Score corners, edges, and surface with local contrast heuristics.
5. Combine subgrades, capping the average by the worst attribute.
6. Report confidence from photo quality, not from a measured accuracy rate.

Photograph one card in portrait orientation, with even light and the full border visible.

## CI

GitHub Actions workflow `.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

- Frontend: install, lint, typecheck, test, build
- Model: install CI deps, Ruff, compileall, pytest

## Security notes

- Next.js is pinned to 15.5.31, the Maintenance LTS line patched in the December 2026 security release. Next.js 14 has no patched release for those advisories.
- Image optimization is disabled (`images.unoptimized`) because uploads stay in the browser.
- Do not commit secrets. This repo does not need API keys to run.

## License

MIT. See [LICENSE](LICENSE).
