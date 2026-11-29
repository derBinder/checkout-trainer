/**
 * Deutsche Texte der globalen Fehlerseite. Eigene Datei, weil Next global-error.tsx
 * auf jeder Seite mitlädt: So kommen dort nur diese Texte ins Bündel, nicht das
 * ganze Wörterbuch. de.ts übernimmt sie, die Quelle bleibt eine.
 */
export const deErrorTexts = {
  titleSuffix: " · Checkout-Trainer",
  errors: {
    title: "Das hat nicht geklappt.",
    description: "Die Seite konnte nicht geladen werden. Versuche es gleich noch einmal.",
    retry: "Erneut versuchen",
    toOverview: "Zur Übersicht",
    metaTitle: "Fehler",
    notFound: {
      title: "Seite nicht gefunden",
      description: "Diese Adresse gibt es nicht.",
      toHome: "Zur Startseite",
    },
  },
} as const;
