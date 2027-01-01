# PerfectMove

Website with step-by-step exercise guides and technique checks from a recorded set.
Polish and English. The first exercise is the **deadlift**.

## How it works

- **Catalogue.** `web/src/content/` holds the steps. Drawings are generated from joint angles (`web/src/components/Figure.tsx`).
- **Video analysis runs in the browser.** MediaPipe Pose finds the body in 15 frames per second, and `web/src/analysis/deadlift.ts` applies the rules. The video does not leave the device.
- **AI comment (optional).** The browser sends only the measurements to `POST /api/coaching`, and Claude explains them. Without `ANTHROPIC_API_KEY` no comment is requested or shown, and the rest of the site works the same.

| Deadlift check | Passes when |
|---|---|
| Starting position | knee angle 75–150° and torso lean ≤ 78° at liftoff |
| Hips and shoulders rise together | torso tips ≤ 8° further forward after liftoff |
| Bar close to the body | hands ≤ 15% of leg length in front of mid-foot |
| Full lockout | hip angle ≥ 168° and knee angle ≥ 165° |
| No leaning back | backward lean ≤ 10° |
| Controlled lowering | ≥ 0.7 s |

The thresholds (`RULES`) are starting points that have **not been checked on real footage**. Back rounding is not judged, because the pose model has no spine points.

## Run it

```bash
cd web && npm install && npm run dev      # http://localhost:5173
npm test                                  # analysis rules, synthetic movement

# In the repository root, for the AI comment
pip install -r server/requirements-dev.txt
export ANTHROPIC_API_KEY=...              # optional
uvicorn server.app:app_factory --factory --port 8000
python -m pytest server
```

`docker build -t perfectmove .` builds one image with the site and the API, meant for Cloud Run.

**Do not deploy publicly with `ANTHROPIC_API_KEY` set yet.** There are no accounts or per-user limits, so anyone could run up the API bill.

## Earlier version

`backend/` is the earlier server-side squat analysis. The website does not use it. It stays until the squat rules are moved to `web/`.
