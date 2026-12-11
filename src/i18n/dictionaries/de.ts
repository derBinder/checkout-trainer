/**
 * Deutsches Wörterbuch, nach Namensräumen gegliedert. Werte sind Texte oder
 * Funktionen für Texte mit Werten (`(n: number) => string`). Es gibt den Typ
 * vor: Das englische Wörterbuch muss genau dieselben Einträge haben.
 */

import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, type AuthErrorKey } from "@/lib/auth/constants";
import type { Reason } from "@/lib/darts/cards";
import type { VerdictCode, VerdictDetail } from "@/lib/darts/judge";
import type { ExtraKind } from "@/lib/extra-cards";
import { MAX_NEW_PER_DAY } from "@/lib/settings";
import type { IntervalLabel } from "@/lib/srs/fsrs";
import type { ValidationKey } from "@/lib/validation/schemas";
import { deErrorTexts } from "./errors-de";

export const de = {
  common: {
    appName: "Checkout-Trainer",
    titleSuffix: deErrorTexts.titleSuffix,
    description: "Checkout-Wege im Darts mit Karteikarten lernen.",
    cancel: "Abbrechen",
    close: "Schließen",
    percent: (n: number | string) => `${n}\u00a0%`,
  },
  // Prüfmeldungen der Schemas (src/lib/validation/schemas.ts), gezeigt unter den Feldern.
  validation: {
    nameRequired: "Bitte gib einen Namen ein.",
    nameTooLong: `Der Name darf höchstens ${MAX_NAME_LENGTH} Zeichen haben.`,
    nameInvalid: "Der Name enthält unzulässige Zeichen.",
    emailRequired: "Bitte gib deine E-Mail-Adresse ein.",
    emailTooLong: "Die E-Mail-Adresse ist zu lang.",
    emailInvalid: "Das ist keine gültige E-Mail-Adresse. Gültig ist zum Beispiel name@beispiel.de.",
    passwordRequired: "Bitte gib ein Passwort ein.",
    currentPasswordRequired: "Bitte gib dein aktuelles Passwort ein.",
    passwordTooShort: `Das Passwort braucht mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`,
    passwordTooLong: `Das Passwort darf höchstens ${MAX_PASSWORD_LENGTH} Zeichen haben.`,
    newPerDayInvalid: `Gib eine ganze Zahl von 0 bis ${MAX_NEW_PER_DAY} ein.`,
    invalid: "Ungültige Eingabe.",
  } satisfies Record<ValidationKey, string>,
  auth: {
    // Eigene Fehler der Auth-Hooks (AUTH_ERRORS), nach Schlüssel.
    errors: {
      operatorEmail: "Diese E-Mail-Adresse kann nicht registriert werden.",
      signUpClosed: "Die Registrierung ist zurzeit nicht möglich.",
      blocked: "Dieses Konto ist gesperrt.",
      operatorDelete: "Das Administratorkonto kann nicht gelöscht werden.",
      nameRequired: "Bitte gib einen Namen ein.",
      nameTooLong: `Der Name darf höchstens ${MAX_NAME_LENGTH} Zeichen haben.`,
      nameInvalid: "Der Name enthält unzulässige Zeichen.",
      emailTooLong: "Die E-Mail-Adresse ist zu lang.",
      imageNotAllowed: "Profilbilder werden nicht unterstützt.",
      passwordRequired: "Bitte gib dein Passwort ein.",
    } satisfies Record<AuthErrorKey, string>,
    // Fehlercodes von Better Auth, das selbst nur Englisch meldet.
    byCode: {
      USER_ALREADY_EXISTS: "Unter dieser E-Mail-Adresse gibt es schon ein Konto.",
      USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Unter dieser E-Mail-Adresse gibt es schon ein Konto.",
      INVALID_EMAIL_OR_PASSWORD: "E-Mail-Adresse oder Passwort stimmt nicht.",
      INVALID_EMAIL: "Diese E-Mail-Adresse ist ungültig.",
      PASSWORD_TOO_SHORT: "Das Passwort ist zu kurz.",
      PASSWORD_TOO_LONG: "Das Passwort ist zu lang.",
      INVALID_PASSWORD: "Das Passwort stimmt nicht.",
      CREDENTIAL_ACCOUNT_NOT_FOUND: "Dieses Konto hat kein Passwort.",
      SESSION_EXPIRED: "Die Sitzung ist zu alt. Melde dich neu an.",
    } as Record<string, string>,
    tooManyAttempts: "Zu viele Versuche. Warte ein paar Minuten und versuche es dann erneut.",
    fallback: "Das hat nicht geklappt. Versuche es erneut.",
    noConnection: "Keine Verbindung. Versuche es erneut.",
    signOut: "Abmelden",
    signOutNoConnection: "Keine Verbindung. Du bist noch angemeldet.",
  },
  form: {
    showPassword: "Passwort anzeigen",
    hidePassword: "Passwort verbergen",
    strength: {
      prefix: "Stärke: ",
      levels: { 0: "Schwach", 1: "Mittel", 2: "Gut", 3: "Stark" },
      minimum: (min: number) => `Mindestens ${min} Zeichen.`,
      remaining: (count: number) => `Noch ${count} Zeichen bis zum Minimum.`,
      stronger: "Ein längeres oder gemischteres Passwort ist stärker.",
    },
  },
  signIn: {
    metaTitle: "Anmelden",
    title: "Anmelden",
    email: "E-Mail",
    password: "Passwort",
    submit: "Anmelden",
    forgotPassword: "Passwort vergessen? Der Administrator setzt dir ein neues.",
    noAccount: "Noch kein Konto?",
    signUpLink: "Registrieren",
  },
  signUp: {
    metaTitle: "Registrieren",
    title: "Registrieren",
    name: "Name",
    email: "E-Mail",
    password: "Passwort",
    submit: "Registrieren",
    haveAccount: "Schon ein Konto?",
    signInLink: "Anmelden",
  },
  pending: {
    metaTitle: "Freischaltung",
    blocked: "Dein Konto ist gesperrt.",
    waiting: "Dein Konto wartet auf Freischaltung durch den Administrator.",
  },
  study: {
    reason: (r: Reason): string => {
      switch (r.kind) {
        case "only":
          return "Der einzige Weg.";
        case "direct":
          return "Direkt auf das Doppel.";
        case "split":
          return `Ziele zwischen ${r.a} und ${r.b}. Beide Felder lassen ein Doppel.`;
      }
    },
    metaTitle: "Lernen",
    closeLabel: "Lernen beenden",
    // Frage und Auflösung einer Karte (card-view.ts).
    card: {
      score: "Rest",
      scoreWas: (rest: number) => `Rest war ${rest}`,
      scoreOf: (rest: number) => `Rest ${rest}`,
      newScore: "Neuer Rest",
      notCheckable: "Nicht checkbar",
      missHint: (aimed: string, field: string) => `Ziel war ${aimed}, getroffen: Single ${field}`,
      why: "Warum",
      setupShot: "Stellwurf",
      alternative: "Alternative",
      alternatives: "Alternativen",
      or: "oder",
      twoDarts: "Mit 2 Darts",
      only: (hit: string) => `Nur ${hit}`,
      setUp: (text: string) => `Stellen: ${text}`,
      setupShort: (throws: string, leaves: number) => `${throws}, Rest ${leaves}`,
      afterwards: (leaves: number) => `Danach Rest ${leaves}`,
      bogeySetup: (leaves: number) => `Stellen auf Rest ${leaves}.`,
      twoDartsLeft: "noch 2 Darts",
      twoDartsOf: (rest: number) => `Rest ${rest} mit 2 Darts`,
      noFinish: "Kein Finish",
      // Zerlegung: Titel „Nach T20“, Text mit dem Rest und dem Weg, den er lehrt (ohne Weg: verkürzt).
      after: (first: string) => `Nach ${first}`,
      breakdown: (after: number, darts: 1 | 2, route?: string) =>
        route ? `${after} mit ${darts} ${darts === 1 ? "Dart" : "Darts"}: ${route}` : `bleiben ${after}`,
    },
    // Eingegebener Weg in der Auflösung.
    result: {
      yourRoute: "Dein Weg",
      bestRoute: "Bester Weg",
      setupShot: "Stellwurf",
      notCheckable: "Nicht checkbar",
      // Rest nach einem Stellwurf, mit dem Doppel, wenn er in einem Dart fällt.
      leaves: (leaves: number, double: string | null) => (double ? `Rest ${leaves} (${double})` : `Rest ${leaves}`),
    },
    verdict: {
      codes: {
        best: { title: "Bester Weg" },
        alternative: { title: "Alternative", note: "auch richtig" },
        notRecommended: { title: "Geht, aber nicht empfohlen" },
        noCheckout: { title: "Geht nicht auf", note: "Der Weg führt nicht zum Checkout" },
        checkable: { title: "Ist checkbar" },
        bogeyRight: { title: "Richtig", note: "Der Rest ist nicht checkbar" },
        setupRight: { title: "Richtiger Stellwurf" },
        setupOther: { title: "Anderer Stellwurf" },
        setupBogey: { title: "Lässt eine Bogey-Zahl", note: "nicht checkbar" },
        setupBust: { title: "Überworfen", note: "Der Rest bleibt stehen" },
      } satisfies Record<VerdictCode, { title: string; note?: string }>,
      detail: (d: VerdictDetail): string => {
        switch (d.kind) {
          case "total":
            return `Ergibt ${d.total} statt ${d.rest}`;
          case "notDouble":
            return "Der letzte Dart ist kein Doppel";
          case "notCheckable":
            return "Der Rest ist nicht checkbar";
          case "leavesBogey":
            return `Lässt ${d.leaves}, nicht checkbar`;
          case "bust":
            return `Ergibt ${d.total} bei Rest ${d.rest}`;
          case "notRecommended":
            switch (d.reason) {
              case "darts":
                return `Geht auch mit ${d.darts} ${d.darts === 1 ? "Dart" : "Darts"}`;
              case "halvings":
                return `${d.bestDouble} lässt sich öfter halbieren als ${d.double}`;
              case "bull":
                return `Bull lässt sich nicht halbieren, ${d.bestDouble} schon`;
              case "finisher":
                return `${d.bestDouble} geht vor ${d.double}`;
              case "unsaved": {
                const { single, best } = d.miss;
                if (!best) return `Nach ${single} bleibt kein Finish`;
                return `Nach ${best.single} bleibt ${best.double ?? `Rest ${best.left}`}, nach ${single} kein Finish`;
              }
              case "covered":
                return `${d.cover.triple} lässt ${d.cover.afterTriple}, das Single lässt ${d.cover.afterSingle}`;
              case "smallField":
                return `${d.field} ist als Stelldart schwer zu treffen`;
              case "triples":
                return "Braucht mehr Triples";
              case "order":
                return "Gleiche Darts, das höhere Feld zuerst";
              case "reference":
                return "Der Checkout stimmt, empfohlen ist ein anderer Weg";
            }
          case "setupOther":
            switch (d.reason) {
              case "fewerDarts":
                return `${d.leaves} braucht noch zwei Darts, ${d.bestLeaves} nur einen`;
              case "noTwoDartFinish":
                return `${d.leaves} ist mit zwei Darts nicht zu checken`;
              case "preferred":
                return `${d.bestDouble} ist ein bevorzugtes Doppel, ${d.double} nicht`;
              case "halvings":
                return `${d.bestDouble} lässt sich öfter halbieren als ${d.double}`;
              case "preferredOrder":
                return `${d.bestDouble} geht vor ${d.double}`;
              case "doubleOverBull":
                return "Ein Doppel ist besser als das Bull";
              case "lowerLeave":
                return `Beide brauchen mehr als einen Dart, ${d.bestLeaves} ist der niedrigere Rest`;
              case "triples":
                return "Gleicher Rest, aber mehr Triples nötig";
              case "onTwenty":
                return "Gleicher Rest, aber weniger Darts auf die 20";
              case "moreDarts":
                return "Gleicher Rest, aber mehr Darts nötig";
              case "equal":
                return "Beide Stellwürfe sind gleich gut";
              case "bigFields":
                return "Stellwürfe gehen über Single und Triple, nicht über Doppel oder Bull";
            }
        }
      },
    },
    // Felder und Tastenfeld.
    slots: { darts: "Darts", open: "offen", miss: "Fehlwurf", spent: "verbraucht" },
    pad: {
      ring: "Ring",
      rings: { S: "Single", D: "Doppel", T: "Triple" },
      singleBull: "Single Bull 25",
      deleteLast: "Letzten Dart löschen",
    },
    question: {
      notCheckable: "Nicht checkbar",
      check: "Prüfen",
      reveal: "Ohne Eingabe aufdecken",
    },
    // Abstände unter den Bewertungsknöpfen.
    interval: (l: IntervalLabel): string => {
      switch (l.unit) {
        case "now":
          return "gleich";
        case "underMinute":
          return "< 1 Min";
        case "minutes":
          return `${l.value} Min`;
        case "hours":
          return `${l.value} Std`;
        case "days":
          return l.value === 1 ? "1 Tag" : `${l.value} Tage`;
        case "months":
          return l.value === 1 ? "1 Monat" : `${l.value} Monate`;
        case "years":
          return l.value === 1 ? "1 Jahr" : `${String(l.value).replace(".", ",")} Jahre`;
      }
    },
    session: {
      ratings: { 1: "Nochmal", 2: "Schwer", 3: "Gut", 4: "Leicht" },
      progress: "Fortschritt",
      progressText: (done: number, total: number) => `${done} von ${total} ${total === 1 ? "Karte" : "Karten"} gelernt`,
      confirmClose: "Noch nicht alles gespeichert. Trotzdem schließen?",
      saveFailed: "Nicht gespeichert, wird erneut versucht",
      skipped: (n: number) =>
        n === 1 ? "Eine Bewertung wurde nicht gezählt." : `${n} Bewertungen wurden nicht gezählt.`,
      signedOut: "Du wurdest abgemeldet.",
      notSaved: (n: number) =>
        n === 1 ? "Eine Bewertung wurde nicht gespeichert." : `${n} Bewertungen wurden nicht gespeichert.`,
      toSignIn: "Zur Anmeldung",
      finished: "Geschafft",
      cardsStudied: (n: number) => `${n === 1 ? "1 Karte" : `${n} Karten`} gelernt.`,
      toOverview: "Zur Übersicht",
      retry: "Erneut versuchen",
      saving: "Wird gespeichert …",
      loadFailed: "Die Lernsitzung konnte nicht geladen werden.",
    },
  },
  nav: {
    label: "Hauptnavigation",
    today: "Heute",
    stats: "Statistik",
    settings: "Einstellungen",
    admin: "Verwaltung",
  },
  streak: {
    days: (n: number) => (n === 1 ? "1 Tag" : `${n} Tage`),
    // Vor- und Nachsatz der Beschriftung für Screenreader, sichtbar ist allein days.
    spokenPrefix: "Serie: ",
    spokenPaused: ", pausiert",
    // Mustertext für den Platzhalter, ohne Nutzerdaten.
    sample: "00 Tage",
  },
  home: {
    intro:
      "Lerne die Checkout-Wege von 170 abwärts mit Karteikarten, die in wachsenden Abständen wiederkommen. Dazu übst du, wie es weitergeht, wenn statt des Triples nur das Single fällt.",
    signUp: "Registrieren",
    signIn: "Anmelden",
  },
  legal: {
    imprint: "Impressum",
    privacy: "Datenschutz",
    placeholder: "Dieser Text wird vom Administrator ergänzt.",
    toHome: "Zur Startseite",
  },
  errors: deErrorTexts.errors,
  today: {
    due: "fällig",
    new: "neu",
    streakPaused: "Lerne oder übe heute, damit deine Serie weiterläuft. Pro Woche darfst du einen Tag auslassen.",
    done: "Für heute bist du fertig.",
    allStarted: "Du hast alle Karten begonnen.",
    learn: "Lernen",
    practice: "Üben",
    moreCards: "Weitere 5 Karten lernen",
    moreReviews: "Weitere 10 Karten wiederholen",
    waiting: (n: number) =>
      `${n === 1 ? "1 weitere Karte wartet" : `${n} weitere Karten warten`}. Neue Karten pausieren, bis du die wartenden Karten wiederholt hast.`,
    doneWaiting: (n: number) => `Für heute bist du fertig. ${n === 1 ? "1 Karte wartet" : `${n} Karten warten`}.`,
    preparing: "Karten werden vorbereitet …",
    progress: (started: number, total: number, known: number) => `${started} von ${total} begonnen, ${known} sicher`,
    progressSample: "00 von 169 begonnen, 00 sicher",
    moreErrors: {
      auth: "Bitte melde dich erneut an.",
      inactive: "Dein Konto ist nicht freigeschaltet.",
      notDone: "Es warten noch Karten auf dich. Lade die Seite neu.",
      allIntroduced: "Du hast alle Karten begonnen.",
      cap: "Für heute sind keine weiteren Karten möglich. Morgen geht es weiter.",
      noneWaiting: "Es warten keine Karten mehr. Lade die Seite neu.",
    },
  },
  practice: {
    metaTitle: "Üben",
    title: "Üben",
    exercise: "Übung",
    exercises: { routes: "Wege", math: "Rechnen" },
    range: "Bereich",
    kind: "Kartenart",
    kinds: { all: "Alle", ways: "Wege", misses: "Fehlwürfe", setups: "Stellwürfe" },
    roundSize: (round: number, total: number) =>
      total > round ? `${round} von ${total} Karten` : total === 1 ? "1 Karte" : `${total} Karten`,
    noRange: "Wähle mindestens einen Bereich.",
    noCards: "Zu dieser Auswahl gibt es keine Karten.",
    noHardCards:
      "Zu dieser Auswahl gibt es keine schwierigen Karten. Erweitere die Auswahl oder schalte „Nur schwierige Karten“ aus.",
    noHardCardsAtAll: "Es gibt gerade keine schwierigen Karten. Schalte „Nur schwierige Karten“ aus.",
    hardOnly: "Nur schwierige Karten",
    hardHint: (n: number) =>
      `${n === 0 ? "Keine Karte" : n === 1 ? "1 Karte" : `${n} Karten`} mit „Nochmal“ beim Lernen, letzte 30 Tage`,
    mathIntro: "Zehn kurze Rechnungen vor dem Checkout. Was bleibt nach drei Darts, und ist es eine Bogey-Zahl?",
    start: "Los",
    closeLabel: "Übung beenden",
    again: "Nochmal",
    next: "Weiter",
    progressText: (done: number, total: number) => `${done} von ${total} erledigt`,
    roundDone: "Runde geschafft",
    cardsPracticed: (n: number) => `${n === 1 ? "1 Karte" : `${n} Karten`} geübt.`,
    anotherRound: "Noch eine Runde",
    finish: "Fertig",
    math: {
      question: "Was bleibt?",
      answer: "Deine Antwort",
      deleteLast: "Letzte Ziffer löschen",
      check: "Prüfen",
      right: "Richtig",
      rightNote: (rest: number) => `es bleiben ${rest}`,
      wrong: (rest: number) => `Falsch, es bleiben ${rest}`,
      wrongNote: (answer: number) => `nicht ${answer}`,
      checkable: "Checkbar, bester Weg",
      bogey: "Bogey-Zahl, nicht checkbar",
      score: (right: number, total: number) => `${right} von ${total} richtig`,
    },
  },
  stats: {
    levels: { known: "sicher", learning: "im Lernen", new: "neu" },
    gridLabel: "Alle Reste von 2 bis 170",
    bogey: "nicht checkbar",
    weak: "schwierig",
    hardest: "Am schwierigsten",
    againCount: (n: number) => `${n}× „Nochmal“`,
    levelOf: (level: string) => `Stufe: ${level}`,
    learnedOn: (date: string) => `gelernt am ${date}`,
    knownSince: (date: string) => `sicher seit ${date}`,
    dueOn: (date: string) => `fällig am ${date}`,
    dueToday: "heute fällig",
    forecast: {
      until: (date: string) => `Voraussichtlich alle Karten begonnen am ${date}`,
      done: "Alle Karten begonnen",
      none: "Keine neuen Karten eingestellt",
    },
    views: { label: "Ansicht", overview: "Stand", history: "Verlauf" },
    history: {
      metaTitle: "Verlauf",
      reviews: "Bewertungen in 30 Tagen",
      studyDays: "Lerntage",
      chartLabel: "Bewertungen der letzten 30 Tage",
      dayLine: (date: string, n: number) => `${date}: ${n === 1 ? "1 Bewertung" : `${n} Bewertungen`}`,
      dayNone: (date: string) => `${date}: keine Bewertung`,
      today: (date: string) => `Heute, ${date}`,
      axisToday: "heute",
      empty: "In den letzten 30 Tagen hast du nichts gelernt. Lerne unter „Heute“, dann füllt sich der Verlauf.",
      reviewsNote: "Die Bewertungen stammen nur aus „Lernen“.",
    },
  },
  settings: {
    appearance: "Darstellung",
    theme: { system: "System", light: "Hell", dark: "Dunkel" },
    amount: "Lernmenge",
    version: (v: string) => `Version ${v}`,
    newPerDay: {
      label: "Neue Karten pro Tag",
      hint: (max: number) => `Von 0 bis ${max}. Fällige Wiederholungen kommen immer dazu.`,
      save: "Speichern",
      saved: "Gespeichert.",
    },
    extraCards: {
      title: "Zusatzkarten",
      saved: "Gespeichert.",
      kinds: {
        singleDouble: {
          label: "Single statt Doppel",
          hint: (n: number) => `${n} Karten: Doppel verfehlt, Single getroffen.`,
        },
        neighbours: {
          label: "Nachbarfelder",
          hint: (n: number) => `${n} Karten: S1 oder S5 statt T20, S7 oder S3 statt T19.`,
        },
        over170: {
          label: "Reste über 170",
          hint: (n: number) => `${n} Karten: Stellwurf mit drei Darts von 171 bis 230.`,
        },
      } satisfies Record<ExtraKind, { label: string; hint: (n: number) => string }>,
    },
    password: {
      title: "Passwort ändern",
      current: "Aktuelles Passwort",
      new: "Neues Passwort",
      submit: "Passwort ändern",
      changed: "Passwort geändert. Andere Geräte sind abgemeldet.",
    },
    resetProgress: {
      title: "Lernstand zurücksetzen",
      hint: "Alle Karten beginnen wieder von vorn. Dein Konto und deine Einstellungen bleiben.",
      question: "Lernstand zurücksetzen?",
      description:
        "Alle Karten, dein Verlauf, die Statistik und deine Serie werden gelöscht. Das lässt sich nicht rückgängig machen.",
      confirm: "Endgültig zurücksetzen",
      done: "Lernstand zurückgesetzt.",
    },
    deleteAccount: {
      title: "Konto löschen",
      question: "Konto löschen?",
      description:
        "Dein Konto und dein gesamter Lernstand werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.",
      password: "Passwort zur Bestätigung",
      confirm: "Endgültig löschen",
      noConnection: "Keine Verbindung. Dein Konto wurde nicht gelöscht.",
    },
  },
  admin: {
    status: { pending: "wartend", active: "aktiv", blocked: "gesperrt" } as Record<string, string>,
    registered: (date: string) => `registriert am ${date}`,
    metaSample: "status · registriert am 00.00.0000",
    operatorAccount: "Administratorkonto",
    approve: "Freischalten",
    unblock: "Entsperren",
    block: "Sperren",
    setPassword: "Passwort setzen",
    failed: "Das hat nicht geklappt. Lade die Seite neu und versuche es erneut.",
    passwordFor: (name: string) => `Passwort für ${name} setzen`,
    passwordDescription:
      "Alle Sitzungen des Nutzers werden beendet. Gib das neue Passwort dem Nutzer persönlich weiter.",
    newPassword: "Neues Passwort",
    notSet: "Das Passwort wurde nicht gesetzt.",
    notSetNoConnection: "Keine Verbindung. Das Passwort wurde nicht gesetzt.",
    passwordSet: "Passwort gesetzt. Alle Sitzungen des Nutzers sind beendet.",
  },
  language: {
    label: "Sprache",
    // Sprachnamen werden nie übersetzt.
    names: { de: "Deutsch", en: "English" },
    short: { de: "DE", en: "EN" },
  },
} as const;

/** Weitet Literal-Strings zu `string`; Funktionen und Aufbau bleiben. */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof de>;
