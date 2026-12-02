// 彩带贴边重裁任务的 vitest 入口（与 ribbon-box/ribbon.test.mjs 同一套不变量）。
// 几何与渲染的单一事实来源在 ../../ribbon-box/ribbon.geom.mjs，零依赖（类型见 ribbon.geom.d.mts）。
import { describe, it, expect } from "vitest";
import {
  POINTS,
  SPEC,
  bezier,
  solveRibbon,
  buildManifest,
  renderSvg,
  type Point,
} from "../../ribbon-box/ribbon.geom.mjs";

const EPS = 1e-3;

describe("ribbon-box：四个拉点定义的三次贝塞尔彩带", () => {
  it("四个点坐标不换，端点落在带子上", () => {
    expect(POINTS.start).toEqual([0, 0]);
    expect(POINTS.pullLeft).toEqual([-2, 4]);
    expect(POINTS.pullRight).toEqual([6, 5]);
    expect(POINTS.end).toEqual([4, 1]);
    expect(bezier(0)).toEqual([0, 0]);
    expect(bezier(1)).toEqual([4, 1]);
  });

  it("小框四边 / 宽高 / 面积与题面四位小数误差小于千分之一", () => {
    const { box, rounded } = solveRibbon();
    expect(Math.abs(box.left - SPEC.left)).toBeLessThan(EPS);
    expect(Math.abs(box.right - SPEC.right)).toBeLessThan(EPS);
    expect(Math.abs(box.bottom - SPEC.bottom)).toBeLessThan(EPS);
    expect(Math.abs(box.top - SPEC.top)).toBeLessThan(EPS);
    expect(Math.abs(box.width - SPEC.width)).toBeLessThan(EPS);
    expect(Math.abs(box.height - SPEC.height)).toBeLessThan(EPS);
    expect(Math.abs(box.area - SPEC.area)).toBeLessThan(EPS);
    expect(rounded.left).toBe("-0.3238");
    expect(rounded.right).toBe("4.3238");
    expect(rounded.top).toBe("3.5464");
    expect(rounded.width).toBe("4.6476");
    expect(rounded.area).toBe("16.4822");
  });

  it("三个擦点与题面坐标一致，且在框边上、在带子上", () => {
    const sol = solveRibbon();
    const { left, right, top } = sol.touches;
    expect(left.point[0]).toBeCloseTo(SPEC.touchLeft[0], 3);
    expect(left.point[1]).toBeCloseTo(SPEC.touchLeft[1], 3);
    expect(right.point[0]).toBeCloseTo(SPEC.touchRight[0], 3);
    expect(right.point[1]).toBeCloseTo(SPEC.touchRight[1], 3);
    expect(top.point[0]).toBeCloseTo(SPEC.touchTop[0], 3);
    expect(top.point[1]).toBeCloseTo(SPEC.touchTop[1], 3);
    expect(Math.abs(left.point[0] - sol.box.left)).toBeLessThan(1e-9);
    expect(Math.abs(right.point[0] - sol.box.right)).toBeLessThan(1e-9);
    expect(Math.abs(top.point[1] - sol.box.top)).toBeLessThan(1e-9);
    for (const tc of [left, right, top]) {
      const again = bezier(tc.t);
      expect(
        Math.hypot(again[0] - tc.point[0], again[1] - tc.point[1]),
      ).toBeLessThan(1e-12);
    }
  });

  it("两个拉点在实线小框外、虚线大框内；终点在小框内；起点压下边", () => {
    const { box } = solveRibbon();
    const big = SPEC.big;
    const inBig = ([x, y]: Point) =>
      x >= big.left - 1e-12 &&
      x <= big.right + 1e-12 &&
      y >= big.bottom - 1e-12 &&
      y <= big.top + 1e-12;
    const outSmall = ([x, y]: Point) =>
      x < box.left - 1e-9 ||
      x > box.right + 1e-9 ||
      y > box.top + 1e-9 ||
      y < box.bottom - 1e-9;
    const inSmall = ([x, y]: Point) =>
      x >= box.left - 1e-9 &&
      x <= box.right + 1e-9 &&
      y >= box.bottom - 1e-9 &&
      y <= box.top + 1e-9;
    expect(outSmall(POINTS.pullLeft)).toBe(true);
    expect(outSmall(POINTS.pullRight)).toBe(true);
    expect(inBig(POINTS.pullLeft)).toBe(true);
    expect(inBig(POINTS.pullRight)).toBe(true);
    expect(inSmall(POINTS.end)).toBe(true);
    expect(Math.abs(POINTS.start[1] - box.bottom)).toBeLessThan(1e-12);
  });

  it("大框面积 40 仅作对照，退回面积 23.5178", () => {
    expect(SPEC.big.width * SPEC.big.height).toBe(40);
    const { box } = solveRibbon();
    expect(Math.abs(40 - box.area - SPEC.returned)).toBeLessThan(EPS);
  });

  it("manifest 十项核对全部通过", () => {
    const m = buildManifest();
    expect(m.checks.every((c) => c.ok)).toBe(true);
  });

  it("SVG 包含实线小框、虚线大框、四个空心圈、三个实心点与全部关键坐标", () => {
    const svg = renderSvg();
    expect(svg).toContain("面积 16.4822");
    expect(svg).toContain("面积 40");
    expect(svg).toContain('stroke-dasharray="11 7"');
    expect(
      svg.match(/fill="#ffffff" stroke="#111827" stroke-width="2\.8"/g),
    ).toHaveLength(4);
    expect(
      svg.match(/fill="#111827" stroke="#ffffff" stroke-width="2\.2"/g),
    ).toHaveLength(3);
    expect(svg).toContain('<path d="M 310 610 C 134 258 838 170 662 522"');
    for (const s of [
      "-0.3238",
      "4.3238",
      "3.5464",
      "1.2352",
      "2.1648",
      "2.5493",
      "23.5178",
    ]) {
      expect(svg).toContain(s);
    }
  });
});
