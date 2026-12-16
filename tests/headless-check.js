/* Headless browser smoke test: loads index.html from file:// in Chrome via the
   DevTools protocol, drives the City map, and fails on any console error or exception.
   Usage: node tests/headless-check.js [--shots outDir]
   Needs Google Chrome/Chromium on PATH (CHROME env var overrides). Node 22+ (global WebSocket). */
"use strict";
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const root = path.join(__dirname, "..");
const shotsIdx = process.argv.indexOf("--shots");
const shotsDir = shotsIdx > 0 ? process.argv[shotsIdx + 1] : null;
const chromeBin = process.env.CHROME || ["google-chrome", "chromium", "chromium-browser"].find(function (b) {
  try { require("child_process").execSync("command -v " + b, { stdio: "ignore" }); return true; } catch (e) { return false; }
});
if (!chromeBin) { console.log("SKIP: no Chrome found"); process.exit(0); }

const port = 9300 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fof-chrome-"));
const chrome = spawn(chromeBin, ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function main() {
  let targets;
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch("http://127.0.0.1:" + port + "/json")).json(); if (targets.length) break; } catch (e) { /* wait */ }
    await sleep(200);
  }
  const page = targets.find(function (t) { return t.type === "page"; });
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(function (r) { ws.onopen = r; });
  let id = 0;
  const pending = {};
  const errors = [];
  ws.onmessage = function (ev) {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending[msg.id]) { pending[msg.id](msg); delete pending[msg.id]; return; }
    if (msg.method === "Runtime.exceptionThrown") errors.push("exception: " + JSON.stringify(msg.params.exceptionDetails.exception && msg.params.exceptionDetails.exception.description || msg.params.exceptionDetails.text));
    if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "assert")) errors.push("console.error: " + msg.params.args.map(function (a) { return a.value || a.description; }).join(" "));
    if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error" && !/fonts\.g/.test(msg.params.entry.url || "") && !/net::ERR_/.test(msg.params.entry.text)) errors.push("log: " + msg.params.entry.text + " " + (msg.params.entry.url || ""));
  };
  function send(method, params) {
    return new Promise(function (r) { const mid = ++id; pending[mid] = r; ws.send(JSON.stringify({ id: mid, method: method, params: params || {} })); });
  }
  async function evaluate(expr) {
    const res = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (res.result.exceptionDetails) throw new Error("eval failed: " + expr + " :: " + JSON.stringify(res.result.exceptionDetails.exception && res.result.exceptionDetails.exception.description));
    return res.result.result.value;
  }
  async function shot(name) {
    if (!shotsDir) return;
    fs.mkdirSync(shotsDir, { recursive: true });
    const res = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(shotsDir, name + ".png"), Buffer.from(res.result.data, "base64"));
  }
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
  const url = "file://" + path.join(root, "index.html");

  // 1) Seed an old v1 save to exercise migration.
  await send("Page.navigate", { url: url });
  await sleep(1200);
  await evaluate("localStorage.setItem('fitOrFeast.save.v1', JSON.stringify({version:1,coins:5000,inventory:{'garden-salad':1},owned:{mira:{weight:60,fitness:0},june:{weight:62,fitness:0},rika:{weight:56,fitness:0}},stats:{pulls:3,workClicks:0,itemsUsed:0},flags:{seenIntro:true},lastSession:null,workUntil:0}))");
  await send("Page.reload", {});
  await sleep(1500);
  const checks = [];
  function check(name, ok) { checks.push([name, !!ok]); }
  check("home renders", await evaluate("document.getElementById('coin-count').textContent === '5000'"));
  await shot("01-home");
  await evaluate("document.querySelector('[data-nav=city]').click()");
  await sleep(300);
  check("city screen active", await evaluate("document.getElementById('screen-city').classList.contains('active')"));
  check("8 map pins", await evaluate("document.querySelectorAll('.map-pin').length") === 8);
  await shot("02-city");
  // choose companion june
  await evaluate("document.querySelector('[data-slot=companion]').click()");
  await sleep(200);
  await evaluate("document.querySelector('[data-pick=june]').click()");
  await sleep(200);
  check("companion set", await evaluate("JSON.parse(localStorage.getItem('fitOrFeast.save.v1')).city.companionId") === "june");
  // switch main to rika
  await evaluate("document.querySelector('[data-slot=main]').click()");
  await sleep(200);
  await evaluate("document.querySelector('[data-pick=rika]').click()");
  await sleep(200);
  await evaluate("document.querySelector('[data-loc=mall]').click()");
  await sleep(300);
  check("location modal open", await evaluate("document.getElementById('overlay').classList.contains('open')"));
  check("duo scenes listed", await evaluate("document.querySelectorAll('[data-scene]').length") >= 2);
  await shot("03-mall");
  await evaluate("document.querySelector('[data-act=food-court]').click()");
  await sleep(300);
  const w = await evaluate("JSON.parse(localStorage.getItem('fitOrFeast.save.v1')).owned.rika.weight");
  check("food court added weight", w > 56);
  await shot("04-activity");
  await evaluate("document.getElementById('btn-loc').click()");
  await sleep(200);
  await evaluate("document.querySelector('[data-scene=mall-platter-summit]').click()");
  await sleep(300);
  for (let i = 0; i < 10; i++) {
    const label = await evaluate("document.getElementById('btn-next') ? document.getElementById('btn-next').textContent : ''");
    if (label === "Done") break;
    if (i === 2) await shot("05-scene");
    await evaluate("document.getElementById('btn-next').click()");
    await sleep(120);
  }
  check("scene recorded", await evaluate("JSON.parse(localStorage.getItem('fitOrFeast.save.v1')).city.scenes['mall-platter-summit']") === 1);
  check("save version 2", await evaluate("JSON.parse(localStorage.getItem('fitOrFeast.save.v1')).version") === 2);
  await evaluate("document.getElementById('btn-next').click()");
  await sleep(200);
  await evaluate("document.getElementById('modal-close').click()");
  await sleep(200);
  // Roster and character screens still work
  await evaluate("document.querySelector('[data-nav=collection]').click()");
  await sleep(200);
  check("roster shows 8 cards", await evaluate("document.querySelectorAll('.char-card').length") === 8);
  await evaluate("document.querySelector('[data-open=rika]').click()");
  await sleep(300);
  check("character screen", await evaluate("document.getElementById('screen-character').classList.contains('active')"));
  await evaluate("document.getElementById('vn-dialogue').click()");
  await shot("06-character");
  // broken images?
  const broken = await evaluate("Array.from(document.images).filter(function(i){return i.complete && i.naturalWidth===0;}).map(function(i){return i.src;})");
  check("no broken images", broken.length === 0);
  // desktop width
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await evaluate("document.querySelector('[data-nav=city]').click()");
  await sleep(300);
  await shot("07-desktop-city");

  ws.close();
  let failed = false;
  checks.forEach(function (c) { console.log((c[1] ? "ok   " : "FAIL ") + c[0]); if (!c[1]) failed = true; });
  if (broken.length) console.log("broken:", broken);
  if (errors.length) { failed = true; console.log("Console errors:\n  " + errors.join("\n  ")); }
  else console.log("ok   no console errors");
  return failed;
}

main().then(function (failed) {
  chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
  if (failed) { console.log("\nHEADLESS CHECK FAILED"); process.exit(1); }
  console.log("\nHeadless check passed.");
}).catch(function (err) {
  chrome.kill();
  console.error(err);
  process.exit(1);
});
