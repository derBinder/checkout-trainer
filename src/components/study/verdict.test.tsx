import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { de } from "@/i18n/dictionaries/de";
import { en } from "@/i18n/dictionaries/en";
import type { RouteReason, SetupReason, VerdictCode, VerdictDetail } from "@/lib/darts/judge";
import { verdictCopy, VerdictLine } from "./verdict";

const REASONS: SetupReason[] = [
  "fewerDarts",
  "noTwoDartFinish",
  "preferred",
  "halvings",
  "preferredOrder",
  "doubleOverBull",
  "lowerLeave",
  "triples",
  "onTwenty",
  "moreDarts",
  "equal",
  "bigFields",
];
const other = (reason: SetupReason): VerdictDetail => ({
  kind: "setupOther",
  leaves: 40,
  bestLeaves: 32,
  double: "D20",
  bestDouble: "D16",
  reason,
});

describe("Grund für einen anderen Stellwurf", () => {
  it.each([
    ["de", de],
    ["en", en],
  ] as const)("hat in %s für jeden Grund einen eigenen Text", (_, dictionary) => {
    const texts = REASONS.map((reason) => dictionary.study.verdict.detail(other(reason)));
    expect(texts.every((text) => text.length > 0)).toBe(true);
    expect(new Set(texts).size).toBe(REASONS.length);
  });

  it("nennt die Doppel, wo sie den Unterschied machen", () => {
    expect(de.study.verdict.detail(other("halvings"))).toBe("D16 lässt sich öfter halbieren als D20");
    expect(en.study.verdict.detail(other("halvings"))).toBe("D16 can be halved more often than D20");
  });

  it("behauptet beim niedrigeren Rest nicht, dass zwei Darts reichen", () => {
    expect(de.study.verdict.detail(other("lowerLeave"))).toBe(
      "Beide brauchen mehr als einen Dart, 32 ist der niedrigere Rest",
    );
    expect(en.study.verdict.detail(other("lowerLeave"))).toBe("Both need more than one dart, 32 is the lower score");
  });

  it("steht nicht in der Ergebniszeile", () => {
    expect(verdictCopy({ code: "setupOther", detail: other("halvings") }, de.study)).toEqual({
      tone: "soft",
      title: "Anderer Stellwurf",
      note: undefined,
    });
    expect(verdictCopy({ code: "setupBogey", detail: { kind: "leavesBogey", leaves: 159 } }, de.study).note).toBe(
      "Lässt 159, nicht checkbar",
    );
  });
});

describe("Grund für einen nicht empfohlenen Weg", () => {
  const ROUTE_REASONS: RouteReason[] = [
    "darts",
    "halvings",
    "bull",
    "finisher",
    "unsaved",
    "triples",
    "order",
    "covered",
    "smallField",
    "reference",
  ];
  type RouteDetail = Extract<VerdictDetail, { kind: "notRecommended" }>;
  const base = { kind: "notRecommended", darts: 2, double: "D20", bestDouble: "D16" } as const;
  const miss = { single: "S16", best: { single: "S14", left: 50, double: "Bull" } };
  const cover = { triple: "T16", afterTriple: "D4", afterSingle: "D20" };
  const route = (reason: RouteReason): RouteDetail => {
    if (reason === "unsaved") return { ...base, reason, miss };
    if (reason === "smallField") return { ...base, reason, field: "D3" };
    if (reason === "covered") return { ...base, reason, cover };
    return { ...base, reason };
  };

  it.each([
    ["de", de],
    ["en", en],
  ] as const)("hat in %s für jeden Grund einen eigenen Text", (_, dictionary) => {
    const texts = ROUTE_REASONS.map((reason) => dictionary.study.verdict.detail(route(reason)));
    expect(texts.every((text) => text.length > 0)).toBe(true);
    expect(new Set(texts).size).toBe(ROUTE_REASONS.length);
  });

  it("steht als Hinweis in der Ergebniszeile", () => {
    expect(verdictCopy({ code: "notRecommended", detail: route("darts") }, de.study)).toEqual({
      tone: "soft",
      title: "Geht, aber nicht empfohlen",
      note: "Geht auch mit 2 Darts",
    });
    expect(verdictCopy({ code: "notRecommended", detail: { ...base, reason: "darts", darts: 1 } }, en.study).note).toBe(
      "Also works with 1 dart",
    );
  });

  it("nennt die Zahlen der Karte", () => {
    const unsaved = (m: Extract<RouteDetail, { reason: "unsaved" }>["miss"]): RouteDetail => ({
      ...base,
      reason: "unsaved",
      miss: m,
    });
    expect(de.study.verdict.detail(unsaved(miss))).toBe("Nach S14 bleibt Bull, nach S16 kein Finish");
    expect(en.study.verdict.detail(unsaved(miss))).toBe("S14 still leaves Bull, S16 leaves no finish");
    expect(de.study.verdict.detail(unsaved({ ...miss, best: { single: "S14", left: 80, double: null } }))).toBe(
      "Nach S14 bleibt Rest 80, nach S16 kein Finish",
    );
    expect(de.study.verdict.detail(unsaved({ single: "S5" }))).toBe("Nach S5 bleibt kein Finish");
    expect(de.study.verdict.detail(route("smallField"))).toBe("D3 ist als Stelldart schwer zu treffen");
    expect(de.study.verdict.detail(route("covered"))).toBe("T16 lässt D4, das Single lässt D20");
  });

  it("nennt den Weg ohne Nachteil nicht schlechter", () => {
    expect(de.study.verdict.detail(route("reference"))).toBe("Der Checkout stimmt, empfohlen ist ein anderer Weg");
  });
});

describe("verdictCopy", () => {
  it.each([
    ["best", "strong", "Bester Weg", undefined],
    ["alternative", "soft", "Alternative", "auch richtig"],
    ["notRecommended", "soft", "Geht, aber nicht empfohlen", undefined],
    ["checkable", "bad", "Ist checkbar", undefined],
    ["bogeyRight", "strong", "Richtig", "Der Rest ist nicht checkbar"],
    ["setupRight", "strong", "Richtiger Stellwurf", undefined],
    ["setupOther", "soft", "Anderer Stellwurf", undefined],
  ] as const)("%s", (code, tone, title, note) => {
    expect(verdictCopy({ code }, de.study)).toEqual({ tone, title, note });
  });

  it("uses the detail of a route that does not check out", () => {
    expect(verdictCopy({ code: "noCheckout", detail: { kind: "total", total: 148, rest: 121 } }, de.study)).toEqual({
      tone: "bad",
      title: "Geht nicht auf",
      note: "Ergibt 148 statt 121",
    });
  });
});

const CODES: VerdictCode[] = [
  "best",
  "alternative",
  "notRecommended",
  "noCheckout",
  "checkable",
  "bogeyRight",
  "setupRight",
  "setupOther",
  "setupBogey",
  "setupBust",
];

describe("verdictCopy in beiden Sprachen", () => {
  it.each([de, en])("hat für jede Stufe einen Titel", (dictionary) => {
    for (const code of CODES) expect(verdictCopy({ code }, dictionary.study).title.length).toBeGreaterThan(0);
  });

  it("hat einen Hinweis, wo der Titel nicht alles sagt", () => {
    // Ein anderer Stellwurf trägt seinen Grund im detail, als Notiz unter dem Vergleich.
    const titleOnly = ["best", "checkable", "setupRight", "setupOther", "notRecommended"];
    for (const code of CODES) {
      for (const t of [de.study, en.study]) {
        const note = verdictCopy({ code }, t).note;
        if (titleOnly.includes(code)) expect(note).toBeUndefined();
        else expect(note?.trim()).toBeTruthy();
      }
    }
  });

  it("bleibt in der Farbstufe gleich", () => {
    for (const code of CODES) {
      expect(verdictCopy({ code }, en.study).tone).toBe(verdictCopy({ code }, de.study).tone);
    }
  });

  it("schreibt die Gründe auf Englisch", () => {
    expect(verdictCopy({ code: "best" }, en.study)).toEqual({ tone: "strong", title: "Best route" });
    expect(verdictCopy({ code: "noCheckout", detail: { kind: "total", total: 148, rest: 121 } }, en.study).note).toBe(
      "Adds up to 148, not 121",
    );
    expect(verdictCopy({ code: "noCheckout", detail: { kind: "notDouble" } }, en.study).note).toBe(
      "The last dart is not a double",
    );
    expect(verdictCopy({ code: "noCheckout", detail: { kind: "notCheckable" } }, de.study).note).toBe(
      "Der Rest ist nicht checkbar",
    );
  });
});

describe("setup that leaves a bogey number", () => {
  it("is light red and names the number", () => {
    const verdict = { code: "setupBogey", detail: { kind: "leavesBogey", leaves: 159 } } as const;
    expect(verdictCopy(verdict, de.study)).toEqual({
      tone: "bad",
      title: "Lässt eine Bogey-Zahl",
      note: "Lässt 159, nicht checkbar",
    });
    expect(verdictCopy(verdict, en.study)).toEqual({
      tone: "bad",
      title: "Leaves a bogey number",
      note: "Leaves 159, no checkout",
    });
  });
});

describe("setup that busts", () => {
  // Der Rest zu Beginn der Aufnahme ist auf Fehlwurf- und Zwei-Dart-Karten nicht der Rest der Karte: keine Behauptung darüber.
  it("is light red and names the score and the rest", () => {
    const verdict = { code: "setupBust", detail: { kind: "bust", total: 180, rest: 171 } } as const;
    expect(verdictCopy(verdict, de.study)).toEqual({
      tone: "bad",
      title: "Überworfen",
      note: "Ergibt 180 bei Rest 171",
    });
    expect(verdictCopy(verdict, en.study)).toEqual({
      tone: "bad",
      title: "Bust",
      note: "Scores 180 with 171 left",
    });
  });
});

describe("VerdictLine", () => {
  it("is announced as a status", () => {
    const html = renderToStaticMarkup(
      <I18nProvider locale="de">
        <VerdictLine verdict={{ code: "best" }} />
      </I18nProvider>,
    );
    expect(html).toContain('role="status"');
    expect(html).toContain("Bester Weg");
  });
});

describe("result rows", () => {
  it("names both dart rows for screen readers", async () => {
    const { StudyCard } = await import("./study-card");
    const { cardView } = await import("./card-view");
    const { cardById } = await import("@/lib/cards");
    const html = renderToStaticMarkup(
      <I18nProvider locale="de">
        <StudyCard
          view={cardView(cardById("r-121")!, de.study)}
          result={{ verdict: { code: "best" }, answer: { kind: "darts", darts: ["T20", "T11", "D14"] }, fixed: [] }}
        />
      </I18nProvider>,
    );
    expect(html).toContain('aria-label="Dein Weg"');
    expect(html).toContain('aria-label="Bester Weg"');
  });
});
