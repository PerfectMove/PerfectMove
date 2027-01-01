# PerfectMove

Website with step-by-step exercise guides and technique checks from a recorded set.
Polish and English. The first exercise is the **deadlift**.

## How it works

- **Catalogue.** `web/src/content/` holds the steps. Drawings are generated from joint angles (`web/src/components/Figure.tsx`).
- **Video analysis runs in the browser.** MediaPipe Pose finds the body in 15 frames per second, and `web/src/analysis/deadlift.ts` applies the rules. The video does not leave the device.
- **AI comment (optional).** The browser sends only the measurements to `POST /api/coaching`, and Claude explains them. Without `ANTHROPIC_API_KEY` no comment is requested or shown, and the rest of the site works the same.

| Deadlift check | Passes when |
|---|---|
| Starting position | knee angle 75–150° and torso lean ≤ 85° at liftoff |
| Hips and shoulders rise together | torso tips ≤ 8° further forward after liftoff |
| Bar close to the body | hands ≤ 25% of leg length in front of mid-foot for most of the pull |
| Full lockout | hip angle ≥ 160° and knee angle ≥ 155° |
| No leaning back | backward lean ≤ 15° |
| Controlled lowering | ≥ 0.45 s |

Back rounding is not judged, because the pose model has no spine points. Checks are skipped when a plate hides the legs at the start.

### Checked on real recordings

The thresholds (`RULES`) were tuned on subjects S01–S05 of the [MyDeadlift dataset](https://data.mendeley.com/datasets/w5prmmxyt9/1) (191 single-rep side-view videos of 7 men, CC BY 4.0). Results for S06 and S07:

| Label | Videos | Starting position flagged |
|---|---|---|
| Correct | 19 | 2 (2 more not graded) |
| Knees beyond toes | 20 | 19 |
| Rounded back | 17 | 17, because the torso was almost horizontal, not because rounding was seen |

- The bar check raised no alarm on the 17 correct lifts it graded.
- 4 of the 191 videos were rejected. In the one inspected frame by frame for each error type, the model had followed a bystander.
- The lean-back limit was set after seeing S06, so its result there is not independent.
- The dataset has no examples of a drifting bar, hips rising first, a short lockout, leaning back or a dropped bar. Those checks are only known not to raise many false alarms.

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
