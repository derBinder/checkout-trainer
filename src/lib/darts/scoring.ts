import { allCheckouts, isBogey } from "@/lib/darts/checkouts";
import { dartValue, routeTotal, type Dart, type Route } from "@/lib/darts/model";

const HALVINGS: Record<number, number> = {
  16: 4,
  8: 3,
  4: 2,
  12: 2,
  20: 2,
  2: 1,
  6: 1,
  10: 1,
  14: 1,
  18: 1,
};

/** Wie oft sich ein Doppel-Feld halbieren lässt (D16 -> 4, Bull -> 0). Nur für Doppel gedacht. */
export function halvings(d: Dart): number {
  if (d.ring !== "D") return 0;
  return HALVINGS[d.n] ?? 0;
}

const finishCache = new Map<number, boolean>();

function canFinish(rest: number, darts: number): boolean {
  const key = rest * 4 + darts;
  let result = finishCache.get(key);
  if (result === undefined) {
    result = allCheckouts(rest, darts as 1 | 2 | 3).length > 0;
    finishCache.set(key, result);
  }
  return result;
}

type TripleMiss = { index: number; left: number; dartsLeft: number; saved: boolean };

/**
 * Die Regel „Single statt Triple“, einmal für Rangfolge und Anzeige: je Triple des Wegs, was bleibt,
 * wenn nur das Single desselben Felds fällt, und ob sich das mit den übrigen Darts noch checken lässt.
 * Als Rückruf ohne Zwischenliste, weil die Rangfolge damit tausende Wege bewertet.
 */
function eachTripleMiss(route: Route, visit: (miss: TripleMiss) => void): void {
  let rest = routeTotal(route);
  route.forEach((dart, index) => {
    if (dart.ring === "T") {
      const left = rest - dart.n;
      const dartsLeft = route.length - index - 1;
      visit({ index, left, dartsLeft, saved: left >= 2 && canFinish(left, dartsLeft) });
    }
    rest -= dartValue(dart);
  });
}

/** Triples im Weg, nach deren Single desselben Felds mit den übrigen Darts kein Finish mehr möglich ist. */
export function unsavedTriples(route: Route): number {
  let unsaved = 0;
  eachTripleMiss(route, (miss) => {
    if (!miss.saved) unsaved++;
  });
  return unsaved;
}

/** Je Triple des Wegs, was nach dem Single bleibt, für die Anzeige. */
export function tripleMisses(route: Route): TripleMiss[] {
  const misses: TripleMiss[] = [];
  eachTripleMiss(route, (miss) => misses.push(miss));
  return misses;
}

/** Anzahl der Triples im Weg. */
export function triples(route: Route): number {
  return route.filter((d) => d.ring === "T").length;
}

/** Lexikografisch: höheres Feld zuerst (negativ = a vorn). */
function compareHigherFirst(a: Route, b: Route): number {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = dartValue(b[i]) - dartValue(a[i]);
    if (diff !== 0) return diff;
    const byField = b[i].n - a[i].n;
    if (byField !== 0) return byField;
  }
  return a.length - b.length;
}

type Scored = {
  route: Route;
  halvings: number;
  finisher: number;
  unsaved: number;
  triples: number;
};

function score(route: Route): Scored {
  const last = route[route.length - 1];
  return {
    route,
    halvings: halvings(last),
    finisher: dartValue(last),
    unsaved: unsavedTriples(route),
    triples: triples(route),
  };
}

/** Woran ein Vergleich zweier Wege entschieden wurde. */
export type RouteCriterion = "darts" | "halvings" | "finisher" | "unsaved" | "triples" | "fields";

/** Die Regeln in der Reihenfolge der Spezifikation; je Regel negativ = a ist besser. */
const ROUTE_CRITERIA: [RouteCriterion, (a: Scored, b: Scored) => number][] = [
  ["darts", (a, b) => a.route.length - b.route.length],
  ["halvings", (a, b) => b.halvings - a.halvings],
  ["finisher", (a, b) => b.finisher - a.finisher],
  ["unsaved", (a, b) => a.unsaved - b.unsaved],
  ["triples", (a, b) => a.triples - b.triples],
  ["fields", (a, b) => compareHigherFirst(a.route, b.route)],
];

// Ohne Zwischenlisten: rankCheckouts sortiert damit tausende Wege.
function compareScored(a: Scored, b: Scored): number {
  for (const [, diff] of ROUTE_CRITERIA) {
    const order = diff(a, b);
    if (order !== 0) return order;
  }
  return 0;
}

/** Negativ = a ist besser. Regeln in der Reihenfolge der Spezifikation. */
export function compareRoutes(a: Route, b: Route): number {
  return compareScored(score(a), score(b));
}

/** Wie compareRoutes, dazu das erste Kriterium mit Unterschied (null bei Gleichstand in allem). */
export function compareRoutesBy(a: Route, b: Route): { order: number; by: RouteCriterion | null } {
  const sa = score(a);
  const sb = score(b);
  for (const [by, diff] of ROUTE_CRITERIA) {
    const order = diff(sa, sb);
    if (order !== 0) return { order, by };
  }
  return { order: 0, by: null };
}

/** Alle Checkouts mit höchstens maxDarts Darts, bester zuerst. */
export function rankCheckouts(rest: number, maxDarts: 1 | 2 | 3): Route[] {
  return allCheckouts(rest, maxDarts)
    .map(score)
    .sort(compareScored)
    .map((s) => s.route);
}

export type Setup = { throws: Route; leaves: number };

/** Erlaubte Stellwürfe: S1–S20 und T1–T20, keine Doppel, kein Bull. */
const SETUP_DARTS: Dart[] = [
  ...Array.from({ length: 20 }, (_, i): Dart => ({ ring: "S", n: i + 1 })),
  ...Array.from({ length: 20 }, (_, i): Dart => ({ ring: "T", n: i + 1 })),
];

/** Bevorzugte Ein-Dart-Reste, früher ist besser. */
const PREFERRED_LEAVES = [32, 40, 16, 24, 36, 8, 20, 12, 4];

function countOnTwenty(route: Route): number {
  return route.filter((d) => d.n === 20).length;
}

/** Alle Wurffolgen aus erlaubten Feldern mit 1..darts Würfen (Reihenfolge: höhere Felder zuerst). */
function setupCandidates(rest: number, darts: number): Setup[] {
  const sorted = [...SETUP_DARTS].sort((a, b) => dartValue(b) - dartValue(a) || b.n - a.n);
  const result: Setup[] = [];
  const walk = (prefix: Route, from: number, remaining: number) => {
    if (prefix.length > 0) {
      const leaves = remaining;
      if (leaves >= 2 && !isBogey(leaves)) result.push({ throws: prefix, leaves });
    }
    if (prefix.length === darts) return;
    for (let i = from; i < sorted.length; i++) {
      const next = remaining - dartValue(sorted[i]);
      if (next >= 2) walk([...prefix, sorted[i]], i, next);
    }
  };
  walk([], 0, rest);
  return result;
}

/** Das Doppel oder Bull, mit dem ein Rest in einem Dart fällt, sonst null. */
export function oneDartFinisher(leave: number): Dart | null {
  if (leave === 50) return { ring: "D", n: 25 };
  return leave >= 2 && leave <= 40 && leave % 2 === 0 ? { ring: "D", n: leave / 2 } : null;
}

/**
 * Rangfolge eines Rests (kleiner ist besser), als Tupel:
 * 1. bevorzugtes Doppel nach PREFERRED_LEAVES,
 * 2. sonst irgendein Ein-Dart-Finish: mehr Halbierungen zuerst, Doppel vor Bull, höheres Doppel zuerst,
 * 3. sonst mit zwei Darts zu beenden: niedrigerer Rest zuerst,
 * 4. sonst niedrigster Rest.
 */
type LeaveRank = [0 | 1 | 2 | 3, number, number, number];

const leaveRankCache = new Map<number, LeaveRank>();

function leaveRank(leave: number): LeaveRank {
  let rank = leaveRankCache.get(leave);
  if (!rank) {
    rank = computeLeaveRank(leave);
    leaveRankCache.set(leave, rank);
  }
  return rank;
}

function computeLeaveRank(leave: number): LeaveRank {
  const preferred = PREFERRED_LEAVES.indexOf(leave);
  if (preferred !== -1) return [0, preferred, 0, 0];
  const finisher = oneDartFinisher(leave);
  if (finisher) {
    return [1, -halvings(finisher), leave === 50 ? 1 : 0, -leave];
  }
  if (canFinish(leave, 2)) return [2, leave, 0, 0];
  return [3, leave, 0, 0];
}

/** 0 bevorzugtes Doppel, 1 anderes Ein-Dart-Finish, 2 mit zwei Darts zu beenden, 3 sonst. */
export function leaveTier(leave: number): 0 | 1 | 2 | 3 {
  return leaveRank(leave)[0];
}

/** Woran ein Vergleich zweier Stellwürfe entschieden wurde. */
export type SetupCriterion =
  "tier" | "preferred" | "halvings" | "bull" | "leave" | "darts" | "triples" | "onTwenty" | "fields";

/** Bedeutung der Stellen 1 bis 3 von leaveRank, je Stufe. */
const LEAVE_CRITERIA: Record<0 | 1 | 2 | 3, SetupCriterion[]> = {
  0: ["preferred"],
  1: ["halvings", "bull", "leave"],
  2: ["leave"],
  3: ["leave"],
};

/**
 * Vergleich zweier Stellwürfe: erst der Rest (siehe leaveRank), bei gleichem Rest weniger
 * Würfe, weniger Triples, mehr Würfe auf die 20, höhere Felder. `order` negativ = a ist
 * besser; `by` ist das erste Kriterium mit Unterschied, null bei Gleichstand in allem.
 */
export function compareSetups(a: Setup, b: Setup): { order: number; by: SetupCriterion | null } {
  const ra = leaveRank(a.leaves);
  const rb = leaveRank(b.leaves);
  if (ra[0] !== rb[0]) return { order: ra[0] - rb[0], by: "tier" };
  const criteria = LEAVE_CRITERIA[ra[0]];
  for (let i = 0; i < criteria.length; i++) {
    if (ra[i + 1] !== rb[i + 1]) return { order: ra[i + 1] - rb[i + 1], by: criteria[i] };
  }
  // Ohne Zwischenlisten: der Vergleich läuft je Karte über tausende Stellwürfe.
  let order = a.throws.length - b.throws.length;
  if (order !== 0) return { order, by: "darts" };
  order = triples(a.throws) - triples(b.throws);
  if (order !== 0) return { order, by: "triples" };
  order = countOnTwenty(b.throws) - countOnTwenty(a.throws);
  if (order !== 0) return { order, by: "onTwenty" };
  order = compareHigherFirst(a.throws, b.throws);
  return order !== 0 ? { order, by: "fields" } : { order: 0, by: null };
}

/**
 * Bester Stellwurf mit bis zu `darts` Würfen, nach compareSetups.
 * Wirft, wenn kein gültiger Rest erreichbar ist.
 */
export function bestSetup(rest: number, darts: 1 | 2 | 3): Setup {
  const candidates = setupCandidates(rest, darts);
  if (candidates.length === 0) throw new Error(`Kein Stellwurf für Rest ${rest} mit ${darts} Darts`);
  // Nur der beste zählt: ein Durchlauf statt einer Sortierung.
  return candidates.reduce((best, c) => (compareSetups(c, best).order < 0 ? c : best));
}
