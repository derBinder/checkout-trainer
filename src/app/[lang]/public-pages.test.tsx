// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { prerender } from "react-dom/static";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/locales";

// Sprache aus dem ersten URL-Segment; ohne Angabe Deutsch.
const rootParams = vi.hoisted(() => ({ lang: "de" }));
vi.mock("next/root-params", () => ({ lang: async () => rootParams.lang }));

// Die Fußzeile liest die Sprache aus dem I18nProvider des Root-Layouts.
function wrapper({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale={rootParams.lang as Locale}>{children}</I18nProvider>;
}

// Formulare und Dienste haben eigene Tests oder laufen nur in Next bzw. bei Vercel.
vi.mock("@/components/auth/login-form", () => ({ LoginForm: () => <form aria-label="Anmeldung" /> }));
vi.mock("@/components/auth/register-form", () => ({
  RegisterForm: () => <form aria-label="Registrierung" />,
}));
// next/font funktioniert nur mit dem Next-Compiler.
vi.mock("next/font/google", () => ({ Archivo: () => ({ variable: "font-archivo" }) }));
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i data-testid="analytics" /> }));
vi.mock("@vercel/speed-insights/next", () => ({ SpeedInsights: () => <i data-testid="speed" /> }));
vi.mock("@/components/theme/theme-sync", () => ({ ThemeSync: () => null }));
// Das Stylesheet braucht die PostCSS-Kette von Tailwind, die Vitest nicht lädt.
vi.mock("../globals.css", () => ({}));

const { default: Home } = await import("./page");
const { default: LoginPage, generateMetadata: loginMetadata } = await import("./sign-in/page");
const { default: RegisterPage, generateMetadata: registerMetadata } = await import("./sign-up/page");
const { default: Imprint, generateMetadata: imprintMetadata } = await import("./imprint/page");
const { default: Privacy, generateMetadata: privacyMetadata } = await import("./privacy/page");
const { default: RootLayout, generateStaticParams, generateMetadata, viewport } = await import("./layout");
const { themeInitScript } = await import("@/lib/theme");

const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

beforeEach(() => {
  rootParams.lang = "de";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Startseite", () => {
  it("stellt die App vor und führt zu Registrierung, Anmeldung und den Pflichtseiten", async () => {
    render(await Home(), { wrapper });
    expect(screen.getByRole("heading", { level: 1, name: "Checkout-Trainer" })).toBeTruthy();
    expect(screen.getByText(/Checkout-Wege von 170 abwärts/)).toBeTruthy();
    expect(href("Registrieren")).toBe("/de/sign-up");
    expect(href("Anmelden")).toBe("/de/sign-in");
    expect(href("Impressum")).toBe("/de/imprint");
    expect(href("Datenschutz")).toBe("/de/privacy");
  });

  it("verlinkt in der Sprache der Seite", async () => {
    rootParams.lang = "en";
    render(await Home(), { wrapper });
    expect(href("Sign up")).toBe("/en/sign-up");
    expect(href("Privacy")).toBe("/en/privacy");
  });
});

describe("Anmelden", () => {
  it("zeigt das Formular, den Hinweis zum Passwort und den Weg zur Registrierung", async () => {
    render(await LoginPage(), { wrapper });
    expect(screen.getByRole("heading", { level: 1, name: "Anmelden" })).toBeTruthy();
    expect(screen.getByRole("form", { name: "Anmeldung" })).toBeTruthy();
    expect(screen.getByText(/Der Administrator setzt dir ein neues/)).toBeTruthy();
    expect(href("Registrieren")).toBe("/de/sign-up");
    expect((await loginMetadata()).title).toBe("Anmelden");
  });
});

describe("Registrieren", () => {
  it("zeigt das Formular und den Weg zur Anmeldung", async () => {
    render(await RegisterPage(), { wrapper });
    expect(screen.getByRole("heading", { level: 1, name: "Registrieren" })).toBeTruthy();
    expect(screen.getByRole("form", { name: "Registrierung" })).toBeTruthy();
    expect(href("Anmelden")).toBe("/de/sign-in");
    expect((await registerMetadata()).title).toBe("Registrieren");
  });
});

describe("Anmelden und Registrieren auf Englisch", () => {
  it("zeigt Überschriften, Links und Titel auf Englisch", async () => {
    rootParams.lang = "en";
    render(await LoginPage(), { wrapper });
    expect(screen.getByRole("heading", { level: 1, name: "Sign in" })).toBeTruthy();
    expect(screen.getByText(/The administrator will set a new one/)).toBeTruthy();
    expect(href("Sign up")).toBe("/en/sign-up");
    expect((await loginMetadata()).title).toBe("Sign in");
    cleanup();

    render(await RegisterPage(), { wrapper });
    expect(screen.getByRole("heading", { level: 1, name: "Sign up" })).toBeTruthy();
    expect(href("Sign in")).toBe("/en/sign-in");
    expect((await registerMetadata()).title).toBe("Sign up");
  });
});

describe("Startseite und Pflichtseiten auf Englisch", () => {
  it("zeigt Text, Links und Titel auf Englisch", async () => {
    rootParams.lang = "en";
    render(await Home(), { wrapper });
    expect(screen.getByText(/checkout routes from 170 downwards/)).toBeTruthy();
    expect(href("Sign up")).toBe("/en/sign-up");
    expect(href("Sign in")).toBe("/en/sign-in");
    expect(href("Imprint")).toBe("/en/imprint");
    expect(href("Privacy")).toBe("/en/privacy");
    cleanup();

    render(await Imprint());
    expect(screen.getByRole("heading", { level: 1, name: "Imprint" })).toBeTruthy();
    expect(screen.getByText("The administrator will add this text.")).toBeTruthy();
    expect(href("Back to the home page")).toBe("/en");
    expect((await imprintMetadata()).title).toBe("Imprint");
    cleanup();

    render(await Privacy());
    expect(screen.getByRole("heading", { level: 1, name: "Privacy" })).toBeTruthy();
    expect((await privacyMetadata()).title).toBe("Privacy");
  });

  it("beschreibt die App im Seitenkopf auf Englisch", async () => {
    rootParams.lang = "en";
    expect(await generateMetadata()).toEqual({
      title: { default: "Checkout-Trainer", template: "%s · Checkout-Trainer" },
      description: "Learn darts checkout routes with flashcards.",
    });
  });
});

describe.each([
  ["Impressum", Imprint, imprintMetadata],
  ["Datenschutz", Privacy, privacyMetadata],
])("%s", (title, Page, pageMetadata) => {
  it("zeigt Überschrift, Platzhaltertext und den Weg zur Startseite", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
    expect(screen.getByText("Dieser Text wird vom Administrator ergänzt.")).toBeTruthy();
    expect(href("Zur Startseite")).toBe("/de");
    expect((await pageMetadata()).title).toBe(title);
  });
});

/** Das ganze Dokument; prerender wartet auf den Sprach-Provider, der per next/dynamic lädt. */
async function renderDocument(element: React.ReactElement): Promise<string> {
  const { prelude } = await prerender(element);
  return (await new Response(prelude).text()).replace(/^<!DOCTYPE html>/, "");
}

describe("Root-Layout", () => {
  it("setzt Sprache, Schrift und das Darstellungs-Skript vor dem Inhalt", async () => {
    const html = await renderDocument(await RootLayout({ children: <main>Inhalt</main> }));
    expect(html).toMatch(/^<html lang="de" class="font-archivo">/);
    expect(html).toContain(`<script>${themeInitScript}</script>`);
    expect(html.indexOf("<script>")).toBeLessThan(html.indexOf("<main>Inhalt</main>"));
    expect(html).toContain('data-testid="analytics"');
    expect(html).toContain('data-testid="speed"');
    expect(await generateMetadata()).toEqual({
      title: { default: "Checkout-Trainer", template: "%s · Checkout-Trainer" },
      description: "Checkout-Wege im Darts mit Karteikarten lernen.",
    });
    expect(viewport.viewportFit).toBe("cover");
  });

  it("nimmt die Sprache aus der URL und rendert beide Sprachen vor", async () => {
    rootParams.lang = "en";
    const html = await renderDocument(await RootLayout({ children: <main>Inhalt</main> }));
    expect(html).toMatch(/^<html lang="en"/);
    expect(generateStaticParams()).toEqual([{ lang: "de" }, { lang: "en" }]);
  });
});
