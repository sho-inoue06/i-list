// F-45: 単体HTMLの帳票・手入力・保存をダミーだけで検証する。
// F45_BASELINE_HTML を指定すると、同じダミーを変更前の単体HTMLでも開いて比較する。
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { CHROME_PATH } from "../scripts/chrome-path.mjs";

const evidence = resolve(process.argv[2]);
const profile = mkdtempSync(join(evidence, "chrome-"));
const page = new URL("../dist-standalone/ilist-standalone.html", import.meta.url).href;
const chrome = spawn(CHROME_PATH, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--host-resolver-rules=MAP * ~NOTFOUND", "--remote-debugging-address=127.0.0.1",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });
let socket;
process.on("exit", () => {
  socket?.close();
  chrome.kill();
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

async function waitFor(read) {
  for (let i = 0; i < 100; i++) {
    const result = await read();
    if (result) return result;
    await delay(50);
  }
  throw new Error("待機時間内に画面またはファイルを確認できませんでした");
}

const port = await waitFor(() => {
  try { return readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; }
  catch (error) { if (error.code !== "ENOENT") throw error; }
});
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
socket = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});

let requestId = 0;
const pending = new Map();
const browserErrors = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === "Runtime.exceptionThrown") browserErrors.push(message.params.exceptionDetails);
  if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") browserErrors.push(message.params.args);
  pending.get(message.id)?.(message);
  pending.delete(message.id);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++requestId;
    pending.set(id, message => message.error ? reject(new Error(message.error.message)) : resolve(message.result));
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true });
  if (exceptionDetails) throw new Error(JSON.stringify(exceptionDetails));
  return result.value;
}

const base = JSON.parse(readFileSync(new URL("./fixtures/f31/dummy-data.json", import.meta.url)));
const number = (series, regulation = "156") => `E4*${regulation}R${series}/00*1234*00`;
const newer = "01で取得";
const warning = "⚠️認可番号を確認してください(旧シリーズが入っています)";
const status = /\d{2}で取得|⚠️認可番号を確認してください/g;
const buildRun = (key, lo, typeId = key) => ({ key, gen: "DUMMY-F45", typeId, sk: "新", lo, drop: "2030-01-01" });
const ids = ["R156-00", "R156-01", "R156-02", "R13H-00", "DEMO-REG-A", "R156-00", "R156-01", "Ｒ１５６－００", "R156-01 "];
const runs = [
  buildRun("r401", "2025-01-01", "DUMMY-SAME"),
  buildRun("r402", "2025-01-01"),
  buildRun("r403", "2025-01-01"),
  buildRun("r404", "2026-01-01", "DUMMY-SAME"),
  buildRun("r405", ""),
];
const regs = ids.map((id, index) => ({
  rid: `g${401 + index}`, id, label: `ダミー ${index}`, parent: "",
  shin: index === 5 || index === 6 ? "2035-01-01" : "2020-01-01",
  kei: index === 5 || index === 6 ? "2035-01-01" : "2020-01-01",
}));
const cert = [
  [0, 0, number("01")], [0, 1, number("02")], [3, 0, number("01", "13H")],
  [1, 1, number("01")], [1, 0, number("00")], [2, 0, number("01")],
  [0, 2, "　Ｅ４＊１５６Ｒ０１／００＊１２３４＊００　"],
  [2, 1, "ABC-123"], [2, 2, "   "], [4, 0, number("01")], [1, 2, number("01", "157")],
  [5, 0, number("01")], [6, 0, number("00")],
  [0, 4, number("01")], [1, 4, number("00")],
  [7, 0, number("01")], [8, 0, number("00")],
].map(([row, column, ck]) => ({ rid: regs[row].rid, runKey: runs[column].key, ck, planned: false }));
const fixture = join(evidence, "dummy-f45.json");
writeFileSync(fixture, JSON.stringify({ ...base, runs, regs, cert }));

const matrix = `[...document.querySelectorAll('table')].find(table =>
  table.tHead?.rows[0].cells[0].textContent.startsWith('法規') &&
  table.tHead.rows[0].cells[1]?.textContent.includes('DUMMY-SAME'))`;
const cell = (row, column) => evaluate(`(${matrix}).tBodies[0].rows[${row}].cells[${column + 1}].textContent`);
const button = text => `[...document.querySelectorAll('button')].find(button => button.textContent.trim() === ${JSON.stringify(text)})`;
async function click(text) {
  await evaluate(`${button(text)}.click()`);
  await delay(50);
}
async function open(url, json) {
  await send("Page.navigate", { url });
  await waitFor(() => evaluate(`location.href === ${JSON.stringify(url)} && !!${button("JSONに書き出し")}`));
  await evaluate("window.confirm = () => true");
  if (json) {
    const { root } = await send("DOM.getDocument");
    const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: 'input[type="file"]' });
    await send("DOM.setFileInputFiles", { nodeId, files: [json] });
  }
  await waitFor(() => evaluate(`!!(${matrix})`));
}
async function download(text, ext) {
  const dir = mkdtempSync(join(evidence, "export-"));
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dir });
  await click(text);
  const name = await waitFor(() => readdirSync(dir).find(name => name.endsWith(ext)));
  return join(dir, name);
}
async function edit(row, value) {
  const label = `認可書番号 ${runs[0].key} ${regs[row].rid}`;
  await click("認可書実績");
  await evaluate(`(() => {
    const input = [...document.querySelectorAll('input')].find(input => input.ariaLabel === ${JSON.stringify(label)});
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await click("帳票");
}
async function snapshot() {
  const risk = `[...document.querySelectorAll('button')].find(button => button.textContent.includes('危険な型式ラン'))`;
  if (await evaluate(`${risk}.textContent.startsWith('▶')`)) {
    await evaluate(`${risk}.click()`);
    await delay(50);
  }
  if (await evaluate(`!!${button("すべて展開")}`)) await click("すべて展開");
  return evaluate(`(() => {
    const table = (${matrix}).cloneNode(true);
    table.querySelectorAll('td span').forEach(span => {
      if (/^\\d{2}で取得$/.test(span.textContent) || span.textContent === ${JSON.stringify(warning)}) span.remove();
    });
    const counts = [...document.querySelectorAll('button, span')].map(node => node.textContent.trim())
      .filter(text => /^(?:型式ラン|法規DB) \\(\\d+\\)$|^全 \\d+ 列を表示中$/.test(text));
    return { matrix: table.outerHTML, risk: ${risk}.parentElement.parentElement.outerHTML, counts };
  })()`);
}

let pass = 0, fail = 0;
async function check(label, run) {
  try {
    await run();
    pass++;
    console.log(`OK ${label}`);
  } catch (error) {
    fail++;
    console.error(`NG ${label} ${error.message}`);
  }
}
await send("Page.enable");
await send("Runtime.enable");
await open(page, fixture);
const cases = [
  [1, 0, 0, number("01"), newer], [2, 0, 1, number("02"), "02で取得"],
  [3, 3, 0, number("01", "13H"), newer], [4, 1, 1, number("01"), ""],
  [5, 1, 0, number("00"), warning], [6, 2, 0, number("01"), warning],
  [7, 0, 0, number("01"), newer], [8, 0, 2, "Ｅ４＊１５６Ｒ０１", newer],
  [9, 2, 1, "ABC-123", ""], [10, 2, 2, "申請発生", ""],
  [11, 4, 0, number("01"), ""], [12, 1, 2, number("01", "157"), ""],
  [13, 5, 0, "否", ""], [14, 6, 0, "否", ""],
  [15, 0, 3, "実績あり（認可番号待ち）", ""],
];
function verifyText(text, present, label) {
  assert.ok(text.includes(present), text);
  assert.deepEqual(text.match(status) ?? [], label === warning ? [warning.match(status)[0]] : label ? [label] : []);
  if (label) assert.ok(text.includes(label) && !text.includes("○"), text);
}
for (const [index, row, column, present, label] of cases) {
  await check(`必須検証 ${index}`, async () => {
    verifyText(await cell(row, column), present, label);
    if (index === 9) {
      assert.equal(await evaluate("document.querySelectorAll('[role=alert]').length"), 0);
      assert.deepEqual(browserErrors, []);
    }
  });
}
await check("A2 F-31と同様に全角・空白付きの法規行IDは対象外", async () => {
  verifyText(await cell(7, 0), number("01"), "");
  verifyText(await cell(8, 0), number("00"), "");
});
await check("必須検証 19", async () => {
  for (const row of [0, 1]) {
    const text = await cell(row, 4);
    verifyText(text, "判定不能", "");
    assert.ok(!text.includes("E4*"), text);
  }
});

const cellRoundtrip = () => Promise.all([cell(0, 0), cell(0, 1), cell(1, 0)]);
const beforeSave = await cellRoundtrip();
const savedJSON = await download("JSONに書き出し", ".json");
const savedHTML = await download("データ入りHTMLを保存", ".html");
const readJSON = path => JSON.parse(readFileSync(path, "utf8"));
await check("必須検証 17", async () => {
  assert.deepEqual(readJSON(savedJSON), readJSON(fixture));
  await open(pathToFileURL(savedHTML).href);
  assert.deepEqual(await cellRoundtrip(), beforeSave);
  await open(page, savedJSON);
  assert.deepEqual(await cellRoundtrip(), beforeSave);
});

if (process.env.F45_BASELINE_HTML) {
  await check("必須検証 18 と 17 の変更前との比較", async () => {
    const after = await snapshot();
    assert.deepEqual(after.counts, [`型式ラン (${runs.length})`, `法規DB (${regs.length})`, `全 ${runs.length} 列を表示中`]);
    await open(pathToFileURL(resolve(process.env.F45_BASELINE_HTML)).href, fixture);
    assert.deepEqual(await snapshot(), after);
    assert.deepEqual(readJSON(await download("JSONに書き出し", ".json")), readJSON(savedJSON));
    await open(page, savedJSON);
  });
} else {
  console.log("必須検証 18 未実行（変更前の単体HTMLを F45_BASELINE_HTML に指定してください）");
}

await check("必須検証 16", async () => {
  for (const [row, same, original, label] of [[0, "00", "01", newer], [1, "01", "00", warning]]) {
    await edit(row, number(same));
    verifyText(await cell(row, 0), number(same), "");
    await edit(row, number(original));
    verifyText(await cell(row, 0), number(original), label);
    await edit(row, "");
    verifyText(await cell(row, 0), "申請発生", "");
  }
});
console.log(`PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
