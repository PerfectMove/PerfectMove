import { DEADLIFT_START, STANDING } from "../skeleton";
import type { Exercise } from "./types";

export const deadlift: Exercise = {
  id: "deadlift",
  name: { pl: "Martwy ciąg", en: "Deadlift" },
  summary: {
    pl: "Podniesienie sztangi z podłogi do pełnego wyprostu. Wersja klasyczna, stopy na szerokość bioder.",
    en: "Lifting a bar from the floor until you stand tall. Conventional style, feet hip-width apart.",
  },
  muscles: {
    pl: "Pośladki, tył ud, plecy",
    en: "Glutes, hamstrings, back",
  },
  steps: [
    {
      title: { pl: "Ustaw stopy", en: "Set your feet" },
      description: {
        pl: "Podejdź do sztangi i stań na szerokość bioder. Sztanga jest nad środkiem stopy, kilka centymetrów od piszczeli.",
        en: "Walk up to the bar and stand with your feet hip-width apart. The bar is over mid-foot, a few centimetres from your shins.",
      },
      watchFor: [
        { pl: "Ciężar ciała rozkłada się na całą stopę.", en: "Your weight is spread over the whole foot." },
        { pl: "Palce są skierowane do przodu lub lekko na zewnątrz.", en: "Toes point forward or slightly out." },
      ],
      drawing: { pose: STANDING, barOnFloor: true, highlight: "foot", barPath: true },
    },
    {
      title: { pl: "Złap sztangę", en: "Grip the bar" },
      description: {
        pl: "Cofnij biodra, pochyl się i złap sztangę tuż obok nóg. Nie przesuwaj jej.",
        en: "Push your hips back, lean down and grip the bar just outside your legs. Do not move it.",
      },
      watchFor: [
        { pl: "Ręce są proste w łokciach.", en: "Your elbows are straight." },
        { pl: "Dłonie są w równej odległości od środka sztangi.", en: "Your hands are the same distance from the centre of the bar." },
      ],
      drawing: { pose: { shin: 0, knee: 130, trunk: 87 }, highlight: "arm" },
    },
    {
      title: { pl: "Ustaw biodra", en: "Set your hips" },
      description: {
        pl: "Ugnij kolana, aż piszczele dotkną sztangi. Biodra są wyżej niż kolana, ale niżej niż barki.",
        en: "Bend your knees until your shins touch the bar. Your hips are higher than your knees but lower than your shoulders.",
      },
      watchFor: [
        { pl: "To nie przysiad: nie schodź biodrami za nisko.", en: "This is not a squat: do not drop your hips too low." },
        { pl: "Sztanga nadal jest nad środkiem stopy.", en: "The bar is still over mid-foot." },
      ],
      drawing: { pose: DEADLIFT_START, highlight: "hip", barPath: true },
    },
    {
      title: { pl: "Napnij plecy", en: "Brace" },
      description: {
        pl: "Unieś klatkę, weź głęboki wdech do brzucha i napnij go. Pociągnij sztangę lekko do góry, aż poczujesz opór.",
        en: "Lift your chest, take a deep breath into your belly and brace. Pull gently on the bar until you feel tension.",
      },
      watchFor: [
        { pl: "Plecy są proste od bioder po szyję.", en: "Your back is straight from hips to neck." },
        { pl: "Głowa jest przedłużeniem pleców, wzrok kilka metrów przed Tobą.", en: "Your head is in line with your back, eyes a few metres ahead." },
        { pl: "Barki są ściągnięte w dół, z dala od uszu.", en: "Your shoulders are pulled down, away from your ears." },
      ],
      drawing: { pose: DEADLIFT_START, highlight: "trunk" },
    },
    {
      title: { pl: "Odepchnij podłogę", en: "Push the floor away" },
      description: {
        pl: "Prostuj nogi, jakbyś odpychał podłogę. Sztanga sunie blisko piszczeli, a biodra i barki unoszą się razem.",
        en: "Straighten your legs as if pushing the floor away. The bar slides close to your shins, and hips and shoulders rise together.",
      },
      watchFor: [
        { pl: "Biodra nie wyprzedzają barków.", en: "Your hips do not rise before your shoulders." },
        { pl: "Sztanga porusza się w pionie i nie ucieka do przodu.", en: "The bar moves straight up and does not drift forward." },
        { pl: "Nie szarp: przyspieszaj płynnie.", en: "Do not jerk the bar: speed up smoothly." },
      ],
      drawing: { pose: { shin: 0, knee: 145, trunk: 62 }, highlight: "leg", barPath: true, arrow: "up" },
    },
    {
      title: { pl: "Wyprostuj się", en: "Stand tall" },
      description: {
        pl: "Gdy sztanga minie kolana, wypchnij biodra do przodu. Zakończ z wyprostowanymi kolanami i napiętymi pośladkami.",
        en: "Once the bar passes your knees, drive your hips forward. Finish with straight knees and tight glutes.",
      },
      watchFor: [
        { pl: "Nie odchylaj się w tył i nie wyginaj lędźwi.", en: "Do not lean back or arch your lower back." },
        { pl: "Nie unoś barków ani nie zginaj łokci.", en: "Do not shrug or bend your elbows." },
      ],
      drawing: { pose: STANDING, highlight: "hip" },
    },
    {
      title: { pl: "Opuść sztangę", en: "Lower the bar" },
      description: {
        pl: "Zacznij od cofnięcia bioder. Gdy sztanga minie kolana, ugnij je i odstaw ciężar na podłogę.",
        en: "Start by pushing your hips back. When the bar passes your knees, bend them and set the weight down.",
      },
      watchFor: [
        { pl: "Plecy pozostają proste, a brzuch napięty do końca.", en: "Keep your back straight and your abs braced to the end." },
        { pl: "Sztanga schodzi blisko ud i piszczeli.", en: "The bar stays close to your thighs and shins." },
        { pl: "Przed kolejnym powtórzeniem ustaw się od nowa.", en: "Set up again before the next rep." },
      ],
      drawing: { pose: { shin: 0, knee: 160, trunk: 39 }, highlight: "trunk", barPath: true, arrow: "hipsBack" },
    },
  ],
  filmingTips: [
    { pl: "Ustaw telefon nieruchomo z boku, na wysokości bioder, 2–3 metry od siebie.", en: "Place the phone still, side-on, at hip height, 2–3 metres away." },
    { pl: "W kadrze ma być cała sylwetka, od stóp po głowę, i tylko jedna osoba.", en: "Keep your whole body in frame, feet to head, with only one person visible." },
    { pl: "Duże talerze zasłaniają nogi. Jeśli możesz, ustaw telefon trochę z przodu, by było widać kolana i kostki.", en: "Large plates hide your legs. If you can, move the phone slightly to the front so your knees and ankles are visible." },
    { pl: "Nagraj jedną serię, do 60 sekund, od podłogi do wyprostu.", en: "Film one set, up to 60 seconds, from the floor to lockout." },
    { pl: "Zadbaj o dobre światło i ubranie, które nie zasłania kolan i bioder.", en: "Use good light and clothes that do not hide your knees and hips." },
  ],
};
