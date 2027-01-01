import { Link } from "react-router-dom";
import { Figure } from "../components/Figure";
import { exercises } from "../content";
import { ui, useLang } from "../i18n";

export function Home() {
  const { t } = useLang();
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">{t(ui.tagline)}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">{t(ui.intro)}</p>
      <h2 className="mt-12 text-xl font-bold">{t(ui.catalogue)}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {exercises.map((e) => (
          <li key={e.id} className="grid gap-6 py-6 sm:grid-cols-[14rem_1fr] sm:items-center">
            <div className="h-56">
              <Figure drawing={e.steps[2].drawing} label={t(e.name)} />
            </div>
            <div>
              <h3 className="text-2xl font-bold">{t(e.name)}</h3>
              <p className="mt-1 max-w-prose">{t(e.summary)}</p>
              <p className="mt-1 text-muted">{t(e.muscles)}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to={`/exercises/${e.id}`} className="button">{t(ui.learn)}</Link>
                <Link to={`/exercises/${e.id}/analyze`} className="button-quiet">{t(ui.analyze)}</Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
