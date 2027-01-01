import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compile } from "../scripts/impact-source.mjs";
import { measure, day, shift, validDay, groups, publicSummary } from "../src/features/impact/metrics.js";

const t = Date.parse("2026-04-02T20:59:00Z");
const offer = (id, delay, confirmed = true) => ({
  id,
  helperId: id,
  assistanceType: "rescue",
  createdAt: t + delay,
  confirmed,
});
const report = {
  id: "r",
  ownerId: "o",
  createdAt: t,
  resolvedAt: t + 61000,
  status: "resolved",
  outcome: "rescued",
  offers: [
    offer("o", 0),
    offer("late", 62000),
    offer("h", 3000),
    offer("h", 3000),
    offer("x", 1000, false),
    offer("bad", -1),
  ],
};
const lost = {
  id: "l",
  ownerId: "o",
  createdAt: t,
  closedAt: t + 62000,
  status: "closed",
  outcome: "reunited",
};
const booking = {
  id: "v",
  ownerId: "o",
  veterinarianId: "vet",
  acceptedAt: t,
  appointmentDateTime: t + 1,
  completedAt: t + 2,
  status: "completed",
};
const listing = { id: "a", status: "adopted", acceptedRequestId: "req", updatedAt: t + 1, ownerId: "o" };
const request = {
  id: "req",
  status: "accepted",
  listingId: "a",
  applicantId: "app",
  ownerId: "o",
  updatedAt: t,
};
const source = {
  sos: [
    report,
    report,
    { ...report, id: "b", outcome: "resolved" },
    { ...report, id: "c", outcome: undefined, offers: [] },
    { ...report, id: "d", outcome: "unnecessary" },
  ],
  adoptionListings: [listing, listing],
  adoptionRequests: [request],
  lostFoundReports: [lost, { ...lost, id: "f", ownerId: "finder" }],
  veterinaryAppointments: [booking, booking, { ...booking, id: "c", status: "cancelled" }],
};
const review = {
  sos: { r: { helpers: ["h", "x"], rescued: true }, b: { helpers: ["h"] } },
  reunions: [["l", "f"]],
  adoptions: ["a"],
  exclude: [],
};
const { rows, members } = compile(source, review);

test("first eligible offer, distinct verified helpers, explicit outcomes and credits", () => {
  const m = measure(rows);
  assert.deepEqual([m.reports, m.answered, m.average, m.rate], [3, 2, 1000, 200 / 3]);
  assert.deepEqual([m.rescues, m.unsuccessful, m.unknown, m.helpers, m.contributions], [1, 1, 1, 1, 2]);
  assert.equal(members.get("h").cases, 2);
  assert.equal(members.get("h").rescues, 1);
  assert.ok(!members.has("x"));
  assert.deepEqual([m.care, m.adoptions, m.reunions], [1, 1, 1]);
  assert.equal(members.get("finder").reunions, 1);
  assert.equal(members.get("app").adoptions, 1);
  assert.equal(members.get("o").adoptions, 1);
  assert.deepEqual(m.trend, [
    ["2026-04-02", 2],
    ["2026-04-03", 4],
  ]);
  assert.deepEqual(
    Object.keys(publicSummary(rows)).sort(),
    "rescues care adoptions reunions rate helpers contributions trend".split(" ").sort(),
  );
});
test("unverified claims, cancelled requests, unsuccessful reunion and repeated links", () => {
  const rejected = compile(
    {
      ...source,
      adoptionRequests: [{ ...request, status: "cancelled" }],
      lostFoundReports: [{ ...lost, outcome: "unmatched" }],
    },
    { ...review, sos: {}, reunions: [] },
  );
  const m = measure(rejected.rows);
  assert.deepEqual([m.rescues, m.contributions, m.adoptions, m.reunions], [0, 0, 0, 0]);
  assert.throws(() => compile(source, { ...review, reunions: [["l"], ["l", "f"]] }));
});
test("Amman calendar, cohorts, rolling windows, unavailable vs zero", () => {
  const a = day(t),
    b = day(t + 60000);
  assert.equal(shift(a, 1), b);
  assert.ok(!validDay("2026-02-29") && validDay("2024-02-29"));
  assert.deepEqual(groups(measure(rows, a, a).cohorts), [[a, 3, 2, 1]]);
  assert.equal(measure(rows, a, a).rescues, 0);
  assert.equal(measure(rows, b, b).rescues, 1);
  assert.equal(measure(rows, b, b).rate, null);
  assert.equal(measure([]).average, null);
  assert.equal(measure([{ type: "sos", date: b, delay: null }]).rate, 0);
  for (const n of [7, 30, 90]) {
    assert.equal(measure(rows, shift(shift(a, n), 1 - n)).reports, 0);
    assert.equal(measure(rows, shift(shift(a, n - 1), 1 - n)).reports, 3);
  }
});
test("three user tabs, stack impact and four admin tabs with dedicated statistics", () => {
  const nav = (name) => readFileSync("src/navigation/" + name + "Navigator.js", "utf8");
  assert.deepEqual(
    [...nav("App").matchAll(/<Tab.Screen name="([^"]+)"/g)].map((m) => m[1]),
    ["Homescreen", "communityposts", "account"],
  );
  assert.deepEqual(
    [...nav("Admin").matchAll(/<Tabs.Screen name="([^"]+)"/g)].map((m) => m[1]),
    ["Dashboard", "Statistics", "Review", "AdminAccount"],
  );
  assert.match(nav("App"), /route.name === "Homescreen" && screen !== "Home"/);
  assert.match(nav("App"), /<Stack.Screen name="Impact" component=\{ImpactScreen\}/);
  assert.match(nav("Admin"), /<Stack.Screen name="Reports" component=\{AdminList\}/);
  assert.match(nav("Admin"), /name="Statistics" component=\{AdminStatistics\}/);
  assert.doesNotMatch(nav("Admin"), /<PawMenu|<RegularScene/);
  assert.match(nav("Admin"), /name="Dashboard" component=\{AdminHome\}/);
});

test("visibility gating ignores unmeasured sections, pauses skipped cards and resumes on return",async()=>{
 const {createViewport}=await import("../src/features/impact/visibility.js");
 const viewport=createViewport();
 let calls=0;
 const unsubscribe=viewport.subscribe(()=>calls++);
 assert.equal(viewport.visible(null,250,600),false);
 assert.equal(viewport.visible(550,250,600),false);
 viewport.update(80);
 assert.equal(viewport.visible(550,250,600),true);
 viewport.update(1400);
 assert.equal(viewport.visible(550,250,600),false);
 assert.equal(viewport.visible(1200,600,600),true);
 unsubscribe();
 viewport.update(500);
 assert.equal(calls,2);
 assert.equal(viewport.visible(550,250,600),true);
});

test("published impact snapshots accept empty data and reject malformed chart inputs", async () => {
  const { parseImpact } = await import("../src/features/impact/metrics.js");
  const summary = publicSummary([]);
  assert.deepEqual(parseImpact("impact/public", JSON.stringify(summary)), summary);
  assert.deepEqual(parseImpact("impact/admin", "[]"), []);
  assert.throws(() => parseImpact("impact/admin", '[{"date":"2026-01-01","type":"closure"}]'));
  assert.throws(() => parseImpact("impact/public", JSON.stringify({...summary, trend:[null]})));
  assert.throws(() => parseImpact("impactMembers/uid", "{}"));
});
