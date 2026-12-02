// build.mjs —— 由 ribbon.geom.mjs 生成 ribbon.svg / ribbon.html / ribbon.data.json
// 用法：node ribbon-box/build.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { renderSvg, buildManifest } from "./ribbon.geom.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
mkdirSync(here, { recursive: true });

const svg = renderSvg();
const manifest = buildManifest();
writeFileSync(join(here, "ribbon.svg"), svg, "utf8");
writeFileSync(
  join(here, "ribbon.data.json"),
  JSON.stringify(manifest, null, 2),
  "utf8",
);

const rows = manifest.checks
  .map(
    (c) => `<tr class="${c.ok ? "ok" : "bad"}">
      <td>${c.name}</td>
      <td class="num">${c.got.toFixed(6)}</td>
      <td class="num">${c.want.toFixed(4)}</td>
      <td class="num">${c.absError.toExponential(2)}</td>
      <td>${c.ok ? "✓ 误差 &lt; 0.001" : "✗"}</td>
    </tr>`,
  )
  .join("\n");

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>彩带贴边重裁 · 小框 16.4822 vs 大框 40</title>
<style>
  :root { --ink:#111827; --muted:#5b6472; --line:#d8dde3; --red:#c93a2e; --blue:#0f3d7a; --warm:#ffe9d2; }
  * { box-sizing: border-box; }
  body { margin:0; background:#f4f6f9; color:var(--ink);
    font-family:'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',system-ui,-apple-system,'Segoe UI',sans-serif;
    line-height:1.7; }
  .wrap { max-width:1280px; margin:0 auto; padding:28px 20px 64px; }
  header h1 { font-size:28px; margin:0 0 6px; }
  header p { margin:0; color:var(--muted); font-size:15px; }
  .figure-card { background:#fff; border:1px solid var(--line); border-radius:18px; padding:14px; margin:22px 0;
    box-shadow:0 8px 30px rgba(17,24,39,.06); overflow:auto; }
  .figure-card svg { display:block; width:100%; height:auto; min-width:900px; }
  .grid2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(340px,1fr)); gap:18px; }
  .card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:20px 22px; }
  .card h2 { font-size:19px; margin:0 0 12px; }
  table { border-collapse:collapse; width:100%; font-size:14px; }
  th,td { border-bottom:1px solid #eef1f5; padding:7px 8px; text-align:left; }
  th { color:var(--muted); font-weight:600; font-size:13px; }
  td.num, th.num { text-align:right; font-variant-numeric:tabular-nums; }
  tr.ok td:last-child { color:#15803d; font-weight:600; }
  tr.bad td:last-child { color:#b91c1c; font-weight:700; }
  ul { margin:8px 0; padding-left:1.3em; }
  li { margin:7px 0; }
  .tag { display:inline-block; font-size:12.5px; font-weight:700; border-radius:999px; padding:1px 10px; margin-right:6px; }
  .tag.solid { background:#111827; color:#fff; }
  .tag.dash { background:#eef1f5; color:#4b5563; border:1.5px dashed #7d8590; }
  .tag.dot { background:#111827; color:#fff; }
  .tag.ring { background:#fff; color:#111827; border:2.5px solid #111827; }
  .formula { font-variant-numeric:tabular-nums; background:#f8fafc; border:1px solid #e5e7eb; border-radius:10px; padding:10px 14px; font-size:15px; }
  footer { color:var(--muted); font-size:13px; margin-top:26px; }
  code { background:#eef1f5; padding:1px 6px; border-radius:6px; font-size:13px; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>彩带的边框裁大了 —— 改按擦到带子的四边重裁</h1>
    <p>彩带按四个点拉弯：起点 <b>(0,0)</b> → 拉点 <b>(-2,4)</b> → 拉点 <b>(6,5)</b> → 终点 <b>(4,1)</b>。
    曲线是三次贝塞尔；两个中间拉点是控制柄，不落在带子上，不计入带子范围。</p>
  </header>

  <section class="figure-card" aria-label="彩带重裁示意图">
${svg}
  </section>

  <div class="grid2">
    <section class="card">
      <h2>四边与面积核对（计算值 vs 题面四位小数）</h2>
      <table>
        <thead><tr><th>项目</th><th class="num">由曲线求得</th><th class="num">题面基准</th><th class="num">绝对误差</th><th>判定</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      <p class="formula" style="margin-top:14px">
        小框：L = ${manifest.computed.rounded.left}，R = ${manifest.computed.rounded.right}，B = ${manifest.computed.rounded.bottom}，T = ${manifest.computed.rounded.top}<br/>
        宽 = ${manifest.computed.rounded.width}，高 = ${manifest.computed.rounded.height}，面积 = ${manifest.computed.rounded.area}<br/>
        大框（对照）：[-2, 6] × [0, 5] = <b>40</b>；退回布料 = 40 − 16.4822 = <b>23.5178</b>
      </p>
    </section>

    <section class="card">
      <h2>图面约定与结论</h2>
      <ul>
        <li><span class="tag ring">空心圈</span>四个拉点坐标不换：(0,0)、(-2,4)、(6,5)、(4,1)。其中起点 (0,0) 压在小框下边 y=0 上；终点 (4,1) 本来就在带子上、位于小框内部。</li>
        <li><span class="tag solid">实线框</span>面积 <b>16.4822</b> 的小框：左边 -0.3238、右边 4.3238、下边 0、上边 3.5464，四边都贴着带子最外沿。</li>
        <li><span class="tag dash">虚线框</span>面积 <b>40</b> 的大框按四个拉点套出，把两个拉点也罩进去；<b>(-2,4)</b> 贴在大框左边上、<b>(6,5)</b> 压在大框右上角，二者都在实线小框外。大框只留作对照，不拿去裁。</li>
        <li><span class="tag dot">实心点</span>三个擦点：左边 (-0.3238, 1.2352)、右边 (4.3238, 2.1648)、上边 (2.5493, 3.5464)，都在框边上也在带子上；第四个擦点即起点 (0,0)，画在下框边上。</li>
        <li>夜场从右侧看：带子在 (4.3238, 2.1648) 碰到小框右边后仍向终点 (4,1) 收回，终点比右框边更靠左；从左侧看，带子先探到 -0.3238 再回到起点这一侧。</li>
        <li>彩带上按步数画出的旧点（等参数步长采样）保持不动；坐标轴与其余元素不变。</li>
        <li>空出来的面积 40 − 16.4822 = <b>23.5178</b> 整块退回布料间，不铺到台上。</li>
      </ul>
    </section>
  </div>

  <footer>
    生成物：<code>ribbon.svg</code>（独立矢量图）、<code>ribbon.data.json</code>（计算清单）、
    <code>ribbon.geom.mjs</code>（几何与渲染源）、<code>ribbon.test.mjs</code>（数值与图面不变量测试）。
    重新生成：<code>node ribbon-box/build.mjs</code>；运行测试：<code>node --test ribbon-box/ribbon.test.mjs</code>。
  </footer>
</div>
</body>
</html>
`;

writeFileSync(join(here, "ribbon.html"), html, "utf8");

// 同时在仓库根目录放一份自包含入口，方便直接用静态服务器打开或被外部检查发现。
writeFileSync(join(root, "index.html"), html, "utf8");
writeFileSync(join(root, "ribbon.svg"), svg, "utf8");

const failed = manifest.checks.filter((c) => !c.ok);
console.log(`wrote ribbon.svg / ribbon.html / ribbon.data.json in ribbon-box/`);
console.log(`wrote root index.html and ribbon.svg`);
console.log("rounded box:", manifest.computed.rounded);
console.log(
  "checks:",
  manifest.checks.length - failed.length,
  "/",
  manifest.checks.length,
  "within 1e-3",
);
if (failed.length) {
  console.error("FAILED CHECKS:", failed.map((c) => c.name).join(", "));
  process.exit(1);
}
