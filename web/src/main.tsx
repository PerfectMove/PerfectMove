import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { LangProvider, ui, useLang } from "./i18n";
import "./index.css";
import { ExercisePage } from "./pages/ExercisePage";
import { Home } from "./pages/Home";

// Loads MediaPipe, so keep it out of the catalogue bundle.
const AnalyzePage = lazy(() => import("./pages/AnalyzePage"));

function Header() {
  const { lang, setLang } = useLang();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-bold tracking-tight">PerfectMove</Link>
        <div className="flex gap-1">
          {(["pl", "en"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className="min-h-11 min-w-11 cursor-pointer rounded-md text-sm font-semibold text-muted uppercase aria-pressed:text-plate aria-pressed:underline aria-pressed:underline-offset-4"
            >
              {l}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function NotFound() {
  const { t } = useLang();
  return <p>{t(ui.notFound)}</p>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <BrowserRouter>
        <Header />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <Suspense>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/exercises/:id" element={<ExercisePage />} />
              <Route path="/exercises/:id/analyze" element={<AnalyzePage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </BrowserRouter>
    </LangProvider>
  </StrictMode>,
);
