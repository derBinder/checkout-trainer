import type { Dictionary } from "./de";

/** Englische Texte der globalen Fehlerseite, siehe errors-de.ts. */
export const enErrorTexts: { titleSuffix: string; errors: Dictionary["errors"] } = {
  titleSuffix: " · Checkout-Trainer",
  errors: {
    title: "That did not work.",
    description: "The page could not be loaded. Please try again in a moment.",
    retry: "Try again",
    toOverview: "Back to overview",
    metaTitle: "Error",
    notFound: {
      title: "Page not found",
      description: "There is no page at this address.",
      toHome: "Back to the home page",
    },
  },
};
