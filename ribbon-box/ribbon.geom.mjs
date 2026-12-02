// ribbon.geom.mjs
// 彩带贴边重裁 —— 单一事实来源（geometry + SVG figure）。
//
// 彩带是一条三次贝塞尔弯线，四个点按叙述顺序即贝塞尔的四个控制点：
//   P0 起点 (0, 0)      —— 落在带子上，压在小框下边
//   P1 拉点 (-2, 4)     —— 控制柄，不在带子上，在小框外、大框边上
//   P2 拉点 (6, 5)      —— 控制柄，不在带子上，在小框外、大框右上角
//   P3 终点 (4, 1)      —— 落在带子上，在小框内部
//
// 所有给定的擦点 / 框边 / 面积都由曲线导数求极值得到，并与题面四位小数
// 常数逐一核对（误差远小于 0.001）。

export const POINTS = {
  start: [0, 0],
  pullLeft: [-2, 4],
  pullRight: [6, 5],
  end: [4, 1],
};

// 题面给定、要求对得上的四位小数常数（用作验收基准）。
export const SPEC = {
  left: -0.3238,
  right: 4.3238,
  bottom: 0,
  top: 3.5464,
  width: 4.6476,
  height: 3.5464,
  area: 16.4822,
  touchLeft: [-0.3238, 1.2352],
  touchRight: [4.3238, 2.1648],
  touchTop: [2.5493, 3.5464],
  big: { left: -2, right: 6, bottom: 0, top: 5, width: 8, height: 5, area: 40 },
  returned: 23.5178, // 40 - 16.4822
};

export const clamp01 = (t) => Math.min(1, Math.max(0, t));

/** 三次贝塞尔求值（二维）。 */
export function bezier(t, p = POINTS) {
  const u = 1 - t;
  const [p0, p1, p2, p3] = [p.start, p.pullLeft, p.pullRight, p.end];
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [
    w[0] * p0[0] + w[1] * p1[0] + w[2] * p2[0] + w[3] * p3[0],
    w[0] * p0[1] + w[1] * p1[1] + w[2] * p2[1] + w[3] * p3[1],
  ];
}

// 展开后的多项式（与 bezier 等价）：
//   x(t) = -6 t + 30 t^2 - 20 t^3
//   y(t) =  12 t - 9 t^2 - 2 t^3
export const xPoly = (t) => -6 * t + 30 * t * t - 20 * t * t * t;
export const yPoly = (t) => 12 * t - 9 * t * t - 2 * t * t * t;
export const xDeriv = (t) => -6 + 60 * t - 60 * t * t;
export const yDeriv = (t) => 12 - 18 * t - 6 * t * t;

function quadRootsInUnit(a, b, c, deriv) {
  const disc = b * b - 4 * a * c;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  return [(-b - s) / (2 * a), (-b + s) / (2 * a)]
    .filter((t) => t > 1e-12 && t < 1 - 1e-12)
    .sort((u, v) => u - v)
    .map((t) => ({ t, point: bezier(t), deriv: deriv(t) }));
}

/**
 * 求带子本身的贴边框与四个擦点。
 * 左右极值来自 x'(t)=0 的两个根；上极值来自 y'(t)=0 在 (0,1) 内的根；
 * 下边 y=0 即起点 P0（y(t)=t(12-9t-2t^2) 在 [0,1] 上非负，t=0 最小）。
 */
export function solveRibbon() {
  const xExtrema = quadRootsInUnit(-60, 60, -6, xDeriv); // x' = -60t²+60t-6
  const yExtrema = quadRootsInUnit(-6, -18, 12, yDeriv); // y' = -6t²-18t+12

  const leftTouch = xExtrema[0]; // t ≈ 0.1127017  → (-0.323790, 1.235242)
  const rightTouch = xExtrema[1]; // t ≈ 0.8872983  → ( 4.323790, 2.164758)
  const topTouch = yExtrema[0]; // t ≈ 0.5615528  → ( 2.549311, 3.546398)
  const startTouch = {
    t: 0,
    point: [...POINTS.start],
    deriv: [xDeriv(0), yDeriv(0)],
  };

  const left = leftTouch.point[0];
  const right = rightTouch.point[0];
  const bottom = POINTS.start[1];
  const top = topTouch.point[1];
  const width = right - left;
  const height = top - bottom;
  const area = width * height;

  return {
    touches: {
      left: leftTouch,
      right: rightTouch,
      top: topTouch,
      start: startTouch,
    },
    box: { left, right, bottom, top, width, height, area },
    rounded: {
      left: fmt4(left),
      right: fmt4(right),
      bottom: fmt4(bottom),
      top: fmt4(top),
      width: fmt4(width),
      height: fmt4(height),
      area: fmt4(area),
    },
  };
}

export function fmt4(v) {
  return v.toFixed(4);
}

/** 沿参数等步长采样的“步数点”（旧点，保持不动）。 */
export function stepPoints(steps = 12) {
  const out = [];
  for (let k = 1; k < steps; k++)
    out.push({ k, t: k / steps, point: bezier(k / steps) });
  return out;
}

/** 生成 data 坐标下的三次贝塞尔 path 片段（M … C …）。 */
export function ribbonPathData() {
  const [p0, p1, p2, p3] = [
    POINTS.start,
    POINTS.pullLeft,
    POINTS.pullRight,
    POINTS.end,
  ];
  const f = (p) => `${p[0].toFixed(6)} ${p[1].toFixed(6)}`;
  return `M ${f(p0)} C ${f(p1)} ${f(p2)} ${f(p3)}`;
}

// ---------------------------------------------------------------------------
// SVG 渲染
// ---------------------------------------------------------------------------

const SVG_W = 1240;
const SVG_H = 900;
const S = 88; // 像素 / 数据单位（横纵同尺度，不变形）
const OX = 310; // 数据 (0,0) 的屏幕 x
const OY = 610; // 数据 (0,0) 的屏幕 y（y 轴向上）

const X = (x) => OX + S * x;
const Y = (y) => OY - S * y;

const FONT =
  "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC','Noto Sans SC','Source Han Sans SC',system-ui,-apple-system,'Segoe UI',sans-serif";

function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 带白色描边光晕的文字，压在线上也清楚。 */
function text(x, y, str, opts = {}) {
  const {
    size = 15,
    fill = "#1f2937",
    anchor = "start",
    weight = 400,
    halo = true,
    italic = false,
    ls = 0,
    opacity = 1,
    cls = "",
    dy,
  } = opts;
  const haloAttr = halo
    ? ` paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"`
    : "";
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${italic ? ' font-style="italic"' : ""}${ls ? ` letter-spacing="${ls}"` : ""}${dy ? ` dy="${dy}"` : ""} opacity="${opacity}"${haloAttr}${cls ? ` class="${cls}"` : ""}>${esc(str)}</text>`;
}

function circle(cx, cy, r, attrs = {}) {
  const a = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  return `<circle cx="${cx}" cy="${cy}" r="${r}" ${a}/>`;
}

function line(x1, y1, x2, y2, attrs = {}) {
  const a = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${a}/>`;
}

function rect(x, y, w, h, attrs = {}) {
  const a = Object.entries(attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
}

/** 生成完整独立 SVG 字符串。 */
export function renderSvg() {
  const sol = solveRibbon();
  const b = sol.box;
  const r4 = sol.rounded;

  // 关键屏幕坐标
  const P0 = [X(POINTS.start[0]), Y(POINTS.start[1])];
  const P1 = [X(POINTS.pullLeft[0]), Y(POINTS.pullLeft[1])];
  const P2 = [X(POINTS.pullRight[0]), Y(POINTS.pullRight[1])];
  const P3 = [X(POINTS.end[0]), Y(POINTS.end[1])];
  const TL = [X(sol.touches.left.point[0]), Y(sol.touches.left.point[1])];
  const TR = [X(sol.touches.right.point[0]), Y(sol.touches.right.point[1])];
  const TT = [X(sol.touches.top.point[0]), Y(sol.touches.top.point[1])];

  // 小框 / 大框屏幕矩形
  const small = { x: X(b.left), y: Y(b.top), w: b.width * S, h: b.height * S };
  const big = {
    x: X(SPEC.big.left),
    y: Y(SPEC.big.top),
    w: SPEC.big.width * S,
    h: SPEC.big.height * S,
  };

  const parts = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SVG_W}" height="${SVG_H}" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img" aria-label="彩带贴边重裁示意图：实线小框面积16.4822，虚线拉点大框面积40">`,
  );
  parts.push(`<defs>
  <linearGradient id="ribbonGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#e8604f"/>
    <stop offset="45%" stop-color="#c93a2e"/>
    <stop offset="100%" stop-color="#9c1f18"/>
  </linearGradient>
  <marker id="axisArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0,0 L10,5 L0,10 Z" fill="#6b7280"/>
  </marker>
</defs>`);

  // 画布底
  parts.push(rect(0, 0, SVG_W, SVG_H, { fill: "#ffffff" }));

  // 标题
  parts.push(
    text(SVG_W / 2, 40, "彩带贴边重裁：框边以带子本身为准", {
      size: 27,
      weight: 700,
      anchor: "middle",
      fill: "#111827",
      halo: false,
    }),
  );
  parts.push(
    text(
      SVG_W / 2,
      68,
      "四个拉点套出的大框（虚线，面积 40）只留作对照；沿四个擦点重裁的小框（实线，面积 16.4822）才是要铺上台的布",
      { size: 15, anchor: "middle", fill: "#6b7280", halo: false },
    ),
  );

  // ---- 网格（整数坐标） ----
  const grid = [];
  for (let gx = SPEC.big.left; gx <= SPEC.big.right; gx++) {
    grid.push(
      line(X(gx), Y(0), X(gx), Y(SPEC.big.top), {
        stroke: "#eef1f5",
        "stroke-width": 1,
      }),
    );
  }
  for (let gy = 0; gy <= SPEC.big.top; gy++) {
    grid.push(
      line(X(SPEC.big.left), Y(gy), X(SPEC.big.right), Y(gy), {
        stroke: "#eef1f5",
        "stroke-width": 1,
      }),
    );
  }
  parts.push(`<g>${grid.join("")}</g>`);

  // ---- 坐标轴 ----
  parts.push(`<g>`);
  parts.push(
    line(X(-2.75), Y(0), X(6.75), Y(0), {
      stroke: "#6b7280",
      "stroke-width": 1.6,
      "marker-end": "url(#axisArrow)",
    }),
  );
  parts.push(
    line(X(0), Y(-0.2), X(0), Y(5.75), {
      stroke: "#6b7280",
      "stroke-width": 1.6,
      "marker-end": "url(#axisArrow)",
    }),
  );
  parts.push(
    text(X(6.92), Y(0) + 5, "x", {
      size: 18,
      italic: true,
      fill: "#4b5563",
      halo: false,
    }),
  );
  parts.push(
    text(X(0) + 12, Y(5.82), "y", {
      size: 18,
      italic: true,
      fill: "#4b5563",
      halo: false,
    }),
  );
  // x 轴刻度
  for (let gx = SPEC.big.left; gx <= SPEC.big.right; gx++) {
    parts.push(
      line(X(gx), Y(0), X(gx), Y(0) + 6, {
        stroke: "#6b7280",
        "stroke-width": 1.4,
      }),
    );
    if (gx !== 0)
      parts.push(
        text(X(gx), Y(0) + 26, String(gx), {
          size: 13,
          anchor: "middle",
          fill: "#6b7280",
          halo: false,
        }),
      );
  }
  // y 轴刻度（原点 0 由 x 轴承担）
  for (let gy = 1; gy <= SPEC.big.top; gy++) {
    parts.push(
      line(X(0) - 6, Y(gy), X(0), Y(gy), {
        stroke: "#6b7280",
        "stroke-width": 1.4,
      }),
    );
    parts.push(
      text(X(0) - 12, Y(gy) + 0.5, String(gy), {
        size: 13,
        anchor: "end",
        fill: "#6b7280",
        halo: false,
        dy: "0.35em",
      }),
    );
  }
  parts.push(`</g>`);

  // ---- 大框（虚线，对照） ----
  parts.push(`<g>`);
  parts.push(
    rect(big.x, big.y, big.w, big.h, {
      fill: "#9aa7b8",
      "fill-opacity": "0.07",
      stroke: "#7d8590",
      "stroke-width": 2.4,
      "stroke-dasharray": "11 7",
    }),
  );
  parts.push(`</g>`);

  // ---- 小框（实线，重裁） ----
  parts.push(`<g>`);
  parts.push(
    rect(small.x, small.y, small.w, small.h, {
      fill: "#ffe9d2",
      "fill-opacity": "0.75",
      stroke: "#111827",
      "stroke-width": 3,
    }),
  );
  parts.push(`</g>`);

  // ---- 彩带（三次贝塞尔弯线；先铺一层柔光，再画主线） ----
  const dScreen = `M ${P0[0]} ${P0[1]} C ${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]} ${P3[0]} ${P3[1]}`;
  parts.push(`<g fill="none" stroke-linecap="round" stroke-linejoin="round">`);
  parts.push(
    `<path d="${dScreen}" stroke="#c93a2e" stroke-opacity="0.16" stroke-width="17"/>`,
  );
  parts.push(
    `<path d="${dScreen}" stroke="url(#ribbonGrad)" stroke-width="9.5"/>`,
  );
  parts.push(`</g>`);

  // ---- 按步数画在彩带上的旧点（等参数步长，保持不动） ----
  // 与规定标记（擦点 / 拉点圈）太近的步点不重复画，避免两个标记粘在一起；
  // 步点的参数位置不变。
  const requiredMarkers = [TL, TR, TT, P0, P1, P2, P3];
  const nearMarker = (px, py) =>
    requiredMarkers.some(([mx, my]) => Math.hypot(px - mx, py - my) < 20);
  parts.push(`<g>`);
  for (const sp of stepPoints(12)) {
    const sx = X(sp.point[0]);
    const sy = Y(sp.point[1]);
    if (nearMarker(sx, sy)) continue;
    parts.push(
      circle(sx, sy, 3.6, {
        fill: "#24405f",
        stroke: "#ffffff",
        "stroke-width": 1.4,
      }),
    );
  }
  parts.push(`</g>`);

  // ---- 三个擦点：实心 ----
  for (const [pt, key] of [
    [TL, "left"],
    [TR, "right"],
    [TT, "top"],
  ]) {
    parts.push(
      circle(pt[0], pt[1], 6.6, {
        fill: "#111827",
        stroke: "#ffffff",
        "stroke-width": 2.2,
      }),
    );
  }

  // ---- 四个拉点：空心圈（起点压在下框边上） ----
  for (const pt of [P0, P1, P2, P3]) {
    parts.push(
      circle(pt[0], pt[1], 8.6, {
        fill: "#ffffff",
        stroke: "#111827",
        "stroke-width": 2.8,
      }),
    );
  }

  // ---- 标注：框内面积牌（小框下方空地，不压带子） ----
  parts.push(`<g>`);
  parts.push(
    rect(322, 546, 296, 56, {
      rx: 14,
      fill: "#ffffff",
      "fill-opacity": "0.95",
      stroke: "#111827",
      "stroke-width": 1.5,
    }),
  );
  parts.push(
    text(470, 570, "实线小框 · 面积 16.4822", {
      size: 16.5,
      weight: 700,
      anchor: "middle",
      fill: "#111827",
      halo: false,
    }),
  );
  parts.push(
    text(470, 592, "宽 4.6476 × 高 3.5464", {
      size: 13,
      anchor: "middle",
      fill: "#374151",
      halo: false,
    }),
  );
  parts.push(`</g>`);

  // 大框对照牌（大框上部、小框之上的空地）
  parts.push(`<g>`);
  parts.push(
    rect(246, 180, 452, 62, {
      rx: 12,
      fill: "#ffffff",
      "fill-opacity": "0.96",
      stroke: "#7d8590",
      "stroke-width": 1.6,
    }),
  );
  parts.push(
    text(472, 205, "拉点大框（虚线对照）· 面积 40", {
      size: 16.5,
      weight: 700,
      anchor: "middle",
      fill: "#4b5563",
      halo: false,
    }),
  );
  parts.push(
    text(
      472,
      228,
      "[-2, 6] × [0, 5] = 8 × 5；多出 40 − 16.4822 = 23.5178 退回",
      { size: 13.5, anchor: "middle", fill: "#6b7280", halo: false },
    ),
  );
  parts.push(`</g>`);

  // ---- 标注：四个拉点坐标 ----
  parts.push(
    text(P1[0] + 16, P1[1] - 12, "拉点 (-2, 4)", {
      size: 16,
      weight: 700,
      fill: "#0f3d7a",
    }),
  );
  parts.push(
    text(P2[0] + 16, P2[1] - 14, "拉点 (6, 5)", {
      size: 16,
      weight: 700,
      fill: "#0f3d7a",
    }),
  );
  parts.push(
    line(P3[0] + 9, P3[1] + 2, 700, 528, {
      stroke: "#374151",
      "stroke-width": 1.1,
    }),
  );
  parts.push(
    text(706, 533, "终点 (4, 1)", { size: 16, weight: 700, fill: "#0f3d7a" }),
  );
  parts.push(
    text(P0[0] + 4, P0[1] + 52, "起点 (0, 0)：压在下框边上", {
      size: 16,
      weight: 700,
      fill: "#0f3d7a",
      anchor: "middle",
    }),
  );

  // ---- 标注：三个擦点坐标（带细引线） ----
  // 左擦点
  parts.push(
    line(TL[0] - 8, TL[1] - 6, 252, 486, {
      stroke: "#374151",
      "stroke-width": 1.1,
    }),
  );
  parts.push(
    text(246, 480, "左边擦点 (-0.3238, 1.2352)", {
      size: 15,
      weight: 600,
      fill: "#111827",
      anchor: "end",
    }),
  );
  // 右擦点
  parts.push(
    line(TR[0] + 8, TR[1] - 6, 706, 408, {
      stroke: "#374151",
      "stroke-width": 1.1,
    }),
  );
  parts.push(
    text(712, 404, "右边擦点 (4.3238, 2.1648)", {
      size: 15,
      weight: 600,
      fill: "#111827",
    }),
  );
  // 上擦点
  parts.push(
    line(TT[0] + 8, TT[1] - 8, 560, 282, {
      stroke: "#374151",
      "stroke-width": 1.1,
    }),
  );
  parts.push(
    text(566, 278, "上边擦点 (2.5493, 3.5464)", {
      size: 15,
      weight: 600,
      fill: "#111827",
    }),
  );

  // ---- 小框四边四位小数标签 ----
  parts.push(
    text(X(b.left) - 12, Y(3.18), "左框边 x = -0.3238", {
      size: 14,
      weight: 600,
      fill: "#111827",
      anchor: "end",
    }),
  );
  parts.push(
    text(X(b.right) + 12, Y(3.18), "右框边 x = 4.3238", {
      size: 14,
      weight: 600,
      fill: "#111827",
    }),
  );
  parts.push(
    text(452, Y(b.top) - 12, "上框边 y = 3.5464", {
      size: 14,
      weight: 600,
      fill: "#111827",
      anchor: "middle",
    }),
  );
  parts.push(
    text(
      small.x + small.w / 2 + 150,
      Y(0) + 52,
      "下框边 y = 0.0000（即起点）",
      { size: 14, weight: 600, fill: "#111827", anchor: "middle" },
    ),
  );

  // ---- 图例面板 ----
  parts.push(
    rect(60, 696, 1120, 184, {
      rx: 16,
      fill: "#fbfcfe",
      stroke: "#d8dde3",
      "stroke-width": 1.4,
    }),
  );
  // 行1 实线小框
  parts.push(
    rect(86, 716, 46, 24, {
      rx: 3,
      fill: "#ffe9d2",
      "fill-opacity": "0.9",
      stroke: "#111827",
      "stroke-width": 3,
    }),
  );
  parts.push(
    text(
      146,
      728,
      "实线框 = 按四个擦点重裁的小框：左 -0.3238、右 4.3238、下 0.0000、上 3.5464（四位小数），面积 16.4822",
      { size: 15.5, fill: "#1f2937", halo: false, dy: "0.35em" },
    ),
  );
  // 行2 虚线大框
  parts.push(
    rect(86, 756, 46, 24, {
      rx: 3,
      fill: "none",
      stroke: "#7d8590",
      "stroke-width": 2.4,
      "stroke-dasharray": "9 6",
    }),
  );
  parts.push(
    text(
      146,
      768,
      "虚线框 = 按四个拉点套出的大框 [-2, 6]×[0, 5]，面积 40，留作对照、不拿去裁；空出的 23.5178 整块退回布料间",
      { size: 15.5, fill: "#4b5563", halo: false, dy: "0.35em" },
    ),
  );
  // 行3 标记
  parts.push(
    circle(109, 812, 7.5, {
      fill: "#ffffff",
      stroke: "#111827",
      "stroke-width": 2.4,
    }),
  );
  parts.push(
    text(128, 812, "四个拉点（空心圈，坐标不换）", {
      size: 15,
      fill: "#1f2937",
      halo: false,
      dy: "0.35em",
    }),
  );
  parts.push(
    circle(408, 812, 6.6, {
      fill: "#111827",
      stroke: "#ffffff",
      "stroke-width": 2,
    }),
  );
  parts.push(
    text(424, 812, "三个擦点（实心：左 / 右 / 上）", {
      size: 15,
      fill: "#1f2937",
      halo: false,
      dy: "0.35em",
    }),
  );
  parts.push(
    `<line x1="700" y1="812" x2="748" y2="812" stroke="url(#ribbonGrad)" stroke-width="9.5" stroke-linecap="round"/>`,
  );
  parts.push(
    text(762, 812, "彩带（三次贝塞尔弯线）", {
      size: 15,
      fill: "#1f2937",
      halo: false,
      dy: "0.35em",
    }),
  );
  // 行4 步数点
  parts.push(
    circle(109, 852, 3.6, {
      fill: "#24405f",
      stroke: "#ffffff",
      "stroke-width": 1.4,
    }),
  );
  parts.push(
    text(
      128,
      852,
      "按步数画在彩带上的旧点（等参数步长采样）保持不动；起点 (0,0) 压在下框边上，终点 (4,1) 位于小框内，两个拉点不计入带子范围",
      { size: 15, fill: "#1f2937", halo: false, dy: "0.35em" },
    ),
  );

  parts.push(`</svg>`);
  return parts.join("\n");
}

/** 汇总为可序列化的数据清单（供测试 / 外部核对）。 */
export function buildManifest() {
  const sol = solveRibbon();
  const e = (name, got, want) => ({
    name,
    got,
    want,
    absError: Math.abs(got - want),
    ok: Math.abs(got - want) < 1e-3,
  });
  return {
    model: "cubic-bezier",
    points: POINTS,
    computed: {
      box: sol.box,
      rounded: sol.rounded,
      touches: {
        left: { t: sol.touches.left.t, point: sol.touches.left.point },
        right: { t: sol.touches.right.t, point: sol.touches.right.point },
        top: { t: sol.touches.top.t, point: sol.touches.top.point },
        start: { t: 0, point: POINTS.start },
      },
      stepPoints: stepPoints(12).map((s) => ({
        k: s.k,
        t: s.t,
        point: s.point,
      })),
    },
    checks: [
      e("左框边", sol.box.left, SPEC.left),
      e("右框边", sol.box.right, SPEC.right),
      e("上框边", sol.box.top, SPEC.top),
      e("框宽", sol.box.width, SPEC.width),
      e("框高", sol.box.height, SPEC.height),
      e("小框面积", sol.box.area, SPEC.area),
      e("左擦点 y", sol.touches.left.point[1], SPEC.touchLeft[1]),
      e("右擦点 y", sol.touches.right.point[1], SPEC.touchRight[1]),
      e("上擦点 x", sol.touches.top.point[0], SPEC.touchTop[0]),
      e("退回面积", SPEC.big.area - sol.box.area, SPEC.returned),
    ],
    bigBox: SPEC.big,
  };
}
