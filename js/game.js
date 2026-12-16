/* Fit or Feast — UI and game loop */
(function () {
  "use strict";

  var Engine = window.GameEngine;
  var Save = window.Save;
  var CFG = window.GAME_CONFIG;
  var ITEMS = window.GAME_ITEMS;
  var CHARS = window.GAME_CHARACTERS;

  var state;
  var currentCharId = null;
  var pendingUseItemId = null;
  var workTimer = null;
  var activeScreen = "home";

  var $ = function (id) { return document.getElementById(id); };

  function itemById(id) { return Engine.findItem(ITEMS, id); }
  function charById(id) { return Engine.findCharacter(CHARS, id); }

  function qty(id) { return (state.inventory && state.inventory[id]) || 0; }

  function addItem(id, n) {
    if (!state.inventory) state.inventory = {};
    state.inventory[id] = (state.inventory[id] || 0) + n;
    if (state.inventory[id] <= 0) delete state.inventory[id];
  }

  function persist() { Save.write(state); }

  function toast(msg) {
    var host = $("toast-host");
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2200);
  }

  function formatCoins(n) {
    return String(Math.floor(n));
  }

  function refreshHeader() {
    $("coin-count").textContent = formatCoins(state.coins);
    $("btn-pull").textContent = "Pull · " + CFG.PULL_COST;
    var tenBtn = $("btn-pull10");
    if (tenBtn) tenBtn.textContent = "10× Pull · " + CFG.PULL10_COST;
    $("work-hint").textContent = "+" + CFG.WORK_PAY + " coins";
  }

  function artClass(ch) {
    return ch && ch.artStyle === "pixel" ? " art-pixel" : "";
  }

  function showScreen(name) {
    if (name === "character" && !currentCharId) name = "collection";
    activeScreen = name;
    var screens = document.querySelectorAll(".screen");
    var i;
    for (i = 0; i < screens.length; i++) {
      screens[i].classList.toggle("active", screens[i].getAttribute("data-screen") === name);
    }
    var navs = document.querySelectorAll(".app-nav button");
    for (i = 0; i < navs.length; i++) {
      var target = navs[i].getAttribute("data-nav");
      navs[i].classList.toggle("active", target === name || (name === "character" && target === "collection"));
    }
    if (name === "home") renderHome();
    if (name === "inventory") renderInventory();
    if (name === "collection") renderCollection();
    if (name === "character") renderCharacter();
    if (name === "city") renderCity();
  }

  function renderHome() {
    var row = $("odds-row");
    row.innerHTML =
      '<span class="chip ssr">Character ' + Math.round(CFG.ODDS.character * 100) + '%</span>' +
      '<span class="chip food">Food ' + Math.round(CFG.ODDS.food * 100) + '%</span>' +
      '<span class="chip work">Workout pass ' + Math.round(CFG.ODDS.workout * 100) + '%</span>' +
      '<span class="chip token">Reroll ' + Math.round(CFG.ODDS.reroll * 100) + '%</span>';
    refreshHeader();
    updateWorkButton();
  }

  function renderInventory() {
    var host = $("inventory-list");
    var ids = Object.keys(state.inventory || {}).filter(function (id) {
      return qty(id) > 0 && itemById(id);
    });
    ids.sort(function (a, b) {
      var ia = itemById(a);
      var ib = itemById(b);
      var order = { food: 0, workout: 1, reroll: 2 };
      var da = (order[ia.type] != null ? order[ia.type] : 9) - (order[ib.type] != null ? order[ib.type] : 9);
      if (da !== 0) return da;
      if (ia.diet === ib.diet) return ia.name.localeCompare(ib.name);
      if (ia.diet === "healthy") return -1;
      if (ib.diet === "healthy") return 1;
      return ia.name.localeCompare(ib.name);
    });
    if (!ids.length) {
      host.innerHTML = '<p class="empty">Your bag is empty. Pull from the loot box!</p>';
      return;
    }
    host.innerHTML = ids.map(function (id) {
      var it = itemById(id);
      var tag = "";
      if (it.diet === "healthy") tag = '<span class="tag healthy">Healthy</span>';
      else if (it.diet === "junk") tag = '<span class="tag junk">Junk</span>';
      else if (it.type === "workout") tag = '<span class="tag workout">Workout</span>';
      else if (it.type === "reroll") tag = '<span class="tag reroll">Token</span>';
      var useBtn = (it.type === "food" || it.type === "workout")
        ? '<button class="btn btn-ghost" data-use="' + it.id + '" type="button">Use</button>'
        : "";
      return (
        '<article class="item-card">' +
          '<div class="emoji">' + it.emoji + '</div>' +
          '<div><h3>' + escapeHtml(it.name) + tag + '</h3><p>' + escapeHtml(it.blurb) + effectText(it) + '</p></div>' +
          '<div><div class="qty">×' + qty(id) + '</div>' + useBtn + '</div>' +
        '</article>'
      );
    }).join("");
    var buttons = host.querySelectorAll("[data-use]");
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (ev) {
        startUseItem(ev.currentTarget.getAttribute("data-use"));
      });
    }
  }

  function effectText(it) {
    var bits = [];
    if (it.weightDelta) {
      bits.push((it.weightDelta > 0 ? "+" : "") + it.weightDelta + " kg");
    }
    if (it.fitnessDelta) {
      bits.push((it.fitnessDelta > 0 ? "+" : "") + it.fitnessDelta + " fitness");
    }
    return bits.length ? " · " + bits.join(", ") : "";
  }

  function ownedIds() {
    return Object.keys(state.owned || {}).filter(function (id) { return charById(id); });
  }

  function startUseItem(itemId) {
    var ids = ownedIds();
    if (!ids.length) {
      toast("You don't have a character to use that on yet.");
      return;
    }
    if (ids.length === 1) {
      useItemOn(itemId, ids[0]);
      return;
    }
    pendingUseItemId = itemId;
    var it = itemById(itemId);
    var html = '<h2 id="modal-title">Use ' + escapeHtml(it.name) + '</h2><p class="lede">Choose a character.</p><div class="picker-list">';
    ids.forEach(function (id) {
      var ch = charById(id);
      var st = Engine.resolveStage(state.owned[id], ch, CFG);
      html += '<button type="button" data-pick="' + id + '"><img src="' + ch.images[st.key] + '" alt="">' +
        '<span><strong>' + escapeHtml(ch.name) + '</strong><br><small>' + escapeHtml(st.label) + '</small></span></button>';
    });
    html += '</div><button class="btn btn-ghost" id="modal-close" type="button">Cancel</button>';
    openModal(html, function (root) {
      root.querySelectorAll("[data-pick]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          closeModal();
          useItemOn(itemId, btn.getAttribute("data-pick"));
        });
      });
    });
  }

  function useItemOn(itemId, charId) {
    var it = itemById(itemId);
    var ch = charById(charId);
    if (!it || !ch || qty(itemId) < 1) return;
    if (!state.owned[charId]) return;
    var before = Engine.resolveStage(state.owned[charId], ch, CFG);
    state.owned[charId] = Engine.applyItem(state.owned[charId], it, ch, CFG);
    addItem(itemId, -1);
    state.stats.itemsUsed += 1;
    persist();
    var after = Engine.resolveStage(state.owned[charId], ch, CFG);
    currentCharId = charId;
    lastSpokenKey = "";
    showScreen("character");
    speakFor(ch, after.key, true);
    if (before.key !== after.key) {
      toast(ch.shortName + " is now " + after.label + "!");
    } else {
      toast("Used " + it.name + " on " + ch.shortName + ".");
    }
  }

  function renderCollection() {
    var host = $("roster-grid");
    host.innerHTML = CHARS.map(function (ch) {
      var owned = state.owned[ch.id];
      if (!owned) {
        return (
          '<button class="char-card locked" type="button" disabled>' +
            '<img class="sil' + artClass(ch) + '" src="' + ch.images.base + '" alt="">' +
            '<span class="rarity-pill">???</span>' +
            '<span class="meta"><span class="name">???</span><span class="sub">Not yet pulled</span></span>' +
          '</button>'
        );
      }
      var st = Engine.resolveStage(owned, ch, CFG);
      return (
        '<button class="char-card" type="button" data-open="' + ch.id + '">' +
          '<img class="' + artClass(ch).trim() + '" src="' + ch.images[st.key] + '" alt="' + escapeHtml(ch.name) + '">' +
          '<span class="rarity-pill">' + escapeHtml(ch.rarity) + '</span>' +
          '<span class="meta"><span class="name">' + escapeHtml(ch.name) + '</span>' +
          '<span class="sub">' + escapeHtml(st.label) + ' · ' + owned.weight.toFixed(1) + ' kg' +
          (ch.bodyType ? ' · ' + escapeHtml(ch.bodyType) : '') + '</span></span>' +
        '</button>'
      );
    }).join("");
    host.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentCharId = btn.getAttribute("data-open");
        showScreen("character");
      });
    });
  }

  var lastSpokenKey = "";

  function speakFor(ch, key, force) {
    var lines = (ch.dialogue && ch.dialogue[key]) || ch.dialogue.base || [""];
    var line;
    if (!force && lastSpokenKey === key && $("vn-line").textContent) return;
    line = lines[Math.floor(Math.random() * lines.length)];
    $("vn-line").textContent = line;
    lastSpokenKey = key;
  }

  function renderCharacter() {
    var ch = charById(currentCharId);
    if (!ch || !state.owned[currentCharId]) {
      showScreen("collection");
      return;
    }
    var owned = state.owned[currentCharId];
    var st = Engine.resolveStage(owned, ch, CFG);
    var img = $("vn-portrait");
    img.className = artClass(ch).trim();
    if (img.getAttribute("src") !== ch.images[st.key]) {
      img.style.opacity = "0.4";
      img.onload = function () { img.style.opacity = "1"; };
      img.src = ch.images[st.key];
      if (img.complete) img.style.opacity = "1";
    }
    img.alt = ch.name + " — " + st.label;
    $("vn-nameplate").textContent = ch.shortName || ch.name;
    $("vn-who").textContent = ch.name;
    speakFor(ch, st.key);
    $("char-bio").textContent = ch.bio;
    $("char-weight").textContent = owned.weight.toFixed(1) + " kg";
    var badge = $("char-stage");
    var tags = '<span class="badge ' + (st.path === "fit" ? "fit" : st.path === "fat" ? "fat" : "base") + '">' + escapeHtml(st.label) + '</span>';
    if (ch.job) tags += '<span class="badge job">' + escapeHtml(ch.job) + '</span>';
    if (ch.bodyType) tags += '<span class="badge type">' + escapeHtml(ch.bodyType) + '</span>';
    badge.className = "stat-tags";
    badge.innerHTML = tags;
    $("weight-bar").style.width = Math.round(st.weight.ratio * 100) + "%";
    $("fitness-bar").style.width = Math.round(st.fitness.ratio * 100) + "%";
    if (st.weight.next == null) {
      $("weight-label").textContent = "Max stage · " + owned.weight.toFixed(1) + " kg";
    } else {
      $("weight-label").textContent = owned.weight.toFixed(1) + " / " + st.weight.next.toFixed(1) + " kg";
    }
    if (st.fitness.next == null) {
      $("fitness-label").textContent = "Max stage · " + owned.fitness.toFixed(1);
    } else {
      $("fitness-label").textContent = owned.fitness.toFixed(1) + " / " + st.fitness.next.toFixed(1);
    }

    var usable = ITEMS.filter(function (it) {
      return (it.type === "food" || it.type === "workout") && qty(it.id) > 0;
    });
    var grid = $("use-grid");
    if (!usable.length) {
      grid.innerHTML = '<p class="empty" style="grid-column:1/-1">No food or workout passes. Pull from the loot box!</p>';
      return;
    }
    grid.innerHTML = usable.map(function (it) {
      return (
        '<button class="use-item" type="button" data-use="' + it.id + '">' +
          '<span class="emoji">' + it.emoji + '</span>' +
          '<span class="info"><strong>' + escapeHtml(it.name) + ' ×' + qty(it.id) + '</strong>' +
          '<small>' + effectText(it).replace(/^ · /, "") + '</small></span>' +
        '</button>'
      );
    }).join("");
    grid.querySelectorAll("[data-use]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        useItemOn(btn.getAttribute("data-use"), currentCharId);
      });
    });
  }

  function snapshotRelevant() {
    return {
      coins: state.coins,
      inventory: Save.clone(state.inventory || {}),
      owned: Save.clone(state.owned || {})
    };
  }

  function restoreSnapshot(snap) {
    state.coins = snap.coins;
    state.inventory = Save.clone(snap.inventory);
    state.owned = Save.clone(snap.owned);
  }

  function applyPullResult(result) {
    var info = { type: "none", itemId: result.itemId || null, characterId: result.characterId || null, payout: 0 };
    if (result.category === "character" && result.characterId) {
      if (state.owned[result.characterId]) {
        state.coins += CFG.DUPLICATE_PAYOUT;
        info.type = "duplicate";
        info.payout = CFG.DUPLICATE_PAYOUT;
      } else {
        var ch = charById(result.characterId);
        state.owned[result.characterId] = {
          weight: ch ? ch.baseWeight : 60,
          fitness: 0,
          obtainedAt: Date.now()
        };
        info.type = "newChar";
      }
    } else if (result.itemId) {
      addItem(result.itemId, 1);
      info.type = "item";
    }
    return info;
  }

  function undoGrant(grant, session) {
    if (!grant) return;
    if (grant.type === "item" && grant.itemId) addItem(grant.itemId, -1);
    if (grant.type === "duplicate") state.coins -= grant.payout || 0;
    if (grant.type === "newChar" && grant.characterId) {
      var later = null;
      var i;
      for (i = 0; i < session.slots.length; i++) {
        var g = session.slots[i].grant;
        if (g && g !== grant && g.characterId === grant.characterId && g.type === "duplicate") {
          later = g;
          break;
        }
      }
      if (later) {
        state.coins -= later.payout || 0;
        later.type = "newChar";
        later.payout = 0;
      } else {
        delete state.owned[grant.characterId];
      }
    }
  }

  function startSession(type, count, cost) {
    state.coins -= cost;
    var slots = [];
    var i;
    for (i = 0; i < count; i++) {
      var result = Engine.rollPull(Math.random, { items: ITEMS, characters: CHARS, config: CFG });
      var grant = applyPullResult(result);
      slots.push({ result: result, grant: grant });
    }
    state.lastSession = { type: type, confirmed: false, slots: slots };
    state.stats.pulls += count;
    state.lastPull = null;
    persist();
    refreshHeader();
    return state.lastSession;
  }

  function doPull() {
    if (state.coins < CFG.PULL_COST) {
      toast("Not enough coins. Go to work!");
      return;
    }
    shakeCapsule();
    startSession("single", 1, CFG.PULL_COST);
    setTimeout(function () {
      stopCapsule();
      showPullModal(state.lastSession.slots[0].result, 0);
    }, 650);
  }

  function doPull10() {
    if (state.coins < CFG.PULL10_COST) {
      toast("Need " + CFG.PULL10_COST + " coins for a 10× pull.");
      return;
    }
    shakeCapsule();
    startSession("x10", CFG.PULL10_COUNT, CFG.PULL10_COST);
    setTimeout(function () {
      stopCapsule();
      showTenModal();
    }, 650);
  }

  function shakeCapsule() {
    var cap = $("capsule");
    cap.classList.remove("shaking");
    void cap.offsetWidth;
    cap.classList.add("shaking");
  }
  function stopCapsule() {
    $("capsule").classList.remove("shaking");
  }

  function doRerollSlot(index) {
    var sess = state.lastSession;
    if (!sess || sess.confirmed) return;
    if (index < 0 || index >= sess.slots.length) return;
    if (qty("reroll-token") < 1) {
      toast("No reroll tokens.");
      return;
    }
    undoGrant(sess.slots[index].grant, sess);
    addItem("reroll-token", -1);
    var result = Engine.rollPull(Math.random, { items: ITEMS, characters: CHARS, config: CFG });
    var grant = applyPullResult(result);
    sess.slots[index] = { result: result, grant: grant };
    persist();
    refreshHeader();
    if (sess.type === "x10") showTenModal(true);
    else showPullModal(result, index);
  }

  function confirmPull() {
    if (state.lastSession) {
      state.lastSession.confirmed = true;
      persist();
    }
    closeModal();
    if (activeScreen === "inventory") renderInventory();
    if (activeScreen === "collection") renderCollection();
    if (activeScreen === "character") renderCharacter();
    refreshHeader();
  }

  function resultCardHtml(result, grant) {
    if (result.category === "character") {
      var ch = charById(result.characterId);
      var owned = state.owned[result.characterId];
      var st = owned && ch ? Engine.resolveStage(owned, ch, CFG) : { key: "base" };
      var src = ch ? (grant && grant.type === "duplicate" ? ch.images[st.key] : ch.images.base) : "";
      var sub = grant && grant.type === "duplicate"
        ? "Duplicate · +" + CFG.DUPLICATE_PAYOUT + " coins"
        : ((ch && ch.rarity) || "") + " · New";
      return { title: grant && grant.type === "duplicate" ? "Duplicate character" : "New character!",
        big: '<img class="rarity-glow' + artClass(ch) + '" src="' + src + '" alt="">',
        name: ch ? ch.name : "Unknown",
        sub: sub,
        detail: ch && grant && grant.type !== "duplicate" ? ch.bio : sub };
    }
    var it = itemById(result.itemId);
    return { title: it ? it.name : "Item",
      big: '<div class="big-emoji">' + (it ? it.emoji : "🎁") + '</div>',
      name: it ? it.name : "Unknown",
      sub: it ? (it.blurb + effectText(it)) : "",
      detail: it ? (it.blurb + effectText(it)) : "" };
  }

  function showPullModal(result, index) {
    if (index == null) index = 0;
    var sess = state.lastSession;
    var grant = sess && sess.slots[index] ? sess.slots[index].grant : null;
    var card = resultCardHtml(result, grant);
    var canReroll = qty("reroll-token") >= 1;
    var body = '<div class="result-art">' + card.big + '<h3>' + escapeHtml(card.name) + '</h3><p>' + escapeHtml(card.detail) + '</p></div>';
    var actions = '<div class="btn-row">';
    if (canReroll) {
      actions += '<button class="btn btn-rose" id="btn-reroll" type="button">Reroll · 🔮' + qty("reroll-token") + '</button>';
    }
    actions += '<button class="btn btn-gold" id="btn-keep" type="button">Keep</button></div>';
    if (result.itemId && (result.category === "food" || result.category === "workout") && ownedIds().length) {
      actions += '<button class="btn btn-ghost" id="btn-use-now" type="button" style="margin-top:8px">Keep &amp; use now</button>';
    }
    openModal('<h2 id="modal-title">' + escapeHtml(card.title) + '</h2>' + body + actions, function (root) {
      var keep = root.querySelector("#btn-keep");
      if (keep) keep.addEventListener("click", confirmPull);
      var reroll = root.querySelector("#btn-reroll");
      if (reroll) reroll.addEventListener("click", function () { doRerollSlot(index); });
      var useNow = root.querySelector("#btn-use-now");
      if (useNow) {
        useNow.addEventListener("click", function () {
          confirmPull();
          startUseItem(result.itemId);
        });
      }
    });
  }

  function showTenModal(skipAnim) {
    var sess = state.lastSession;
    if (!sess) return;
    var canReroll = qty("reroll-token") >= 1;
    var grid = '<div class="ten-grid">';
    var i;
    for (i = 0; i < sess.slots.length; i++) {
      var slot = sess.slots[i];
      var card = resultCardHtml(slot.result, slot.grant);
      var delay = skipAnim ? 0 : (0.05 + i * 0.08);
      var thumb = slot.result.category === "character" ? card.big.replace("rarity-glow", "rarity-glow").replace("class=\"result-art\"", "") : ('<div class="big">' + (itemById(slot.result.itemId) ? itemById(slot.result.itemId).emoji : "🎁") + '</div>');
      if (slot.result.category === "character") {
        var ch = charById(slot.result.characterId);
        var owned = state.owned[slot.result.characterId];
        var st = owned && ch ? Engine.resolveStage(owned, ch, CFG) : { key: "base" };
        var src = ch ? ch.images[(slot.grant && slot.grant.type === "duplicate") ? st.key : "base"] : "";
        thumb = '<img class="' + artClass(ch).trim() + '" src="' + src + '" alt="">';
      }
      grid += '<div class="ten-card" style="animation-delay:' + delay + 's' + (skipAnim ? ";animation:none;opacity:1;transform:none" : "") + '">' +
        thumb +
        '<strong>' + escapeHtml(card.name) + '</strong>' +
        '<small>' + escapeHtml(card.sub) + '</small>';
      if (canReroll) {
        grid += '<button class="btn btn-rose reroll-mini" type="button" data-reroll="' + i + '">Reroll</button>';
      }
      grid += '</div>';
    }
    grid += '</div>';
    var actions = '<button class="btn btn-gold" id="btn-keep" type="button">Keep all</button>';
    if (canReroll) {
      actions = '<p class="ten-note">🔮 ' + qty("reroll-token") + ' token' + (qty("reroll-token") === 1 ? "" : "s") + ' — reroll any one result.</p>' + actions;
    }
    openModal('<h2 id="modal-title">10× Pull</h2>' + grid + actions, function (root) {
      var keep = root.querySelector("#btn-keep");
      if (keep) keep.addEventListener("click", confirmPull);
      root.querySelectorAll("[data-reroll]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          doRerollSlot(parseInt(btn.getAttribute("data-reroll"), 10));
        });
      });
    });
  }

  function workTick() {
    var left = state.workUntil - Date.now();
    var btn = $("btn-work");
    var bar = $("work-bar");
    if (left <= 0) {
      btn.disabled = false;
      btn.textContent = "Go to Work";
      bar.style.width = "0%";
      if (workTimer) {
        clearInterval(workTimer);
        workTimer = null;
      }
      return;
    }
    btn.disabled = true;
    btn.textContent = "Working… " + (Math.ceil(left / 100) / 10).toFixed(1) + "s";
    var pct = Math.max(0, Math.min(100, 100 - (left / CFG.WORK_COOLDOWN_MS) * 100));
    bar.style.width = pct + "%";
  }

  function updateWorkButton() {
    if (Date.now() < state.workUntil) {
      if (!workTimer) workTimer = setInterval(workTick, 50);
      workTick();
    } else {
      workTick();
    }
  }

  function doWork() {
    if (Date.now() < state.workUntil) return;
    state.workUntil = Date.now() + CFG.WORK_COOLDOWN_MS;
    state.coins += CFG.WORK_PAY;
    state.stats.workClicks += 1;
    persist();
    refreshHeader();
    var wrap = document.querySelector(".work-wrap");
    var floater = document.createElement("div");
    floater.className = "float-coin";
    floater.textContent = "+" + CFG.WORK_PAY;
    wrap.appendChild(floater);
    setTimeout(function () { if (floater.parentNode) floater.parentNode.removeChild(floater); }, 900);
    updateWorkButton();
  }

  function openModal(html, bind) {
    var overlay = $("overlay");
    var modal = $("modal");
    modal.innerHTML = html;
    overlay.classList.add("open");
    var closer = modal.querySelector("#modal-close");
    if (closer) closer.addEventListener("click", closeModal);
    if (bind) bind(modal);
  }

  function closeModal() {
    $("overlay").classList.remove("open");
    $("modal").innerHTML = "";
  }

  function showHelp() {
    openModal(
      '<h2 id="modal-title">How to play</h2>' +
      '<p class="lede">A tiny visual-novel gacha about snacks, workouts, and one very persuadable gym receptionist.</p>' +
      '<ul style="padding-left:1.1rem;color:var(--muted);font-size:0.9rem;line-height:1.45">' +
      '<li><strong style="color:var(--text)">Pull</strong> costs ' + CFG.PULL_COST + ' coins. <strong style="color:var(--text)">10× Pull</strong> costs ' + CFG.PULL10_COST + ' coins (10% off). Odds: character ' + Math.round(CFG.ODDS.character*100) + '%, food ' + Math.round(CFG.ODDS.food*100) + '%, workout pass ' + Math.round(CFG.ODDS.workout*100) + '%, reroll token ' + Math.round(CFG.ODDS.reroll*100) + '%.</li>' +
      '<li><strong style="color:var(--text)">Go to Work</strong> earns ' + CFG.WORK_PAY + ' coins, with a ' + (CFG.WORK_COOLDOWN_MS/1000) + 's cooldown.</li>' +
      '<li>Feed <strong style="color:var(--text)">healthy food</strong> and use <strong style="color:var(--text)">workout passes</strong> to raise fitness (Toned, then Athletic).</li>' +
      '<li>Feed <strong style="color:var(--text)">junk food</strong> to raise weight. Each fat stage starts at about +15% over the last threshold (top-heavy characters use their own hand-tuned weights, with bigger jumps in later stages).</li>' +
      '<li>If she is heavy enough for a fat stage, that sprite takes priority even if fitness is high. Workouts and salads can bring weight back down.</li>' +
      '<li>Open the <strong style="color:var(--text)">City</strong> map to take a character to the mall, beach, gym, park, cafés, and more. Bring a companion for duo scenes.</li>' +
      '<li><strong style="color:var(--text)">Reroll tokens</strong> let you reroll a pull before you keep it. Duplicates of a character you already own pay ' + CFG.DUPLICATE_PAYOUT + ' coins.</li>' +
      '</ul>' +
      '<div class="btn-row"><button class="btn btn-gold" id="modal-close" type="button">Got it</button></div>' +
      '<button class="btn btn-ghost" id="btn-reset" type="button" style="margin-top:8px">Reset save data</button>',
      function (root) {
        root.querySelector("#btn-reset").addEventListener("click", function () {
          if (confirm("Reset all progress? This cannot be undone.")) {
            state = Save.reset();
            currentCharId = null;
            persist();
            closeModal();
            showScreen("home");
            refreshHeader();
            toast("Save reset. Mira is ready to start over.");
          }
        });
      }
    );
  }

  function showIntro() {
    var first = CHARS[0];
    openModal(
      '<h2 id="modal-title">Welcome to Fit or Feast</h2>' +
      '<p class="lede">' + escapeHtml(first.name) + ' just asked you to be her routine partner. You start with her already on your roster, a few snacks, and a gym pass.</p>' +
      '<p style="color:var(--muted);font-size:0.9rem">Pull the loot box for food, workout passes, reroll tokens, and more characters. A 10× pull is cheaper per box. What you feed someone changes the path they take.</p>' +
      '<button class="btn btn-gold" id="modal-close" type="button">Let\'s go</button>',
      function () {
        state.flags.seenIntro = true;
        persist();
      }
    );
  }


  /* ================= City map ================= */
  var City = window.CityEngine;
  var LOCS = window.GAME_LOCATIONS || [];
  var SCENES = window.GAME_INTERACTIONS || [];

  function cityCtx() {
    return { Engine: Engine, characters: CHARS, locations: LOCS, interactions: SCENES, config: CFG, rng: Math.random };
  }

  function locById(id) {
    for (var i = 0; i < LOCS.length; i++) if (LOCS[i].id === id) return LOCS[i];
    return null;
  }

  function cityParty() {
    var c = City.ensureCity(state);
    var ids = ownedIds();
    if (!c.charId || ids.indexOf(c.charId) < 0) c.charId = ids[0] || null;
    if (c.companionId && (ids.indexOf(c.companionId) < 0 || c.companionId === c.charId)) c.companionId = null;
    return c;
  }

  function portraitChip(id, label, slot) {
    if (!id) {
      return '<button type="button" class="party-chip empty-chip" data-slot="' + slot + '"><span class="pc-plus">+</span><span class="pc-meta"><small>' + label + '</small><strong>Add companion</strong></span></button>';
    }
    var ch = charById(id);
    var st = Engine.resolveStage(state.owned[id], ch, CFG);
    return '<button type="button" class="party-chip" data-slot="' + slot + '"><img class="' + artClass(ch).trim() + '" src="' + ch.images[st.key] + '" alt="">' +
      '<span class="pc-meta"><small>' + label + '</small><strong>' + escapeHtml(ch.shortName) + '</strong><em>' + escapeHtml(st.label) + ' · ' + state.owned[id].weight.toFixed(1) + ' kg</em></span></button>';
  }

  function cityMapSvg() {
    return '<svg class="city-svg" viewBox="0 0 100 110" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f8fa8"/><stop offset="1" stop-color="#1d5d78"/></linearGradient></defs>' +
      '<rect x="0" y="0" width="100" height="110" fill="#3b2a36"/>' +
      '<path d="M0 0 H100 V64 C90 70 84 74 76 80 C70 86 66 94 64 110 H0 Z" fill="#4a3442"/>' +
      '<path d="M100 64 C90 70 84 74 76 80 C70 86 66 94 64 110 H100 Z" fill="#e9cf98"/>' +
      '<path d="M100 74 C93 79 88 84 84 90 C80 96 78 102 77 110 H100 Z" fill="url(#sea)"/>' +
      '<path d="M100 80 C94 84 90 88 87 94" stroke="#bfe9f2" stroke-width="0.6" fill="none" opacity="0.7"/>' +
      '<path d="M100 88 C96 92 93 96 91 102" stroke="#bfe9f2" stroke-width="0.6" fill="none" opacity="0.6"/>' +
      '<ellipse cx="48" cy="54" rx="17" ry="12" fill="#3f7a46"/>' +
      '<ellipse cx="53" cy="57" rx="5" ry="3" fill="#4fa0bf"/>' +
      '<circle cx="40" cy="50" r="2.4" fill="#2f6337"/><circle cx="44" cy="61" r="2" fill="#2f6337"/><circle cx="58" cy="48" r="2.2" fill="#2f6337"/>' +
      '<g stroke="#6b5260" stroke-width="3.4" fill="none" stroke-linecap="round">' +
      '<path d="M4 34 H96"/><path d="M4 70 H70"/><path d="M34 4 V104"/><path d="M66 4 V76"/><path d="M34 70 C40 84 46 92 58 98"/></g>' +
      '<g stroke="#f0c36a" stroke-width="0.4" stroke-dasharray="1.6 1.6" fill="none" opacity="0.55">' +
      '<path d="M4 34 H96"/><path d="M4 70 H70"/><path d="M34 4 V104"/><path d="M66 4 V76"/></g>' +
      '<g fill="#5b4152">' +
      '<rect x="8" y="8" width="8" height="6" rx="1"/><rect x="40" y="8" width="20" height="9" rx="1.5"/><rect x="72" y="10" width="7" height="12" rx="1"/><rect x="83" y="12" width="9" height="8" rx="1"/>' +
      '<rect x="8" y="42" width="9" height="9" rx="1"/><rect x="72" y="46" width="12" height="6" rx="1"/><rect x="86" y="40" width="7" height="8" rx="1"/>' +
      '<rect x="8" y="76" width="10" height="5" rx="1"/><rect x="42" y="76" width="10" height="7" rx="1"/></g>' +
      '</svg>';
  }

  function renderCity() {
    var host = $("city-root");
    if (!host) return;
    var ids = ownedIds();
    var c = cityParty();
    var html = '<div class="party-row">' + portraitChip(c.charId, "Taking", "main") + portraitChip(c.companionId, "Companion", "companion") + '</div>';
    if (ids.length < 2) html += '<p class="city-hint">Pull more characters to bring a companion and unlock duo scenes.</p>';
    else html += '<p class="city-hint">Bring a companion to unlock duo scenes at each location.</p>';
    html += '<div class="city-map">' + cityMapSvg();
    LOCS.forEach(function (loc) {
      var visits = (state.city.visits && state.city.visits[loc.id]) || 0;
      html += '<button type="button" class="map-pin" data-loc="' + loc.id + '" style="left:' + loc.x + '%;top:' + (loc.y / 110 * 100) + '%;--pin:' + loc.color + '">' +
        '<span class="pin-ico">' + loc.emoji + '</span><span class="pin-name">' + escapeHtml(loc.name) + '</span>' +
        (visits ? '<span class="pin-visits">' + visits + '</span>' : '') + '</button>';
    });
    html += '</div>';
    host.innerHTML = html;
    host.querySelectorAll("[data-slot]").forEach(function (btn) {
      btn.addEventListener("click", function () { pickPartyMember(btn.getAttribute("data-slot")); });
    });
    host.querySelectorAll("[data-loc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!cityParty().charId) { toast("Pull a character first."); return; }
        City.visit(state, btn.getAttribute("data-loc"));
        persist();
        openLocation(btn.getAttribute("data-loc"));
      });
    });
  }

  function pickPartyMember(slot) {
    var c = cityParty();
    var ids = ownedIds().filter(function (id) { return slot === "main" || id !== c.charId; });
    if (!ids.length) { toast(slot === "main" ? "Pull a character first." : "You need a second character for a companion."); return; }
    var html = '<h2 id="modal-title">' + (slot === "main" ? "Who are you taking?" : "Bring a companion") + '</h2><div class="picker-list">';
    if (slot === "companion") html += '<button type="button" data-pick=""><span class="pc-plus">✕</span><span><strong>Go solo</strong></span></button>';
    ids.forEach(function (id) {
      var ch = charById(id);
      var st = Engine.resolveStage(state.owned[id], ch, CFG);
      html += '<button type="button" data-pick="' + id + '"><img class="' + artClass(ch).trim() + '" src="' + ch.images[st.key] + '" alt="">' +
        '<span><strong>' + escapeHtml(ch.name) + '</strong><br><small>' + escapeHtml(st.label) + ' · ' + escapeHtml(ch.bodyType || "") + '</small></span></button>';
    });
    html += '</div><button class="btn btn-ghost" id="modal-close" type="button">Cancel</button>';
    openModal(html, function (root) {
      root.querySelectorAll("[data-pick]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-pick") || null;
          if (slot === "main") {
            if (id === c.companionId) c.companionId = c.charId;
            c.charId = id;
          } else {
            c.companionId = id;
          }
          persist();
          closeModal();
          renderCity();
        });
      });
    });
  }

  function deltaText(w, f, cost, earn) {
    var bits = [];
    if (cost) bits.push("🪙 " + cost);
    else bits.push("Free");
    if (w) bits.push((w > 0 ? "+" : "") + w + " kg");
    if (f) bits.push((f > 0 ? "+" : "") + f + " fit");
    if (earn) bits.push("wins " + earn);
    return bits.join(" · ");
  }

  function openLocation(locId) {
    var loc = locById(locId);
    var c = cityParty();
    if (!loc || !c.charId) return;
    var ch = charById(c.charId);
    var html = '<div class="loc-head" style="--pin:' + loc.color + '"><span class="loc-ico">' + loc.emoji + '</span><div><h2 id="modal-title">' + escapeHtml(loc.name) + '</h2><p class="lede">' + escapeHtml(loc.blurb) + '</p></div></div>';
    html += '<h3 class="loc-sub">' + escapeHtml(ch.shortName) + "'s activities</h3><div class=\"act-list\">";
    loc.activities.forEach(function (a) {
      var poor = state.coins < (a.cost || 0);
      var extra = a.grants ? " · +items" : a.wardrobe ? " · new outfit" : "";
      html += '<button type="button" class="act-btn' + (poor ? " poor" : "") + '" data-act="' + a.id + '"><span class="emoji">' + a.emoji + '</span><span class="info"><strong>' + escapeHtml(a.name) + '</strong><small>' + deltaText(a.weightDelta, a.fitnessDelta, a.cost, a.earn) + extra + '</small></span></button>';
    });
    html += '</div>';
    if (c.companionId) {
      var comp = charById(c.companionId);
      var scenes = City.availableScenes(state, loc.id, c.charId, c.companionId, cityCtx());
      html += '<h3 class="loc-sub">With ' + escapeHtml(comp.shortName) + '</h3>';
      if (!scenes.length) {
        html += '<p class="city-hint">No duo scenes here for this pair right now. Try another location, or change their stages.</p>';
      } else {
        html += '<div class="act-list">';
        scenes.forEach(function (s) {
          var sc = s.scene;
          var e = (sc.effects && (sc.effects.both || sc.effects.A)) || {};
          html += '<button type="button" class="act-btn duo' + (state.coins < (sc.cost || 0) ? " poor" : "") + '" data-scene="' + sc.id + '"><span class="emoji">' + (sc.emoji || "💬") + '</span><span class="info"><strong>' + (sc.pair ? "★ " : "") + escapeHtml(sc.title) + '</strong><small>' + deltaText(e.w, e.f, sc.cost, sc.earn) + (sc.pair ? " · special pair" : "") + '</small></span></button>';
        });
        html += '</div>';
      }
    }
    html += '<div class="btn-row"><button class="btn btn-ghost" id="modal-close" type="button">Back to map</button></div>';
    openModal(html, function (root) {
      root.querySelectorAll("[data-act]").forEach(function (btn) {
        btn.addEventListener("click", function () { doActivity(loc.id, btn.getAttribute("data-act")); });
      });
      root.querySelectorAll("[data-scene]").forEach(function (btn) {
        btn.addEventListener("click", function () { doScene(loc.id, btn.getAttribute("data-scene")); });
      });
    });
  }

  function stageToasts(changes) {
    changes.forEach(function (chg) {
      if (chg.before.key !== chg.after.key) {
        var ch = charById(chg.id);
        toast(ch.shortName + " is now " + chg.after.label + "!");
      }
    });
  }

  function doActivity(locId, actId) {
    var c = cityParty();
    var res = City.performActivity(state, { charId: c.charId, locationId: locId, activityId: actId }, cityCtx());
    if (!res.ok) {
      toast(res.reason === "coins" ? "Not enough coins (need " + res.need + ")." : "Can't do that right now.");
      return;
    }
    persist();
    refreshHeader();
    var ch = charById(c.charId);
    var loc = locById(locId);
    var act = null;
    loc.activities.forEach(function (a) { if (a.id === actId) act = a; });
    var summary = [];
    if (res.cost) summary.push("−" + res.cost + " coins");
    if (res.earned) summary.push("+" + res.earned + " coins");
    if (act.weightDelta) summary.push((act.weightDelta > 0 ? "+" : "") + act.weightDelta + " kg");
    if (act.fitnessDelta) summary.push((act.fitnessDelta > 0 ? "+" : "") + act.fitnessDelta + " fitness");
    res.granted.forEach(function (g) { var it = itemById(g.itemId); if (it) summary.push("+" + g.count + " " + it.emoji + " " + it.name); });
    if (act.wardrobe) summary.push("Outfits bought: " + (state.city.wardrobe[c.charId] || []).length);
    var html = '<div class="scene-stage"><img class="' + artClass(ch).trim() + '" src="' + ch.images[res.after.key] + '" alt=""></div>' +
      '<div class="vn-dialogue scene-box"><div class="who">' + escapeHtml(ch.name) + ' · ' + escapeHtml(act.emoji + " " + act.name) + '</div><p>' + escapeHtml(res.line) + '</p></div>' +
      '<p class="scene-sum">' + escapeHtml(summary.join(" · ")) + ' · now ' + state.owned[c.charId].weight.toFixed(1) + ' kg (' + escapeHtml(res.after.label) + ')</p>' +
      '<div class="btn-row"><button class="btn btn-gold" id="btn-again" type="button">Again</button><button class="btn btn-ghost" id="btn-loc" type="button">' + escapeHtml(loc.name) + '</button></div>';
    openModal(html, function (root) {
      root.querySelector("#btn-again").addEventListener("click", function () { doActivity(locId, actId); });
      root.querySelector("#btn-loc").addEventListener("click", function () { openLocation(locId); });
    });
    stageToasts([{ id: c.charId, before: res.before, after: res.after }]);
    if (activeScreen === "city") renderCity();
  }

  function doScene(locId, sceneId) {
    var c = cityParty();
    var res = City.performInteraction(state, { locationId: locId, sceneId: sceneId, ids: [c.charId, c.companionId] }, cityCtx());
    if (!res.ok) {
      toast(res.reason === "coins" ? "Not enough coins (need " + res.need + ")." : "That scene isn't available.");
      return;
    }
    persist();
    refreshHeader();
    var a = charById(res.order[0]);
    var b = charById(res.order[1]);
    var aKey = res.changes[0].after.key;
    var bKey = res.changes[1].after.key;
    var idx = 0;
    var loc = locById(locId);
    var html = '<h2 id="modal-title" class="scene-title">' + escapeHtml((res.scene.emoji || "") + " " + res.scene.title) + '</h2>' +
      '<div class="scene-stage duo"><img id="duo-a" class="' + artClass(a).trim() + '" src="' + a.images[aKey] + '" alt=""><img id="duo-b" class="' + artClass(b).trim() + '" src="' + b.images[bKey] + '" alt=""></div>' +
      '<div class="vn-dialogue scene-box" id="scene-box"><div class="who" id="scene-who"></div><p id="scene-line"></p></div>' +
      '<p class="scene-sum" id="scene-sum"></p>' +
      '<div class="btn-row"><button class="btn btn-gold" id="btn-next" type="button">Next ▸</button><button class="btn btn-ghost" id="btn-loc" type="button">' + escapeHtml(loc.name) + '</button></div>';
    openModal(html, function (root) {
      function show() {
        var ln = res.lines[idx];
        root.querySelector("#scene-who").textContent = ln.who === "N" ? "" : ln.name;
        root.querySelector("#scene-line").textContent = ln.text;
        root.querySelector("#scene-line").className = ln.who === "N" ? "narration" : "";
        root.querySelector("#duo-a").classList.toggle("speaking", ln.who === "A");
        root.querySelector("#duo-b").classList.toggle("speaking", ln.who === "B");
        var last = idx >= res.lines.length - 1;
        root.querySelector("#btn-next").textContent = last ? "Done" : "Next ▸";
        if (last) {
          var e = res.scene.effects || {};
          var ea = e.A || e.both || {};
          var eb = e.B || e.both || {};
          var parts = [];
          if (res.cost) parts.push("−" + res.cost + " coins");
          if (res.earned) parts.push("+" + res.earned + " coins");
          parts.push(a.shortName + " " + state.owned[a.id].weight.toFixed(1) + " kg" + (ea.f ? " (" + (ea.f > 0 ? "+" : "") + ea.f + " fit)" : ""));
          parts.push(b.shortName + " " + state.owned[b.id].weight.toFixed(1) + " kg" + (eb.f ? " (" + (eb.f > 0 ? "+" : "") + eb.f + " fit)" : ""));
          root.querySelector("#scene-sum").textContent = parts.join(" · ");
        }
      }
      function next() {
        if (idx >= res.lines.length - 1) { openLocation(locId); return; }
        idx += 1;
        show();
      }
      root.querySelector("#btn-next").addEventListener("click", next);
      root.querySelector("#scene-box").addEventListener("click", next);
      root.querySelector("#btn-loc").addEventListener("click", function () { openLocation(locId); });
      show();
    });
    stageToasts(res.changes);
    if (activeScreen === "city") renderCity();
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bind() {
    document.querySelectorAll(".app-nav button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        showScreen(btn.getAttribute("data-nav"));
      });
    });
    $("btn-pull").addEventListener("click", doPull);
    $("btn-pull10").addEventListener("click", doPull10);
    $("btn-work").addEventListener("click", doWork);
    $("btn-help").addEventListener("click", showHelp);
    $("btn-back-roster").addEventListener("click", function () { showScreen("collection"); });
    $("overlay").addEventListener("click", function (ev) {
      if (ev.target.id === "overlay") {
        // Don't discard an unconfirmed pull by clicking the backdrop; require Keep.
        if (state.lastSession && !state.lastSession.confirmed && $("btn-keep")) return;
        closeModal();
      }
    });
    $("vn-dialogue").addEventListener("click", function () {
      var ch = charById(currentCharId);
      if (!ch || !state.owned[currentCharId]) return;
      var st = Engine.resolveStage(state.owned[currentCharId], ch, CFG);
      lastSpokenKey = "";
      speakFor(ch, st.key, true);
    });
  }

  function init() {
    if (!Engine || !Save || !CFG || !ITEMS || !CHARS || !City) {
      document.body.innerHTML = "<p style='padding:2rem;font-family:sans-serif'>Failed to load game data.</p>";
      return;
    }
    state = Save.load();
    bind();
    refreshHeader();
    showScreen("home");
    if (state.lastSession && !state.lastSession.confirmed) {
      if (state.lastSession.type === "x10") showTenModal(true);
      else showPullModal(state.lastSession.slots[0].result, 0);
    } else if (!state.flags.seenIntro) {
      showIntro();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
