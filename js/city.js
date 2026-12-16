/* City map logic: activities and location interactions.
   Pure functions over the save state. Works in the browser (window.CityEngine) and Node. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityEngine = api;
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this, function () {
  "use strict";

  function emptyCity() {
    return { charId: null, companionId: null, visits: {}, activities: {}, scenes: {}, wardrobe: {} };
  }

  function ensureCity(state) {
    if (!state.city || typeof state.city !== "object") state.city = emptyCity();
    var c = state.city;
    var d = emptyCity();
    Object.keys(d).forEach(function (k) {
      if (c[k] === undefined || (typeof d[k] === "object" && d[k] !== null && (typeof c[k] !== "object" || c[k] === null))) c[k] = d[k];
    });
    return c;
  }

  function findById(list, id) {
    for (var i = 0; i < (list || []).length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* base | fit | soft (Fat 1-2) | heavy (Fat 3-5) */
  function tierFor(stage) {
    if (!stage) return "base";
    if (stage.path === "fat") return stage.stage >= 3 ? "heavy" : "soft";
    if (stage.path === "fit") return "fit";
    return "base";
  }

  function pickFrom(arr, rng) {
    if (!arr || !arr.length) return "";
    var r = typeof rng === "function" ? rng() : Math.random();
    var i = Math.floor(r * arr.length);
    return arr[Math.min(i, arr.length - 1)];
  }

  function fill(text, names) {
    return String(text)
      .replace(/\{name\}/g, names.name || "")
      .replace(/\{A\}/g, names.A || "")
      .replace(/\{B\}/g, names.B || "");
  }

  function activityLine(activity, charDef, stage, rng) {
    var tier = tierFor(stage);
    var lines = activity.lines || {};
    var pool = lines[tier];
    if (charDef && charDef.bodyType === "top-heavy" && lines.topHeavy && (tier === "soft" || tier === "heavy")) {
      pool = (pool || []).concat(lines.topHeavy, lines.topHeavy);
    }
    if (!pool || !pool.length) pool = lines.base || [""];
    return fill(pickFrom(pool, rng), { name: (charDef && (charDef.shortName || charDef.name)) || "" });
  }

  function addInv(state, id, n) {
    if (!state.inventory) state.inventory = {};
    state.inventory[id] = (state.inventory[id] || 0) + n;
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }

  function applyDelta(ctx, state, charId, w, f) {
    var ch = findById(ctx.characters, charId);
    state.owned[charId] = ctx.Engine.applyItem(state.owned[charId], { weightDelta: w || 0, fitnessDelta: f || 0 }, ch, ctx.config);
  }

  function performActivity(state, opts, ctx) {
    ensureCity(state);
    var loc = findById(ctx.locations, opts.locationId);
    var act = loc ? findById(loc.activities, opts.activityId) : null;
    var ch = findById(ctx.characters, opts.charId);
    if (!loc || !act) return { ok: false, reason: "unknown-activity" };
    if (!ch || !state.owned || !state.owned[opts.charId]) return { ok: false, reason: "not-owned" };
    var cost = act.cost || 0;
    if (state.coins < cost) return { ok: false, reason: "coins", need: cost };
    var before = ctx.Engine.resolveStage(state.owned[opts.charId], ch, ctx.config);
    state.coins -= cost;
    applyDelta(ctx, state, opts.charId, act.weightDelta, act.fitnessDelta);
    if (act.earn) state.coins += act.earn;
    var granted = [];
    if (act.grants) {
      Object.keys(act.grants).forEach(function (id) {
        addInv(state, id, act.grants[id]);
        granted.push({ itemId: id, count: act.grants[id] });
      });
    }
    if (act.wardrobe) {
      var list = state.city.wardrobe[opts.charId] || [];
      list.push(before.key);
      state.city.wardrobe[opts.charId] = list;
    }
    var akey = loc.id + ":" + act.id;
    state.city.activities[akey] = (state.city.activities[akey] || 0) + 1;
    var after = ctx.Engine.resolveStage(state.owned[opts.charId], ch, ctx.config);
    return {
      ok: true,
      line: activityLine(act, ch, before, ctx.rng),
      cost: cost,
      earned: act.earn || 0,
      granted: granted,
      before: before,
      after: after,
      stageChanged: before.key !== after.key
    };
  }

  function visit(state, locationId) {
    ensureCity(state);
    state.city.visits[locationId] = (state.city.visits[locationId] || 0) + 1;
  }

  /* Conditions a generic scene can require. */
  function checkWhen(when, info) {
    if (!when) return true;
    var list = Array.isArray(when) ? when : [when];
    return list.every(function (w) {
      var a = info.a, b = info.b;
      switch (w) {
        case "anyFat": return a.tier === "soft" || a.tier === "heavy" || b.tier === "soft" || b.tier === "heavy";
        case "bothFat": return (a.tier === "soft" || a.tier === "heavy") && (b.tier === "soft" || b.tier === "heavy");
        case "anyHeavy": return a.tier === "heavy" || b.tier === "heavy";
        case "anyFit": return a.tier === "fit" || b.tier === "fit";
        case "fitVsFat": return (a.tier === "fit" && (b.tier === "soft" || b.tier === "heavy")) || (b.tier === "fit" && (a.tier === "soft" || a.tier === "heavy"));
        case "aFitBFat": return a.tier === "fit" && (b.tier === "soft" || b.tier === "heavy");
        case "anyTopHeavy": return a.bodyType === "top-heavy" || b.bodyType === "top-heavy";
        case "topHeavyFat": return (a.bodyType === "top-heavy" && a.tier !== "base" && a.tier !== "fit") || (b.bodyType === "top-heavy" && b.tier !== "base" && b.tier !== "fit");
        case "bothTopHeavy": return a.bodyType === "top-heavy" && b.bodyType === "top-heavy";
        default: return false;
      }
    });
  }

  function charInfo(state, id, ctx) {
    var ch = findById(ctx.characters, id);
    var st = ctx.Engine.resolveStage(state.owned[id], ch, ctx.config);
    return { id: id, def: ch, stage: st, tier: tierFor(st), bodyType: ch.bodyType || "overall", name: ch.shortName || ch.name };
  }

  /* Returns [{ scene, order: [idA, idB] }], pair-specific scenes first. */
  function availableScenes(state, locationId, idA, idB, ctx) {
    if (!idA || !idB || idA === idB) return [];
    if (!state.owned || !state.owned[idA] || !state.owned[idB]) return [];
    var out = [];
    var specific = [];
    (ctx.interactions || []).forEach(function (sc) {
      if (sc.location !== locationId) return;
      var order;
      if (sc.pair) {
        if (sc.pair[0] === idA && sc.pair[1] === idB) order = [idA, idB];
        else if (sc.pair[0] === idB && sc.pair[1] === idA) order = [idB, idA];
        else return;
      } else {
        order = [idA, idB];
      }
      var a = charInfo(state, order[0], ctx);
      var b = charInfo(state, order[1], ctx);
      if (!checkWhen(sc.when, { a: a, b: b })) {
        if (!sc.pair) {
          // Try the other seat order for asymmetric conditions.
          a = charInfo(state, order[1], ctx);
          b = charInfo(state, order[0], ctx);
          if (!checkWhen(sc.when, { a: a, b: b })) return;
          order = [order[1], order[0]];
        } else return;
      }
      (sc.pair ? specific : out).push({ scene: sc, order: order });
    });
    return specific.concat(out);
  }

  function extraConditionsMet(key, info) {
    return checkWhen(key, info);
  }

  function performInteraction(state, opts, ctx) {
    ensureCity(state);
    var list = availableScenes(state, opts.locationId, opts.ids[0], opts.ids[1], ctx);
    var hit = null;
    for (var i = 0; i < list.length; i++) if (list[i].scene.id === opts.sceneId) hit = list[i];
    if (!hit) return { ok: false, reason: "unavailable" };
    var sc = hit.scene;
    var cost = sc.cost || 0;
    if (state.coins < cost) return { ok: false, reason: "coins", need: cost };
    var a = charInfo(state, hit.order[0], ctx);
    var b = charInfo(state, hit.order[1], ctx);
    var info = { a: a, b: b };
    var names = { A: a.name, B: b.name };
    var lines = (sc.lines || []).slice();
    if (sc.extra) {
      Object.keys(sc.extra).forEach(function (k) {
        if (extraConditionsMet(k, info)) lines = lines.concat(sc.extra[k]);
      });
    }
    var outLines = lines.map(function (ln) {
      var who = ln[0];
      var speaker = who === "A" ? a : who === "B" ? b : null;
      return { who: who, charId: speaker ? speaker.id : null, name: speaker ? speaker.name : "", text: fill(ln[1], names) };
    });
    state.coins -= cost;
    var eff = sc.effects || {};
    var ea = eff.A || eff.both || {};
    var eb = eff.B || eff.both || {};
    applyDelta(ctx, state, a.id, ea.w, ea.f);
    applyDelta(ctx, state, b.id, eb.w, eb.f);
    if (sc.earn) state.coins += sc.earn;
    state.city.scenes[sc.id] = (state.city.scenes[sc.id] || 0) + 1;
    var a2 = charInfo(state, a.id, ctx);
    var b2 = charInfo(state, b.id, ctx);
    return {
      ok: true,
      scene: sc,
      order: [a.id, b.id],
      lines: outLines,
      cost: cost,
      earned: sc.earn || 0,
      changes: [
        { id: a.id, before: a.stage, after: a2.stage },
        { id: b.id, before: b.stage, after: b2.stage }
      ]
    };
  }

  return {
    emptyCity: emptyCity,
    ensureCity: ensureCity,
    tierFor: tierFor,
    activityLine: activityLine,
    performActivity: performActivity,
    visit: visit,
    checkWhen: checkWhen,
    availableScenes: availableScenes,
    performInteraction: performInteraction
  };
});
