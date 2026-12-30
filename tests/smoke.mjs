// Headless smoke test for Stack the Lighthouse (booth build).
// Uses the locally cached Chromium via raw CDP - no npm dependencies.
// Run: node tests/smoke.mjs
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const indexPath = join(here, "..", "index.html");
const pageUrl = pathToFileURL(indexPath).href;

function findChromium() {
  const base = join(homedir(), ".cache", "ms-playwright");
  if (existsSync(base)) {
    for (const dir of readdirSync(base).sort().reverse()) {
      const bin = join(base, dir, "chrome-linux64", "chrome");
      if (existsSync(bin)) return bin;
    }
  }
  return null;
}

let passed = 0, failed = 0;
function check(name, cond, extra = "") {
  if (cond) { passed++; console.log("  ok  " + name); }
  else { failed++; console.log("FAIL  " + name + (extra ? " :: " + extra : "")); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- static English scan (interface strings) ----------
console.log("[static] English interface scan");
{
  const html = readFileSync(indexPath, "utf8");
  check("html lang=en", html.includes('<html lang="en">'));
  check("title is Stack the Lighthouse", html.includes("<title>Stack the Lighthouse</title>"));
  check("no openplay meta", !html.includes("openplay"));
  check("no host dy coupling", !/\bdy\s*\./.test(html) && !html.includes("deferFeedReady"));
  // Strip block comments, then allow only internal data keys (level/visitor
  // names kept as stable keys; all displayed copy uses *En fields / STR).
  const lines = html.split("\n");
  let inBlock = false;
  const offenders = [];
  lines.forEach((line, i) => {
    let out = "", j = 0;
    while (j < line.length) {
      if (inBlock) {
        const k = line.indexOf("*/", j);
        if (k < 0) j = line.length; else { inBlock = false; j = k + 2; }
      } else if (line.startsWith("/*", j)) { inBlock = true; j += 2; }
      else { out += line[j]; j++; }
    }
    if (!/[\u4e00-\u9fff]/.test(out)) return;
    const internal =
      /^\s*(name|hint|pauseLine):/.test(out) ||          // first 3 levels, internal
      /^\s*\["/.test(out) ||                              // EXTRA_LEVELS rows
      /kind: \d+, name:/.test(out) ||                     // FIRST_VISITORS
      /replace\(\//.test(out) ||                          // visitorName() key logic
      /^\s*"[\u4e00-\u9fff]+": "/.test(out); // VISITOR_QUIPS internal keys
    if (!internal) offenders.push((i + 1) + ": " + out.trim().slice(0, 120));
  });
  check("no Chinese in interface strings", offenders.length === 0, offenders.join(" | "));
}

// ---------- browser ----------
const chromeBin = findChromium();
if (!chromeBin) {
  console.log("No cached Chromium found; browser checks skipped.");
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), "booth-smoke-"));
const chrome = spawn(chromeBin, [
  "--headless=new", "--disable-gpu", "--no-sandbox",
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--window-size=420,740", "about:blank",
], { stdio: "ignore" });

async function waitJson(path, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}${path}`);
      if (r.ok) return await r.json();
    } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error("Chromium CDP did not come up");
}

let ws, msgId = 0;
const pending = new Map();
const jsErrors = [];
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expr) {
  const r = await cdp("Runtime.evaluate", {
    expression: expr, returnByValue: true, awaitPromise: true,
  });
  if (r.exceptionDetails) {
    throw new Error("evaluate failed: " + JSON.stringify(r.exceptionDetails).slice(0, 400));
  }
  return r.result.value;
}
const snap = () => evaluate("window.__game.snapshot()");
async function click(x, y) {
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(120);
}
async function navigate(url) {
  await cdp("Page.navigate", { url });
  await sleep(900);
}
async function shot(name) {
  try {
    const r = await cdp("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(tmpdir(), "booth-" + name + ".png"), Buffer.from(r.data, "base64"));
  } catch { /* screenshot is diagnostic only */ }
}

try {
  const targets = await waitJson("/json/list");
  const page = targets.find((t) => t.type === "page");
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
    } else if (m.method === "Runtime.exceptionThrown") {
      jsErrors.push(m.params.exceptionDetails?.exception?.description || "exception");
    } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
      // Headless-only intervention notice, not a page error.
      if (!m.params.entry.text.includes("navigator.vibrate"))
        jsErrors.push(m.params.entry.text);
    }
  };
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Log.enable");
  await cdp("Emulation.setDeviceMetricsOverride",
    { width: 420, height: 740, deviceScaleFactor: 1, mobile: true });
  // Capture every canvas-drawn string for the English scan.
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.__drawnTexts = [];
    const _ft = CanvasRenderingContext2D.prototype.fillText;
    const _st = CanvasRenderingContext2D.prototype.strokeText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...a) {
      window.__drawnTexts.push(String(t)); return _ft.call(this, t, ...a); };
    CanvasRenderingContext2D.prototype.strokeText = function (t, ...a) {
      window.__drawnTexts.push(String(t)); return _st.call(this, t, ...a); };
  `});

  console.log("[booth] ?booth=1 attract + tap to start");
  await navigate(pageUrl + "?booth=1");
  let s = await snap();
  check("boots into attract", s.attract === true && s.state === "menu", JSON.stringify(s));
  check("booth arena armed", s.boothMode === true);
  await shot("attract");
  await click(210, 370);
  s = await snap();
  check("attract tap starts booth run", s.state === "playing" && s.boothMode, JSON.stringify(s));
  await shot("booth-hud");
  check("timer at ~90", s.timeLeft > 88 && s.timeLeft <= 90, "timeLeft=" + s.timeLeft);

  console.log("[booth] game 1: all perfect, visitor collect, time-up, rating, board");
  await evaluate("window.__boothTest.startBooth()");
  s = await evaluate(`(() => {
    const T = window.__boothTest;
    for (let i = 0; i < 30; i++) {
      let s = T.dropAt(0);
      let guard = 0;
      while (s.easterPhase && guard++ < 40) s = T.step(0.25);
      if (s.state !== "playing") break;
    }
    return T.snapshot();
  })()`);
  check("30 perfect layers", s.layers === 30 && s.perfects === 30, JSON.stringify(s));
  check("base score 30x50", s.baseTotal === 1500, "base=" + s.baseTotal);
  check("visitor collect bonus paid", s.collectTotal >= 150, "collect=" + s.collectTotal);
  check("score uncapped past level cap 1250", s.score > 1250, "score=" + s.score);
  s = await evaluate("window.__boothTest.step(95)");
  check("time-up settles", s.state === "over" && s.overTitle === "TIME UP!", JSON.stringify(s));
  check("rating S for perfect run", s.rating === "S", "rating=" + s.rating);
  s = await evaluate("window.__boothTest.forceOverShown()");
  check("leaderboard overlay opens", s.boardOpen === true);
  check("qualifies for board", s.entryPending === true);
  const panelFit = await evaluate(`(() => {
    const p = document.querySelector("#booth-board .panel");
    const c = document.getElementById("booth-close");
    const cr = c.getBoundingClientRect(), pr = p.getBoundingClientRect();
    return { scrollH: p.scrollHeight, clientH: p.clientHeight,
             closeVisible: cr.width > 0 && cr.top >= pr.top && cr.bottom <= pr.bottom,
             panelBottom: pr.bottom };
  })()`);
  check("board panel fits without scrolling (entry open)",
    panelFit.scrollH <= panelFit.clientH + 1, JSON.stringify(panelFit));
  check("CLOSE visible outside entry row", panelFit.closeVisible === true,
    JSON.stringify(panelFit));
  check("board panel ends above canvas button grid", panelFit.panelBottom <= 622,
    "panelBottom=" + panelFit.panelBottom);
  await shot("over");
  let r = await evaluate('window.__boothTest.submitInitials("FUK")');
  check("profane initials rejected", r.ok === false);
  r = await evaluate('window.__boothTest.submitInitials("ace!")');
  check("initials sanitized + saved", r.ok === true && r.snapshot.boardRank === 0,
    JSON.stringify(r.snapshot));
  const closeAfterSave = await evaluate(`(() => {
    const c = document.getElementById("booth-close");
    const r = c.getBoundingClientRect();
    return r.width > 0 && getComputedStyle(c).display !== "none";
  })()`);
  check("CLOSE still visible after SAVE (entry row hidden)", closeAfterSave === true);
  let board = await evaluate("window.__boothTest.getBoard()");
  check("board entry shape", board.length === 1 && board[0].name === "ACE" &&
    board[0].rating === "S" && typeof board[0].date === "string" && board[0].date.length === 10,
    JSON.stringify(board));

  console.log("[booth] game 2: mixed drops, early miss still enters board");
  s = await evaluate(`(() => {
    const T = window.__boothTest;
    T.startBooth();
    [0, 18, -26, 0, 34, -12, 0, 22].forEach((o) => {
      let s = T.dropAt(o);
      let guard = 0;
      while (s.easterPhase && guard++ < 40) s = T.step(0.25);
    });
    return T.dropAt(600);
  })()`);
  check("early miss settles", s.state === "over" && s.layers === 8, JSON.stringify(s));
  check("mixed run scored", s.score > 0, "score=" + s.score);
  await evaluate("window.__boothTest.forceOverShown()");
  r = await evaluate('window.__boothTest.submitInitials("BOB")');
  board = await evaluate("window.__boothTest.getBoard()");
  check("second entry ranked below first", r.ok && board.length === 2 && board[1].name === "BOB",
    JSON.stringify(board));

  console.log("[booth] game 3: instant miss, no board entry");
  s = await evaluate("window.__boothTest.startBooth(), window.__boothTest.dropAt(600)");
  check("instant miss settles at 0", s.state === "over" && s.score === 0 && s.layers === 0,
    JSON.stringify(s));
  check("zero score does not qualify", s.entryPending === false);

  console.log("[booth] pause does not burn time; falling at expiry settles after landing");
  s = await evaluate("window.__boothTest.startBooth(), window.__boothTest.step(2)");
  const before = s.timeLeft;
  await evaluate("window.__boothTest.pause()");
  await sleep(400);
  s = await snap();
  check("paused clock frozen", Math.abs(s.timeLeft - before) < 0.2,
    before + " -> " + s.timeLeft);
  const layersBefore = s.layers;
  // Atomic: resume, run clock to 89.85s, drop - expiry hits mid-fall.
  s = await evaluate(
    "window.__boothTest.resume(), window.__boothTest.step(87.85), window.__boothTest.dropAt(0)");
  check("falling at expiry lands then TIME UP",
    s.state === "over" && s.overTitle === "TIME UP!" && s.layers === layersBefore + 1,
    JSON.stringify(s));

  console.log("[booth] three resets are identical");
  const resets = [];
  for (let i = 0; i < 3; i++) {
    await evaluate("window.__boothTest.startBooth()");
    await evaluate("window.__boothTest.dropAt(0), window.__boothTest.dropAt(30)");
    resets.push(await evaluate("window.__boothTest.boothReset()"));
  }
  const key = (x) => [x.state, x.attract, x.score, x.layers, x.perfects,
    x.samples, x.timeLeft, x.boardOpen, x.overTitle].join("|");
  check("reset state consistent x3",
    key(resets[0]) === key(resets[1]) && key(resets[1]) === key(resets[2]),
    resets.map(key).join(" vs "));
  check("reset returns to attract", resets[0].attract === true && resets[0].state === "menu");

  console.log("[booth] rhythm bonus, B/R keys, 12s settlement recycle");
  await evaluate("window.__boothTest.startBooth(), window.__boothTest.dropAt(0)");
  await sleep(950);
  s = await evaluate("window.__boothTest.dropAt(0)");
  check("rhythm bonus paid (pendingSpeed)", s.rhythmTotal > 0, "rhythm=" + s.rhythmTotal);
  await evaluate("window.__boothTest.backToMenu()");
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyB", key: "b", windowsVirtualKeyCode: 66 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyB", key: "b", windowsVirtualKeyCode: 66 });
  await sleep(150);
  s = await snap();
  check("B key starts booth", s.state === "playing" && s.boothMode, JSON.stringify(s));
  await evaluate("window.__boothTest.dropAt(600), window.__boothTest.forceOverShown()");
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyR", key: "r", windowsVirtualKeyCode: 82 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyR", key: "r", windowsVirtualKeyCode: 82 });
  await sleep(150);
  s = await snap();
  check("R key resets to attract", s.state === "menu" && s.attract === true, JSON.stringify(s));
  await evaluate("window.__boothTest.startBooth(), window.__boothTest.dropAt(600), window.__boothTest.forceOverShown()");
  await sleep(13000);
  s = await snap();
  check("settlement auto-recycles after 12s", s.state === "menu" && s.attract === true,
    JSON.stringify(s));

  console.log("[board] persistence, corruption fallback, clearboard isolation");
  await navigate(pageUrl + "?booth=1");
  board = await evaluate("window.__boothTest.getBoard()");
  check("board persists across reload", board.length === 2 && board[0].name === "ACE",
    JSON.stringify(board));
  await evaluate(`localStorage.setItem("cloud9-booth-leaderboard-v1", "{not json")`);
  await navigate(pageUrl + "?booth=1");
  board = await evaluate("window.__boothTest.getBoard()");
  check("corrupt board falls back to empty", Array.isArray(board) && board.length === 0);
  await evaluate(`localStorage.setItem("cloud9-booth-leaderboard-v1", JSON.stringify([
    {name:"ZZZ",score:99999999,layers:-5,perfects:"x",maxCombo:3,rating:"Q",date:"2026-12-29"},
    {name:"FUK",score:10}, null, 42]))`);
  await navigate(pageUrl + "?booth=1");
  board = await evaluate("window.__boothTest.getBoard()");
  check("board entries clamped/filtered",
    board.length === 1 && board[0].score === 999999 && board[0].layers === 0 &&
    board[0].rating === "D", JSON.stringify(board));
  await evaluate(`localStorage.setItem("ddt-unlocked", "5")`);
  await navigate(pageUrl + "?clearboard=1");
  s = await snap();
  board = await evaluate("window.__boothTest.getBoard()");
  check("clearboard clears board only", board.length === 0 && s.unlocked === 5,
    "unlocked=" + s.unlocked);

  console.log("[normal] 20-level mode regression");
  await navigate(pageUrl);
  s = await snap();
  check("plain load is menu, not attract", s.state === "menu" && s.attract === false);
  await shot("menu");
  await click(73, 705); // HOW TO PLAY
  await sleep(300);
  await shot("help");
  await click(73, 705); // close
  await click(73, 655); // VISITORS atlas
  await sleep(300);
  await shot("atlas");
  await click(73, 655);
  const attemptsBefore = (await snap()).attempts0;
  s = await evaluate(`(() => {
    const T = window.__boothTest;
    T.startGame();
    for (let i = 0; i < 10; i++) T.dropAt(0);
    return T.snapshot();
  })()`);
  check("normal perfect scoring unchanged (10x50)", s.score === 500, "score=" + s.score);
  check("normal attempts written", s.attempts0 === attemptsBefore + 1);
  check("level 2 unlocked at 10 layers", s.unlocked >= 2, "unlocked=" + s.unlocked);
  check("booth runs never wrote normal best", s.best0 <= 500, "best0=" + s.best0);
  s = await evaluate("window.__boothTest.setIdle(20)");
  check("menu idle 18s+ enters attract (after returning to menu)",
    s.state !== "menu" || s.attract === true, JSON.stringify(s));
  await evaluate("window.__boothTest.backToMenu()");
  s = await evaluate("window.__boothTest.setIdle(20)");
  check("idle menu -> attract", s.attract === true, JSON.stringify(s));

  console.log("[normal] level 20 entry + poster render");
  await evaluate(`localStorage.setItem("ddt-unlocked","20");
                  localStorage.setItem("ddt-level","19")`);
  await navigate(pageUrl);
  s = await snap();
  check("level 20 selected from save", s.levelIdx === 19, "levelIdx=" + s.levelIdx);
  s = await evaluate("window.__boothTest.startGame(), window.__boothTest.dropAt(0)");
  check("level 20 playable, perfect pays", s.state === "playing" && s.score > 0,
    JSON.stringify(s));
  await evaluate("window.__boothTest.dropAt(900)");
  await sleep(1000);
  await click(210, 577); // SAVE POSTER
  await sleep(400);
  const posterTexts = await evaluate(
    "window.__drawnTexts.filter((t) => t.includes('Stack the Lighthouse') || t.includes('Poster downloaded'))");
  check("poster renders English footer",
    posterTexts.some((t) => t.includes("Stack the Lighthouse")) &&
    posterTexts.some((t) => t.includes("Poster downloaded")), posterTexts.join(" | "));

  console.log("[board] menu TOP 10 close + locked banner wrap");
  await evaluate(`localStorage.setItem("ddt-unlocked", "1");
                  localStorage.setItem("ddt-level", "0")`);
  await navigate(pageUrl);
  await click(347, 705); // TOP 10
  const menuBoard = await evaluate(`(() => {
    const c = document.getElementById("booth-close");
    const r = c.getBoundingClientRect();
    return { open: window.__game.snapshot().boardOpen, closeW: r.width };
  })()`);
  check("menu TOP 10 opens with visible CLOSE",
    menuBoard.open === true && menuBoard.closeW > 0, JSON.stringify(menuBoard));
  await evaluate(`document.getElementById("booth-close").click()`);
  s = await snap();
  check("menu TOP 10 CLOSE dismisses panel", s.boardOpen === false);
  await click(377, 246); // next arrow -> locked Lv2 banner
  await sleep(250);
  const bannerLines = await evaluate("window.__drawnTexts.slice(-30)");
  check("locked banner wraps instead of overflowing",
    bannerLines.some((t) => t.includes("unlock")) &&
    !bannerLines.some((t) => t.includes("Stack 10 layers on Seaside Lighthouse to unlock")),
    bannerLines.join(" | "));

  console.log("[english] drawn canvas text scan");
  const drawn = await evaluate("window.__drawnTexts");
  const cjk = [...new Set(drawn.filter((t) => /[\u4e00-\u9fff]/.test(t)))];
  check("no Chinese drawn on canvas (" + drawn.length + " strings)", cjk.length === 0,
    cjk.join(" | "));

  check("no JS errors during whole run", jsErrors.length === 0, jsErrors.join(" | "));
} finally {
  try { ws && ws.close(); } catch { /* ignore */ }
  chrome.kill("SIGKILL");
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
