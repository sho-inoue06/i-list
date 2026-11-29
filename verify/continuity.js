// ビルド済み単体版をダミーデータで起動し、表示・未保存編集・保存再読込を確認する。
import template from "../dist-standalone/ilist-standalone.html?raw";
import { replaceBootData } from "../src/judge/saved-html.js";
import { condOf } from "../src/judge/decisions.js";
import { TODAY, dateDayNumber } from "../src/judge/dates.js";

const day = offset => new Date((dateDayNumber(TODAY) + offset) * 86400000).toISOString().slice(0, 10);
const runs = [];
function add(typeId, lo, drop) {
  const key = "r" + (runs.length + 1);
  const run = { key, gen: "DUMMY-" + key, typeId, sk: "継", lo, drop };
  runs.push(run);
  return run;
}
const prev = add("基本", day(-30), day(0));
add("基本", day(5), day(20));
for (const [type, drop] of [["連続例", day(4)], ["重複例", day(5)], ["空欄例", ""],
  ["不正例", "2026-02-30"], ["終了例", day(-1)]]) {
  add(type, day(-30), drop);
  add(type, day(5), day(20));
}
add("次も終了", day(-30), day(-15));
add("次も終了", day(-10), day(-1));
add("単独", day(5), "");
add("同日候補", day(-10), day(20));
add("同日候補", day(-10), day(20));
add("同日候補", day(5), day(20));
add("空LO", "", "");
add("空LO", day(5), day(20));
add("不正LO", "2026-02-30", "");
const regs = [0, 1, 4, 5, 2].map((offset, i) => ({
  rid: "g" + (i + 1), id: "REG-" + (i + 1), label: "ダミー法規" + (i + 1),
  shin: day(-100), kei: day(offset), parent: "",
}));
const data = { schemaVersion: 2, runs, regs, cert: [{ runKey: prev.key, rid: "g5", ck: "DUMMY", planned: false }],
  decisions: [{ runKey: prev.key, rid: "g2", state: "対象外", reason: "ダミー", decidedAt: TODAY + " 10:00",
    needsRecheck: false, cond: condOf(prev, regs[1], regs) }], bases: [], sameness: [] };
const frame = document.querySelector("iframe");
const doc = () => frame.contentDocument;
const tick = () => new Promise(resolve => setTimeout(resolve, 25));
async function load(html) {
  const ready = new Promise(resolve => frame.addEventListener("load", resolve, { once: true }));
  frame.srcdoc = html;
  await ready;
  for (let i = 0; i < 100 && !doc().querySelector("button"); i++) await tick();
}
async function click(prefix) {
  const button = Array.from(doc().querySelectorAll("button")).find(b => b.textContent.includes(prefix));
  if (!button) throw Error("ボタンが無い " + prefix);
  button.click();
  await tick();
}
const rows = () => Array.from(doc().querySelectorAll("[data-risk-continuity] > div"));
const row = type => rows().find(r => r.textContent.startsWith(type + " ｜"));
const checks = [];
const check = (name, ok) => checks.push({ name, ok: Boolean(ok) });
async function edit(index, value) {
  await click("型式ラン");
  const field = doc().querySelectorAll('input[type="date"]')[index];
  const win = frame.contentWindow;
  Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value").set.call(field, value);
  field.dispatchEvent(new win.Event("change", { bubbles: true }));
  await tick();
  await click("帳票");
  await click("危険な型式ラン");
}
async function save(prefix) {
  const win = frame.contentWindow;
  let blob;
  const create = win.URL.createObjectURL;
  const activate = win.HTMLAnchorElement.prototype.click;
  try {
    win.URL.createObjectURL = b => { blob = b; return create.call(win.URL, b); };
    win.HTMLAnchorElement.prototype.click = () => {};
    await click(prefix);
    return await blob.text();
  } finally {
    win.URL.createObjectURL = create;
    win.HTMLAnchorElement.prototype.click = activate;
  }
}

try {
  await load(replaceBootData(template, data).html);
  await click("危険な型式ラン");
  const base = row("基本");
  check("A1 空き4日", base.textContent.includes("空き 4日"));
  check("A2/A3/A6/B7 対象外を含む両端だけ。名前・日付も一致",
    base.textContent.includes("跨ぐ規制日 2件") && JSON.stringify([...base.querySelectorAll("li")].map(li => li.textContent))
      === JSON.stringify([1, 2].map(i => regs[i].id + " " + regs[i].label + "（継続車日 " + regs[i].kei + "）")));
  for (const [type, expected] of [["連続例", "連続"], ["重複例", "重なり 1日"], ["空欄例", "drop未定"],
    ["不正例", "dropが読めない"], ["終了例", "空き"]]) {
    check("A1/B2/B4/B5 " + type, row(type)?.textContent.endsWith(expected));
  }
  check("B3 最初のラン", !row("単独") && rows().filter(r => r.textContent.startsWith("基本 ｜")).length === 1);
  check("A5 次ランdrop済み", !row("次も終了"));
  check("A4 同日候補", row("同日候補")?.textContent.includes("前ランを決められない（同じLOの前のランが複数"));
  check("A4 不正LO", row("不正LO")?.textContent.includes("前ランを決められない（この型式ランのLOが読めない"));
  check("B8 空LOを件数だけに含める", doc().querySelector("[data-risk-undecidable]")?.dataset.riskUndecidable === "1"
    && rows().filter(r => r.textContent.startsWith("空LO ｜")).length === 1
    && row("空LO").textContent.includes("前ランを決められない（同じ型式にLOが読めないラン"));
  check("A5 説明", doc().body.textContent.includes("別枠の継続のずれは、前ランがdrop済みでも出します"));
  const expected = JSON.stringify(data);
  check("B1 保存JSON＝入力データ", JSON.stringify(JSON.parse(await save("JSONに書き出し"))) === expected);
  await load(await save("データ入りHTMLを保存"));
  await click("危険な型式ラン");
  check("B1 保存HTML再読込で件数と全項目が一致", row("基本")?.textContent.includes("跨ぐ規制日 2件")
    && JSON.stringify(JSON.parse(await save("JSONに書き出し"))) === expected);
  await edit(2, day(6)); // 2行目のLO
  check("A7 次ランLO編集", row("基本")?.textContent.includes("跨ぐ規制日 3件"));
  await edit(1, day(1)); // 1行目のdrop
  check("A7 前ランdrop編集", row("基本")?.textContent.includes("跨ぐ規制日 2件") && !row("基本").textContent.includes("REG-2"));

  // 前ランの規制日は黄色予告の30日窓の外。次ランには実績があり、3区分はすべて0件。
  const isolated = { ...data, runs: [prev, { ...runs[1], lo: day(60), drop: day(400) }],
    regs: [{ ...regs[0], shin: day(100), kei: day(40) }], decisions: [],
    cert: [{ runKey: runs[1].key, rid: regs[0].rid, ck: "DUMMY", planned: false }] };
  await load(replaceBootData(template, isolated).html);
  check("A5 閉じた見出しで別枠の警告を知らせる", !row("基本")
    && doc().body.textContent.includes("危険一覧3区分は0件・継続のずれに警告あり"));
  await click("危険な型式ラン");
  check("A5 別枠に該当法規1件", row("基本")?.textContent.includes("跨ぐ規制日 1件"));
  isolated.regs[0].kei = day(60);
  await load(replaceBootData(template, isolated).html);
  check("B6 延長しても跨がない場合は従来の見出し", doc().body.textContent.includes("危険な型式ランはありません。"));
} catch (error) {
  check(error.stack || String(error), false);
}
const failed = checks.filter(c => !c.ok);
document.querySelector("#result").textContent = checks.map(c => (c.ok ? "OK " : "NG ") + c.name).join("\n")
  + "\n総合結果: PASS " + (checks.length - failed.length) + " / FAIL " + failed.length;
