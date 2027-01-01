import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AnalysisErrorCode, CheckId, Status } from "./analysis/types";

export type Lang = "pl" | "en";
export type Text = Record<Lang, string>;

export const ui = {
  tagline: { pl: "Ćwicz z dobrą techniką", en: "Train with good form" },
  intro: {
    pl: "Poznaj ćwiczenie krok po kroku, a potem nagraj swoją serię i sprawdź, co poprawić.",
    en: "Learn an exercise step by step, then film your set and see what to improve.",
  },
  catalogue: { pl: "Ćwiczenia", en: "Exercises" },
  steps: { pl: "Kroki", en: "Steps" },
  learn: { pl: "Zobacz kroki", en: "See the steps" },
  analyze: { pl: "Przeanalizuj nagranie", en: "Analyze a recording" },
  watchFor: { pl: "Na co zwrócić uwagę", en: "What to watch for" },
  previous: { pl: "Wstecz", en: "Back" },
  next: { pl: "Dalej", en: "Next" },
  howToFilm: { pl: "Jak nagrać", en: "How to film" },
  chooseVideo: { pl: "Wybierz nagranie", en: "Choose a recording" },
  chooseAnother: { pl: "Wybierz inne nagranie", en: "Choose another recording" },
  privacy: {
    pl: "Nagranie jest analizowane na Twoim urządzeniu i nigdzie go nie wysyłamy.",
    en: "Your recording is analyzed on your device and is not sent anywhere.",
  },
  privacyCoach: {
    pl: "Do komentarza AI trafiają tylko wyniki pomiarów.",
    en: "Only the measurements are used for the AI comment.",
  },
  loadingModel: { pl: "Przygotowuję analizę…", en: "Getting ready…" },
  analyzing: { pl: "Analizuję nagranie", en: "Analyzing the recording" },
  result: { pl: "Wynik", en: "Result" },
  notVisible: {
    pl: "Na nagraniu nie widać wystarczająco tej części ruchu. Często zasłania ją talerz sztangi.",
    en: "The recording does not show this part of the lift well enough. A plate often hides it.",
  },
  reps: { pl: "Powtórzenia", en: "Reps" },
  liftoff: { pl: "Start", en: "Liftoff" },
  lockout: { pl: "Wyprost", en: "Lockout" },
  inReps: { pl: "Powtórzenia do poprawy", en: "Reps to fix" },
  coach: { pl: "Komentarz trenera AI", en: "AI coach's comment" },
  coachLoading: { pl: "Piszę komentarz…", en: "Writing a comment…" },
  limits: {
    pl: "Program nie ocenia zaokrąglenia pleców. Sprawdź je na klatce „Start”. Progi ocen są wstępne, a wynik nie zastępuje trenera ani porady medycznej.",
    en: "The program does not judge back rounding. Check it yourself on the “Liftoff” frame. The thresholds are preliminary, and the result does not replace a coach or medical advice.",
  },
  notFound: { pl: "Nie ma takiej strony.", en: "This page does not exist." },
  failed: {
    pl: "Nie udało się uruchomić analizy. Sprawdź połączenie i spróbuj ponownie.",
    en: "The analysis could not start. Check your connection and try again.",
  },
} satisfies Record<string, Text>;

export const errors: Record<AnalysisErrorCode, Text> = {
  body_not_visible: {
    pl: "Przez większość nagrania nie widać całej sylwetki. Ustaw telefon dalej i nagraj jeszcze raz.",
    en: "Your whole body is not visible for most of the recording. Move the phone back and film again.",
  },
  not_side_view: {
    pl: "Martwy ciąg oceniamy z boku. Ustaw telefon tak, aby widział Twój profil, a w tle nie było innych osób.",
    en: "We check the deadlift from the side. Place the phone so it sees your profile, with nobody else in the background.",
  },
  no_reps: {
    pl: "Nie znaleziono pełnego powtórzenia. Nagranie powinno pokazać ruch od podłogi do wyprostu, a w tle nie powinno być innych osób.",
    en: "No full rep was found. The recording should show the lift from the floor to lockout, with nobody else in the background.",
  },
  unreadable_video: {
    pl: "Przeglądarka nie może odczytać tego pliku. Spróbuj nagrania w formacie MP4.",
    en: "Your browser cannot read this file. Try an MP4 recording.",
  },
  too_long: {
    pl: "Nagranie może mieć najwyżej 60 sekund. Przytnij je do jednej serii.",
    en: "The recording can be up to 60 seconds long. Trim it to one set.",
  },
};

export const statusLabel: Record<Status, Text> = {
  pass: { pl: "Dobrze", en: "Good" },
  warn: { pl: "Do poprawy", en: "Improve" },
  fail: { pl: "Popraw najpierw", en: "Fix first" },
  skipped: { pl: "Nie oceniono", en: "Not checked" },
};

interface CheckText {
  title: Text;
  detail: (value: number) => Text;
  tip: (value: number) => Text;
}

const both = (pl: string, en: string): Text => ({ pl, en });
const percent = (v: number) => Math.max(0, v * 100).toFixed(0);

export const checkText: Record<CheckId, CheckText> = {
  start_hips: {
    title: both("Pozycja startowa", "Starting position"),
    detail: (v) =>
      both(`Kąt w kolanach przy oderwaniu sztangi: ${v.toFixed(0)}°.`, `Knee angle at liftoff: ${v.toFixed(0)}°.`),
    tip: (v) =>
      v < 75
        ? both(
            "Startujesz nisko, jak do przysiadu. Unieś biodra, aż barki znajdą się tuż przed sztangą.",
            "You start low, as in a squat. Raise your hips until your shoulders are just in front of the bar.",
          )
        : both(
            "Biodra są wysoko, a tułów prawie poziomo. Ugnij kolana, aż piszczele dotkną sztangi, i unieś klatkę.",
            "Your hips are high and your torso is almost flat. Bend your knees until your shins touch the bar and lift your chest.",
          ),
  },
  hips_first: {
    title: both("Biodra i barki ruszają razem", "Hips and shoulders rise together"),
    detail: (v) =>
      both(
        `Po oderwaniu sztangi tułów pochylił się jeszcze o ${v.toFixed(0)}°.`,
        `After liftoff your torso tipped forward by another ${v.toFixed(0)}°.`,
      ),
    tip: () =>
      both(
        "Biodra wyprzedzają barki. Napnij plecy przed startem i odpychaj podłogę nogami.",
        "Your hips rise before your shoulders. Brace your back first, then push the floor away with your legs.",
      ),
  },
  bar_path: {
    title: both("Sztanga blisko ciała", "Bar close to the body"),
    detail: (v) =>
      both(
        `Przez większość ruchu w górę dłonie były przed środkiem stopy o ${percent(v)}% długości nogi.`,
        `For most of the pull your hands were ${percent(v)}% of leg length in front of mid-foot.`,
      ),
    tip: () =>
      both(
        "Sztanga ucieka do przodu. Ściągnij barki w dół i prowadź ją wzdłuż piszczeli i ud.",
        "The bar drifts forward. Pull your shoulders down and keep it sliding along your shins and thighs.",
      ),
  },
  lockout: {
    title: both("Pełny wyprost na górze", "Full lockout"),
    detail: (v) =>
      both(
        `Kąt w biodrach na górze: ${v.toFixed(0)}° (180° to pełny wyprost).`,
        `Hip angle at the top: ${v.toFixed(0)}° (180° is fully straight).`,
      ),
    tip: () =>
      both(
        "Dokończ ruch: wyprostuj kolana, napnij pośladki i stań prosto.",
        "Finish the lift: straighten your knees, squeeze your glutes and stand tall.",
      ),
  },
  lean_back: {
    title: both("Bez odchylania w tył", "No leaning back"),
    detail: (v) =>
      both(`Odchylenie tułowia w tył na górze: ${v.toFixed(0)}°.`, `Backward lean at the top: ${v.toFixed(0)}°.`),
    tip: () =>
      both(
        "Zakończ ruch w pionie. Napnij pośladki i brzuch zamiast wyginać lędźwie.",
        "Finish upright. Squeeze your glutes and abs instead of arching your lower back.",
      ),
  },
  lowering: {
    title: both("Kontrolowane opuszczanie", "Controlled lowering"),
    detail: (v) => both(`Czas opuszczania: ${v.toFixed(1)} s.`, `Lowering time: ${v.toFixed(1)} s.`),
    tip: () =>
      both(
        "Cofnij biodra i prowadź sztangę blisko nóg aż do podłogi.",
        "Push your hips back and keep the bar close to your legs all the way down.",
      ),
  },
};

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>(null!);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "pl" || saved === "en") return saved;
    return navigator.language.startsWith("pl") ? "pl" : "en";
  });
  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);
  return <LangContext value={{ lang, setLang }}>{children}</LangContext>;
}

export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  return { lang, setLang, t: (text: Text) => text[lang] };
}
