import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { analyzeDeadlift } from "../analysis/deadlift";
import { extractPose } from "../analysis/pose";
import { AnalysisError, type Report, type Status } from "../analysis/types";
import { findExercise } from "../content";
import { checkText, errors, statusLabel, ui, useLang, type Text } from "../i18n";

type State =
  | { kind: "idle" }
  | { kind: "running"; progress: number }
  | { kind: "error"; message: Text }
  | { kind: "done"; report: Report };

const STATUS_COLOR: Record<Status, string> = {
  pass: "text-good",
  warn: "text-warn",
  fail: "text-bad",
  skipped: "text-muted",
};

/** False until the server confirms that it has an API key, so nothing is sent or shown without one. */
function useCoachingEnabled() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((config) => setEnabled(config?.coaching === true))
      .catch(() => {});
  }, []);
  return enabled;
}

/** Optional AI comment. Only the measurements are sent, never the video. */
function CoachComment({ report }: { report: Report }) {
  const { lang, t } = useLang();
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setText(null);
    fetch("/api/coaching", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        exercise: report.exercise,
        language: lang,
        rep_count: report.reps.length,
        score: report.score,
        checks: report.checks,
      }),
      signal: abort.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => setText(body?.text ?? null))
      .catch(() => {})
      .finally(() => !abort.signal.aborted && setLoading(false));
    return () => abort.abort();
  }, [report, lang]);

  if (!loading && !text) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{t(ui.coach)}</h2>
      <p className="mt-2 max-w-prose whitespace-pre-line">{text ?? t(ui.coachLoading)}</p>
    </section>
  );
}

function Results({ report, seek, coaching }: { report: Report; seek: (time: number) => void; coaching: boolean }) {
  const { t } = useLang();
  return (
    <div>
      <h2 className="text-2xl font-bold">
        {t(ui.result)}: {report.score}/100
      </h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {report.checks.map((c) => {
          const text = checkText[c.id];
          return (
            <li key={c.id} className="py-3">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-bold">{t(text.title)}</h3>
                <span className={`shrink-0 text-sm font-semibold ${STATUS_COLOR[c.status]}`}>
                  {t(statusLabel[c.status])}
                </span>
              </div>
              {c.value !== undefined && <p className="text-muted">{t(text.detail(c.value))}</p>}
              {c.status === "skipped" && <p className="text-muted">{t(ui.notVisible)}</p>}
              {c.reps.length > 0 && c.value !== undefined && (
                <>
                  <p className="mt-1">{t(text.tip(c.value))}</p>
                  <p className="mt-1 text-sm text-muted">{t(ui.inReps)}: {c.reps.join(", ")}</p>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <h3 className="mt-6 font-bold">{t(ui.reps)}</h3>
      <ul className="mt-2 space-y-2">
        {report.reps.map((r) => (
          <li key={r.number} className="flex items-center gap-3">
            <span className="w-6 font-semibold">{r.number}.</span>
            <button className="button-quiet" onClick={() => seek(r.liftoff)}>{t(ui.liftoff)}</button>
            <button className="button-quiet" onClick={() => seek(r.lockout)}>{t(ui.lockout)}</button>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-prose text-sm text-muted">{t(ui.limits)}</p>
      {coaching && <CoachComment report={report} />}
    </div>
  );
}

export default function AnalyzePage() {
  const exercise = findExercise(useParams().id);
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const coaching = useCoachingEnabled();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!url) return;
    const abort = new AbortController();
    const update = (next: State) => !abort.signal.aborted && setState(next);
    update({ kind: "running", progress: 0 });
    extractPose(url, (progress) => update({ kind: "running", progress }), abort.signal)
      .then((frames) => update({ kind: "done", report: analyzeDeadlift(frames) }))
      .catch((e) => {
        if (!(e instanceof AnalysisError) && !abort.signal.aborted) console.error(e);
        update({ kind: "error", message: e instanceof AnalysisError ? errors[e.code] : ui.failed });
      });
    return () => abort.abort();
  }, [url]);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  if (!exercise) return <p>{t(ui.notFound)}</p>;

  const seek = (time: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = time;
    video.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">
        {t(exercise.name)}: {t(ui.analyze).toLowerCase()}
      </h1>
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-10">
        <div>
          {url && (
            <video ref={videoRef} src={url} controls playsInline muted className="mb-4 max-h-[70vh] w-full bg-ink" />
          )}
          <label className={`${url ? "button-quiet" : "button"} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-plate`}>
            {t(url ? ui.chooseAnother : ui.chooseVideo)}
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setUrl(URL.createObjectURL(file));
                e.target.value = "";
              }}
            />
          </label>
          <p className="mt-3 text-sm text-muted">{t(ui.privacy)} {coaching && t(ui.privacyCoach)}</p>
        </div>

        <div aria-live="polite">
          {state.kind === "running" && (
            <>
              <p className="font-semibold">
                {state.progress === 0
                  ? t(ui.loadingModel)
                  : `${t(ui.analyzing)}: ${Math.round(state.progress * 100)}%`}
              </p>
              <progress value={state.progress} className="mt-2 h-2 w-full accent-plate" />
            </>
          )}
          {state.kind === "error" && <p role="alert" className="mb-6 font-semibold text-bad">{t(state.message)}</p>}
          {state.kind === "done" ? (
            <Results report={state.report} seek={seek} coaching={coaching} />
          ) : (
            state.kind !== "running" && (
              <>
                <h2 className="text-xl font-bold">{t(ui.howToFilm)}</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-plate">
                  {exercise.filmingTips.map((tip) => (
                    <li key={tip.pl}>{t(tip)}</li>
                  ))}
                </ul>
              </>
            )
          )}
        </div>
      </div>
    </>
  );
}
