/* Roster, city map, interaction, and save-migration checks. Run: node tests/city-and-roster.js */
"use strict";
const path = require("path");
const fs = require("fs");
const root = path.join(__dirname, "..");
global.window = global;
require(path.join(root, "data/config.js"));
require(path.join(root, "data/items.js"));
require(path.join(root, "data/characters.js"));
require(path.join(root, "data/locations.js"));
require(path.join(root, "data/interactions.js"));
const Engine = require(path.join(root, "js/engine.js"));
const City = require(path.join(root, "js/city.js"));
// save.js reads localStorage only inside load/write; migrate is pure.
require(path.join(root, "js/save.js"));
const Save = global.Save;

const CFG = GAME_CONFIG, CHARS = GAME_CHARACTERS, ITEMS = GAME_ITEMS, LOCS = GAME_LOCATIONS, SCENES = GAME_INTERACTIONS;
let failures = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { failures++; console.error("FAIL:", msg); } }
function rngSeq(seed) { let s = seed || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const ctx = { Engine: Engine, characters: CHARS, locations: LOCS, interactions: SCENES, config: CFG, rng: rngSeq(7) };

/* ---------- Roster ---------- */
const STAGES = CFG.STAGE_ORDER;
const ORIGINAL = ["mira", "june", "sable", "noor", "tess"];
const NEW = ["rika", "dahlia", "ingrid"];
ok(CHARS.length === 8, "roster should have 8 characters, has " + CHARS.length);
ok(new Set(CHARS.map(function (c) { return c.id; })).size === CHARS.length, "character ids unique");
ORIGINAL.forEach(function (id) {
  const c = Engine.findCharacter(CHARS, id);
  ok(c && c.bodyType === "overall", id + " bodyType should be overall");
});
NEW.forEach(function (id) {
  const c = Engine.findCharacter(CHARS, id);
  ok(c, id + " exists");
  if (!c) return;
  ok(c.bodyType === "top-heavy", id + " bodyType should be top-heavy");
  ok(c.artStyle === "anime", id + " uses anime art");
  ok(Array.isArray(c.fatThresholds) && c.fatThresholds.length === CFG.FAT_STAGES, id + " has 5 fat thresholds");
  ok(Engine.validThresholds(c.fatThresholds, c.baseWeight, CFG.FAT_STAGES), id + " thresholds strictly increase above base");
  // Later stages show bigger visible changes, so the kg jumps should grow (non-decreasing).
  const all = [c.baseWeight].concat(c.fatThresholds);
  for (let i = 2; i < all.length; i++) ok(all[i] - all[i - 1] >= all[i - 1] - all[i - 2], id + " jump " + i + " should be >= previous jump");
  ok(/\b(2[5-9]|3\d)-year-old\b/.test(c.bio), id + " bio states an adult age (25+)");
});
CHARS.forEach(function (c) {
  ok(["overall", "top-heavy"].indexOf(c.bodyType) >= 0, c.id + " bodyType is overall/top-heavy");
  STAGES.forEach(function (k) {
    ok(c.images && c.images[k] && fs.existsSync(path.join(root, c.images[k])), c.id + " image " + k + " exists");
    ok(c.dialogue && c.dialogue[k] && c.dialogue[k].length >= 2, c.id + " dialogue " + k);
  });
  const t = Engine.thresholdsFor(c, CFG);
  ok(t.length === 5, c.id + " 5 thresholds");
  for (let i = 0; i < t.length; i++) ok(t[i] > (i ? t[i - 1] : c.baseWeight), c.id + " threshold " + i + " increases");
  // Each threshold resolves to its stage; just below resolves to the previous one.
  for (let i = 0; i < t.length; i++) {
    ok(Engine.resolveStage({ weight: t[i], fitness: 0 }, c, CFG).key === "fat" + (i + 1), c.id + " at " + t[i] + " is fat" + (i + 1));
    ok(Engine.resolveStage({ weight: t[i] - 0.05, fitness: 0 }, c, CFG).key === (i ? "fat" + i : "base"), c.id + " below " + t[i]);
  }
});
// Original characters keep the compounding 15% curve.
ok(JSON.stringify(Engine.thresholdsFor(Engine.findCharacter(CHARS, "mira"), CFG)) === JSON.stringify(Engine.fatThresholds(60, 5, 1.15)), "mira keeps 15% curve");
// Invalid overrides fall back.
ok(Engine.thresholdsFor({ baseWeight: 60, fatThresholds: [70, 65, 80, 90, 100] }, CFG)[0] === 69, "non-increasing override falls back");
// Art dimensions: new character art should match existing 720x1280 sprites (check WebP VP8/VP8X header).
function webpSize(file) {
  const b = fs.readFileSync(file);
  const fmt = b.toString("ascii", 12, 16);
  if (fmt === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (fmt === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (fmt === "VP8L") { const bits = b.readUInt32LE(21); return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]; }
  return [0, 0];
}
NEW.forEach(function (id) {
  STAGES.forEach(function (k) {
    const f = path.join(root, "assets/characters", id, k + ".webp");
    const sz = webpSize(f);
    ok(sz[0] === 720 && sz[1] === 1280, id + "/" + k + " is 720x1280 (got " + sz.join("x") + ")");
    ok(fs.statSync(f).size < 400 * 1024, id + "/" + k + " under 400 KB");
  });
  ok(fs.existsSync(path.join(root, "preview-" + id + ".jpg")), "preview-" + id + ".jpg exists");
});

/* ---------- Locations & activities ---------- */
const REQUIRED = ["home", "mall", "beach", "gym", "park", "cafe"];
REQUIRED.forEach(function (id) { ok(LOCS.some(function (l) { return l.id === id; }), "location " + id + " exists"); });
ok(new Set(LOCS.map(function (l) { return l.id; })).size === LOCS.length, "location ids unique");
const mall = LOCS.find(function (l) { return l.id === "mall"; });
ok(mall.activities.some(function (a) { return a.id === "food-court"; }), "mall has food court");
ok(mall.activities.some(function (a) { return a.wardrobe; }), "mall has a clothing store purchase");
LOCS.forEach(function (l) {
  ok(l.activities.length >= 3, l.id + " has 3+ activities");
  ok(l.x >= 0 && l.x <= 100 && l.y >= 0 && l.y <= 110, l.id + " pin in bounds");
  ok(new Set(l.activities.map(function (a) { return a.id; })).size === l.activities.length, l.id + " activity ids unique");
  l.activities.forEach(function (a) {
    ok(typeof a.cost === "number" && a.cost >= 0, l.id + ":" + a.id + " cost");
    ["base", "fit", "soft", "heavy"].forEach(function (t) { ok(a.lines && a.lines[t] && a.lines[t].length, l.id + ":" + a.id + " lines." + t); });
    if (a.grants) Object.keys(a.grants).forEach(function (iid) { ok(Engine.findItem(ITEMS, iid), l.id + ":" + a.id + " grants known item " + iid); });
    // Stat-changing activities must cost coins so they can't be spammed for free.
    if (a.weightDelta || a.fitnessDelta) ok(a.cost > 0, l.id + ":" + a.id + " changes stats so must cost coins");
  });
});

function freshState() {
  const s = Save.defaultState();
  s.coins = 10000;
  s.owned = {};
  CHARS.forEach(function (c) { s.owned[c.id] = { weight: c.baseWeight, fitness: 0, obtainedAt: 0 }; });
  return s;
}

let st = freshState();
let r = City.performActivity(st, { charId: "rika", locationId: "mall", activityId: "food-court" }, ctx);
ok(r.ok && st.coins === 10000 - 80 && st.owned.rika.weight === 59.5, "food court charges and adds weight");
ok(r.line && r.line.indexOf("Rika") >= 0 || r.line.length > 10, "activity line produced");
ok(st.city.activities["mall:food-court"] === 1, "activity counted");
r = City.performActivity(st, { charId: "rika", locationId: "gym", activityId: "weights" }, ctx);
ok(r.ok && st.owned.rika.fitness === 5, "weights add fitness");
r = City.performActivity(st, { charId: "rika", locationId: "cafe", activityId: "bakery-dozen" }, ctx);
ok(r.ok && st.inventory["donut-box"] === 1, "bakery grants items");
r = City.performActivity(st, { charId: "rika", locationId: "mall", activityId: "buy-outfit" }, ctx);
ok(r.ok && st.city.wardrobe.rika.length === 1, "buy outfit records wardrobe");
const coinsBefore = st.coins;
r = City.performActivity(st, { charId: "rika", locationId: "market", activityId: "dumpling-contest" }, ctx);
ok(r.ok && st.coins === coinsBefore - 120 + 150, "dumpling contest pays out");
st.coins = 10;
r = City.performActivity(st, { charId: "rika", locationId: "mall", activityId: "food-court" }, ctx);
ok(!r.ok && r.reason === "coins", "can't afford -> refused");
ok(st.coins === 10, "refused activity doesn't charge");
r = City.performActivity(st, { charId: "rika", locationId: "mall", activityId: "try-on" }, ctx);
ok(r.ok, "free activity works with low coins");
r = City.performActivity(st, { charId: "nobody", locationId: "mall", activityId: "try-on" }, ctx);
ok(!r.ok, "unknown character refused");
delete st.owned.ingrid;
r = City.performActivity(st, { charId: "ingrid", locationId: "beach", activityId: "swim-laps" }, ctx);
ok(!r.ok && r.reason === "not-owned", "unowned character refused");

// Stage-reactive lines: heavy tier picks heavy lines; top-heavy clothing store lines appear for top-heavy fat stages.
const rika = Engine.findCharacter(CHARS, "rika");
const tryOn = mall.activities.find(function (a) { return a.id === "try-on"; });
const heavyStage = Engine.resolveStage({ weight: 110, fitness: 0 }, rika, CFG);
ok(City.tierFor(heavyStage) === "heavy", "110 kg rika is heavy tier");
let sawTop = false;
const rr = rngSeq(3);
for (let i = 0; i < 40; i++) { const line = City.activityLine(tryOn, rika, heavyStage, rr); if (/button|chest/.test(line)) sawTop = true; }
ok(sawTop, "top-heavy try-on lines show up");
ok(City.tierFor(Engine.resolveStage({ weight: 60, fitness: 30 }, rika, CFG)) === "fit", "fit tier");
ok(City.tierFor(Engine.resolveStage({ weight: 64, fitness: 0 }, rika, CFG)) === "soft", "soft tier");

/* ---------- Interactions ---------- */
ok(SCENES.length >= 30, "at least 30 interaction scenes (" + SCENES.length + ")");
ok(new Set(SCENES.map(function (s) { return s.id; })).size === SCENES.length, "scene ids unique");
LOCS.forEach(function (l) {
  const n = SCENES.filter(function (s) { return s.location === l.id; }).length;
  ok(n >= 4, l.id + " has 4+ scenes (" + n + ")");
});
SCENES.forEach(function (s) {
  ok(LOCS.some(function (l) { return l.id === s.location; }), s.id + " location exists");
  if (s.pair) s.pair.forEach(function (id) { ok(Engine.findCharacter(CHARS, id), s.id + " pair member " + id + " exists"); });
  ok(s.lines && s.lines.length >= 2, s.id + " has lines");
  s.lines.forEach(function (ln) { ok(["A", "B", "N"].indexOf(ln[0]) >= 0 && typeof ln[1] === "string", s.id + " line format"); });
  if (s.extra) Object.keys(s.extra).forEach(function (k) { ok(City.checkWhen(k, { a: { tier: "base", bodyType: "overall" }, b: { tier: "base", bodyType: "overall" } }) !== undefined, s.id + " extra key " + k); });
  ok(NEW.concat(ORIGINAL).length && true, "");
});
const newInScenes = SCENES.filter(function (s) { return s.pair && s.pair.some(function (id) { return NEW.indexOf(id) >= 0; }); }).length;
ok(newInScenes >= 6, "new characters appear in 6+ pair scenes (" + newInScenes + ")");

st = freshState();
let av = City.availableScenes(st, "mall", "rika", "june", ctx);
ok(av.length && av[0].scene.id === "mall-platter-summit", "pair scene listed first for june+rika at mall");
ok(av[0].order[0] === "june" && av[0].order[1] === "rika", "pair scene seats June as A");
ok(!av.some(function (x) { return x.scene.id === "mall-try-on-tease"; }), "anyFat scene hidden at base weight");
st.owned.rika.weight = 80;
av = City.availableScenes(st, "mall", "rika", "june", ctx);
ok(av.some(function (x) { return x.scene.id === "mall-try-on-tease"; }), "anyFat scene shown once someone is soft");
r = City.performInteraction(st, { locationId: "mall", sceneId: "mall-platter-summit", ids: ["rika", "june"] }, ctx);
ok(r.ok && st.owned.june.weight === 62 + 3.5 && st.owned.rika.weight === 83.5, "pair scene applies effects to both");
ok(r.lines.some(function (l) { return /shelf/.test(l.text); }), "top-heavy extra lines appended when rika is soft");
ok(r.lines.every(function (l) { return l.text.indexOf("{") < 0; }), "names substituted");
ok(st.city.scenes["mall-platter-summit"] === 1, "scene counted");
// Asymmetric generic: fitVsFat seats the fit character as A.
st = freshState();
st.owned.mira.fitness = 30;
st.owned.tess.weight = 90;
av = City.availableScenes(st, "gym", "tess", "mira", ctx);
const riv = av.find(function (x) { return x.scene.id === "gym-rivalry"; });
ok(riv && riv.order[0] === "mira", "fitVsFat seats fit character as A");
ok(City.availableScenes(st, "gym", "mira", "mira", ctx).length === 0, "no scenes with self");
r = City.performInteraction(st, { locationId: "beach", sceneId: "mall-platter-summit", ids: ["mira", "tess"] }, ctx);
ok(!r.ok, "unavailable scene refused");
st.coins = 0;
r = City.performInteraction(st, { locationId: "gym", sceneId: "gym-rivalry", ids: ["mira", "tess"] }, ctx);
ok(!r.ok && r.reason === "coins", "scene needs coins");
// Every location has at least one generic scene available for any base-stage pair.
st = freshState();
LOCS.forEach(function (l) { ok(City.availableScenes(st, l.id, "sable", "tess", ctx).length >= 1, l.id + " has a scene for a generic pair"); });

/* ---------- Save migration ---------- */
const v1 = { version: 1, coins: 777, inventory: { "pizza-slice": 2 }, owned: { mira: { weight: 70, fitness: 3 }, june: { weight: 62, fitness: 0 } }, stats: { pulls: 9, workClicks: 4, itemsUsed: 2 }, flags: { seenIntro: true }, lastSession: null, workUntil: 0 };
const m = Save.migrate(JSON.parse(JSON.stringify(v1)));
ok(m.version === 2, "v1 migrates to v2");
ok(m.coins === 777 && m.inventory["pizza-slice"] === 2 && m.owned.mira.weight === 70 && m.stats.pulls === 9 && m.flags.seenIntro, "v1 data preserved");
ok(m.city && m.city.charId === null && JSON.stringify(m.city.visits) === "{}", "city block added");
const m2 = Save.migrate({ version: 2, coins: 1, owned: { mira: { weight: 60, fitness: 0 } }, city: { charId: "mira", companionId: "ghost", visits: { beach: 3, bad: "x" }, scenes: { a: 1 }, wardrobe: { mira: ["base", 4] } } });
ok(m2.city.charId === "mira" && m2.city.companionId === null, "v2 city sanitized (unowned companion dropped)");
ok(m2.city.visits.beach === 3 && m2.city.visits.bad === undefined, "bad counters dropped");
ok(m2.city.wardrobe.mira.length === 1, "wardrobe sanitized");
ok(Save.migrate(null).version === 2 && Save.migrate("junk").coins === CFG.STARTING_COINS, "garbage save -> defaults");
ok(Save.defaultState().city && Save.defaultState().version === 2, "default state has city");
ok(CFG.SAVE_KEY === "fitOrFeast.save.v1", "save key unchanged so existing saves load");

console.log(passes + " checks passed, " + failures + " failed.");
if (failures) { console.error("TEST FAILED"); process.exit(1); }
console.log("All city/roster checks passed.");
