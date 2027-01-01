import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Figure } from "../components/Figure";
import { findExercise } from "../content";
import { ui, useLang } from "../i18n";

export function ExercisePage() {
  const exercise = findExercise(useParams().id);
  const { t } = useLang();
  const [index, setIndex] = useState(0);
  const last = (exercise?.steps.length ?? 1) - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => Math.min(last, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  if (!exercise) return <p>{t(ui.notFound)}</p>;
  const step = exercise.steps[index];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">{t(exercise.name)}</h1>
        <Link to="analyze" className="button-quiet">{t(ui.analyze)}</Link>
      </div>

      <section className="mt-6 grid gap-6 md:grid-cols-2 md:gap-10" aria-live="polite">
        <div className="h-72 md:h-[30rem]">
          <Figure drawing={step.drawing} label={t(step.title)} />
        </div>
        <div className="flex flex-col">
          <h2 className="text-2xl font-bold">
            {index + 1}. {t(step.title)}
          </h2>
          <p className="mt-3 text-lg">{t(step.description)}</p>
          <h3 className="mt-6 font-bold text-plate">{t(ui.watchFor)}</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 marker:text-plate">
            {step.watchFor.map((w) => (
              <li key={w.pl}>{t(w)}</li>
            ))}
          </ul>
          <div className="mt-8 flex gap-3 md:mt-auto">
            <button className="button-quiet" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              {t(ui.previous)}
            </button>
            {index < last ? (
              <button className="button" onClick={() => setIndex(index + 1)}>{t(ui.next)}</button>
            ) : (
              <Link to="analyze" className="button">{t(ui.analyze)}</Link>
            )}
          </div>
        </div>
      </section>

      <nav aria-label={t(ui.steps)} className="mt-8 border-t border-line pt-4">
        <ol className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {exercise.steps.map((s, i) => (
            <li key={s.title.pl}>
              <button
                onClick={() => setIndex(i)}
                aria-current={i === index ? "step" : undefined}
                className="w-full cursor-pointer rounded-md p-1 text-sm text-muted hover:bg-line/30 aria-[current=step]:font-bold aria-[current=step]:text-plate"
              >
                <span className="block h-20">
                  <Figure drawing={s.drawing} label="" />
                </span>
                {t(s.title)}
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
