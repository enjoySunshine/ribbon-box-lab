// ribbon.test.mjs —— 彩带贴边重裁的数值与图面不变量测试。
// 运行：node --test ribbon-box/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  POINTS,
  SPEC,
  bezier,
  solveRibbon,
  buildManifest,
  renderSvg,
  stepPoints,
} from "./ribbon.geom.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const sol = solveRibbon();
const eps = 1e-3; // 题面要求：与四位小数常数误差小于千分之一

test("曲线模型就是四个点定义的三次贝塞尔，端点落在带子上", () => {
  assert.deepEqual(bezier(0), POINTS.start);
  assert.deepEqual(bezier(1), POINTS.end);
  // 四个点的叙述顺序即 P0..P3
  assert.deepEqual(POINTS.start, [0, 0]);
  assert.deepEqual(POINTS.pullLeft, [-2, 4]);
  assert.deepEqual(POINTS.pullRight, [6, 5]);
  assert.deepEqual(POINTS.end, [4, 1]);
});

test("小框四边 / 宽高 / 面积与题面四位小数对得上（误差 < 0.001）", () => {
  const b = sol.box;
  assert.ok(Math.abs(b.left - SPEC.left) < eps, `left ${b.left}`);
  assert.ok(Math.abs(b.right - SPEC.right) < eps, `right ${b.right}`);
  assert.ok(Math.abs(b.bottom - SPEC.bottom) < eps, `bottom ${b.bottom}`);
  assert.ok(Math.abs(b.top - SPEC.top) < eps, `top ${b.top}`);
  assert.ok(Math.abs(b.width - SPEC.width) < eps, `width ${b.width}`);
  assert.ok(Math.abs(b.height - SPEC.height) < eps, `height ${b.height}`);
  assert.ok(Math.abs(b.area - SPEC.area) < eps, `area ${b.area}`);
  // 四位小数字符串完全一致
  assert.equal(sol.rounded.left, "-0.3238");
  assert.equal(sol.rounded.right, "4.3238");
  assert.equal(sol.rounded.top, "3.5464");
  assert.equal(sol.rounded.width, "4.6476");
  assert.equal(sol.rounded.area, "16.4822");
});

test("三个擦点坐标与题面一致，且既在框边上又在带子上", () => {
  const { left, right, top } = sol.touches;
  assert.ok(Math.abs(left.point[0] - SPEC.touchLeft[0]) < eps);
  assert.ok(Math.abs(left.point[1] - SPEC.touchLeft[1]) < eps);
  assert.ok(Math.abs(right.point[0] - SPEC.touchRight[0]) < eps);
  assert.ok(Math.abs(right.point[1] - SPEC.touchRight[1]) < eps);
  assert.ok(Math.abs(top.point[0] - SPEC.touchTop[0]) < eps);
  assert.ok(Math.abs(top.point[1] - SPEC.touchTop[1]) < eps);

  // 在框边上
  assert.ok(Math.abs(left.point[0] - sol.box.left) < 1e-9);
  assert.ok(Math.abs(right.point[0] - sol.box.right) < 1e-9);
  assert.ok(Math.abs(top.point[1] - sol.box.top) < 1e-9);
  assert.equal(sol.touches.start.point[1], sol.box.bottom);

  // 在带子上：用对应 t 重新求值应重合
  for (const tc of [left, right, top]) {
    const again = bezier(tc.t);
    assert.ok(
      Math.hypot(again[0] - tc.point[0], again[1] - tc.point[1]) < 1e-12,
    );
  }
});

test("下边最小值就是起点 (0,0)，整条带子 y >= 0", () => {
  for (let i = 0; i <= 2000; i++) {
    const [, y] = bezier(i / 2000);
    assert.ok(y >= -1e-12, `y=${y} at t=${i / 2000}`);
  }
  assert.equal(sol.box.bottom, 0);
  assert.deepEqual(sol.touches.start.point, [0, 0]);
});

test("两个拉点在小框外、在大框（含边）内；终点在小框内；起点压下边", () => {
  const sm = sol.box;
  const bg = SPEC.big;
  const insideBig = ([x, y]) =>
    x >= bg.left - 1e-12 &&
    x <= bg.right + 1e-12 &&
    y >= bg.bottom - 1e-12 &&
    y <= bg.top + 1e-12;
  const outsideSmall = ([x, y]) =>
    x < sm.left - 1e-9 ||
    x > sm.right + 1e-9 ||
    y > sm.top + 1e-9 ||
    y < sm.bottom - 1e-9;
  const insideSmall = ([x, y]) =>
    x >= sm.left - 1e-9 &&
    x <= sm.right + 1e-9 &&
    y >= sm.bottom - 1e-9 &&
    y <= sm.top + 1e-9;

  assert.ok(outsideSmall(POINTS.pullLeft)); // (-2,4) 左于 -0.3238 且高于 3.5464
  assert.ok(outsideSmall(POINTS.pullRight)); // (6,5) 右于 4.3238 且高于 3.5464
  assert.ok(insideBig(POINTS.pullLeft));
  assert.ok(insideBig(POINTS.pullRight));
  assert.ok(insideSmall(POINTS.end)); // (4,1)
  assert.ok(Math.abs(POINTS.start[1] - sm.bottom) < 1e-12); // (0,0) 压下框边
});

test("大框面积 40 作对照，退回面积 23.5178", () => {
  assert.equal(SPEC.big.width * SPEC.big.height, 40);
  assert.ok(Math.abs(40 - sol.box.area - SPEC.returned) < eps);
  assert.ok(Math.abs(SPEC.returned - 23.5178) < eps);
});

test("右侧收回叙事：右擦点之后曲线回到终点，终点 x 比右框边更靠左", () => {
  const tr = sol.touches.right;
  assert.ok(tr.t < 1);
  assert.ok(POINTS.end[0] < sol.box.right);
  // 右极值之后 x 单调下降到终点
  let prev = bezier(tr.t)[0];
  for (let i = 1; i <= 200; i++) {
    const t = tr.t + (1 - tr.t) * (i / 200);
    const x = bezier(t)[0];
    assert.ok(x <= prev + 1e-9);
    prev = x;
  }
});

test("步数点沿带采样且数量固定（旧点不动）", () => {
  const pts = stepPoints(12);
  assert.equal(pts.length, 11);
  for (const sp of pts) {
    const on = bezier(sp.t);
    assert.ok(Math.hypot(on[0] - sp.point[0], on[1] - sp.point[1]) < 1e-12);
  }
});

test("manifest 全部检查通过且可序列化", () => {
  const m = buildManifest();
  assert.ok(
    m.checks.every((c) => c.ok),
    m.checks
      .filter((c) => !c.ok)
      .map((c) => c.name)
      .join(","),
  );
  JSON.stringify(m);
});

test("SVG 图面包含全部规定元素与样式", () => {
  const svg = renderSvg();
  // 两个框：实线小框 + 虚线大框
  assert.match(svg, /面积 16\.4822/);
  assert.match(svg, /面积 40/);
  assert.match(svg, /stroke-dasharray="11 7"/);
  // 四个空心圈（白底）+ 三个实心擦点
  const hollow = (
    svg.match(/fill="#ffffff" stroke="#111827" stroke-width="2\.8"/g) || []
  ).length;
  assert.equal(hollow, 4, "应有四个空心拉点圈");
  const solid = (
    svg.match(/fill="#111827" stroke="#ffffff" stroke-width="2\.2"/g) || []
  ).length;
  assert.equal(solid, 3, "应有三个实心擦点");
  // 贝塞尔弯线（屏幕坐标 C 命令）
  assert.match(svg, /<path d="M 310 610 C 134 258 838 170 662 522"/);
  // 关键坐标标签
  for (const s of [
    "-0.3238",
    "4.3238",
    "3.5464",
    "1.2352",
    "2.1648",
    "2.5493",
    "23.5178",
  ]) {
    assert.ok(svg.includes(s), `SVG 缺少标注 ${s}`);
  }
});

test("已生成的 ribbon.svg / ribbon.html / ribbon.data.json 与当前源一致", () => {
  const svgOnDisk = readFileSync(join(here, "ribbon.svg"), "utf8");
  assert.equal(svgOnDisk, renderSvg());
  const html = readFileSync(join(here, "ribbon.html"), "utf8");
  assert.ok(html.includes(svgOnDisk));
  const data = JSON.parse(readFileSync(join(here, "ribbon.data.json"), "utf8"));
  assert.ok(data.checks.every((c) => c.ok));
});
