'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BUBBLE_WIDGETS, BUBBLE_COLORS } from './bubbleRegistry';
import { useBubblePhysics } from '@/hooks/useBubblePhysics';

const BREAKPOINT = 768;

/*
 * 5 颗小泡泡在下滑时的汇入落点（水平比例 rx 对应下方大气泡顶缘的不同横向位置）：
 * 小泡泡逐颗靠近升上来的「下滑区大泡泡」顶缘，通过 SDF Smooth-Min 流体张力场拉出真实液桥并被吞并吸收！
 */
const MERGE_SLOTS: Record<string, { delay: number; rx: number }> = {
  about: { delay: 0.0, rx: 0.24 },
  calendar: { delay: 0.06, rx: 0.38 },
  clock: { delay: 0.03, rx: 0.52 },
  vinyl: { delay: 0.09, rx: 0.66 },
  bulletin: { delay: 0.13, rx: 0.8 },
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** 圆的符号距离函数 (SDF) */
function sdCircle(px: number, py: number, cx: number, cy: number, r: number): number {
  return Math.hypot(px - cx, py - cy) - r;
}

/** 圆角矩形（大气泡）的符号距离函数 (SDF) */
function sdRoundBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  rad: number
): number {
  const dx = Math.abs(px - cx) - hw + rad;
  const dy = Math.abs(py - cy) - hh + rad;
  const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inDist = Math.min(Math.max(dx, dy), 0);
  return outDist + inDist - rad;
}

/** 多项式平滑最小值：模拟水面上两颗气泡靠近时的表面张力粘连液桥（k 为液桥吸附半径） */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export default function BubbleStage() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [dim, setDim] = useState({ w: 0, h: 720 });
  const [scrollProgress, setScrollProgress] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);

  // 记录下方「大气泡」与舞台在 Canvas 坐标系下的实时几何位置
  const bigBoxRef = useRef<{
    cx: number;
    cy: number;
    hw: number;
    hh: number;
    top: number;
    stageOffX: number;
    stageOffY: number;
  }>({
    cx: 500,
    cy: 900,
    hw: 540,
    hh: 320,
    top: 700,
    stageOffX: 0,
    stageOffY: 0,
  });

  const setStageNode = useCallback((node: HTMLDivElement | null) => {
    stageRef.current = node;
    setStageEl(node);
  }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINT);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (isMobile || !stageEl) return;
    const ro = new ResizeObserver(([entry]) => {
      setDim({
        w: entry.contentRect.width,
        h: entry.contentRect.height,
      });
    });
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [isMobile, stageEl]);

  const scaleFactor = useMemo(() => {
    if (dim.w === 0 || dim.h === 0) return 1;
    return Math.max(0.85, Math.min(1.1, Math.min(dim.w / 960, dim.h / 620)));
  }, [dim.w, dim.h]);

  const scaledWidgets = useMemo(
    () =>
      BUBBLE_WIDGETS.map((w) => ({
        ...w,
        scaledSize: Math.round(w.size * scaleFactor),
      })),
    [scaleFactor]
  );

  const bubbleDefs = useMemo(
    () => scaledWidgets.map((w) => ({ id: w.id, radius: w.scaledSize })),
    [scaledWidgets]
  );

  const {
    registerCard,
    connections,
    particles,
    initialPositions,
    draggingId,
    getBubbleSnapshot,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    consumeDragClick,
  } = useBubblePhysics(
    bubbleDefs,
    hoveredId,
    isMobile ? 0 : dim.w,
    isMobile ? 0 : dim.h,
    stageEl
  );

  /** 计算在给定 scrollProgress 下每颗小泡泡在 Canvas 坐标系下的实时中心与半径 */
  const computeSmallBubbleCircles = useCallback(
    (p: number) => {
      const big = bigBoxRef.current;
      const bigLeft = big.cx - big.hw;
      const bigWidth = big.hw * 2;

      return scaledWidgets.map((w) => {
        const cfg = MERGE_SLOTS[w.id] ?? { delay: 0.05, rx: 0.5 };
        const snap = getBubbleSnapshot(w.id) ??
          initialPositions.get(w.id) ?? { x: (dim.w || 960) * cfg.rx, y: (dim.h || 640) * 0.45 };

        const startX = snap.x + big.stageOffX;
        const startY = snap.y + big.stageOffY;
        const baseR = w.scaledSize * 0.5;

        // t: 0 -> 1 控制小泡泡向大气泡顶部深入融合的过程
        const t = clamp01((p - cfg.delay) / (0.82 - cfg.delay));
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        // 目标点按舞台中央版心横向分布，汇入全宽大气泡的顶部曲面
        const stageCenterLeft = big.stageOffX;
        const stageW = dim.w || Math.min(bigWidth, 1152);
        const destX = stageCenterLeft + stageW * cfg.rx;
        const destY = big.top + baseR * 1.25;

        const cx = startX + (destX - startX) * ease;
        const cy = startY + (destY - startY) * ease;
        const shrink = t > 0.65 ? 1 - ((t - 0.65) / 0.35) * 0.65 : 1;
        const r = Math.max(8, baseR * shrink);

        return {
          id: w.id,
          dx: cx - startX,
          dy: cy - startY,
          cx,
          cy,
          r,
          baseR,
          t,
        };
      });
    },
    [scaledWidgets, getBubbleSnapshot, initialPositions, dim.w, dim.h]
  );

  // ── Canvas 实时绘制「小泡泡 + 下滑大气泡」的流体张力融合液膜 (SDF smin + Marching Squares) ──
  const renderMetaballFusion = useCallback(
    (p: number) => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (cw === 0 || ch === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      // 未滚动或融合彻底完成并交接给原生卡片后，不绘制液膜层（0 开销）
      if (p <= 0.015 || p >= 0.98) return;

      const cRect = canvas.getBoundingClientRect();
      const sRect = stage.getBoundingClientRect();
      const stageOffX = sRect.left - cRect.left;
      const stageOffY = sRect.top - cRect.top;

      const bigEl = document.getElementById('home-big-bubble');
      if (bigEl) {
        const br = bigEl.getBoundingClientRect();
        const hw = br.width * 0.5;
        // 大气泡现已铺满全屏宽度并向下延伸至页脚，赋予充足半高使其底部延伸出画布下缘
        const hh = Math.max(br.height * 0.5, ch);
        const top = br.top - cRect.top;
        bigBoxRef.current = {
          cx: br.left + hw - cRect.left,
          cy: top + hh,
          hw,
          hh,
          top,
          stageOffX,
          stageOffY,
        };
      } else {
        bigBoxRef.current.stageOffX = stageOffX;
        bigBoxRef.current.stageOffY = stageOffY;
      }

      const big = bigBoxRef.current;
      const circles = computeSmallBubbleCircles(p);
      const isDark = document.documentElement.classList.contains('dark');

      // 表面张力液桥半径 k：靠近 76px 内即像水面双泡一样互相鼓出液桥粘连融合！
      const K_BRIDGE = 76;
      const CORNER_R = 64; // 对应全宽大泡泡顶部圆弧 rounded-t-[4rem]
      const STEP = 7;
      const cols = Math.ceil(cw / STEP) + 1;
      const rows = Math.ceil(ch / STEP) + 1;
      const field = new Float32Array(cols * rows);

      // 准备低分辨率离屏画布，用于渲染丝滑的皂膜半透明液桥内部与边缘虹彩内发光
      if (!offscreenRef.current) {
        offscreenRef.current = document.createElement('canvas');
      }
      const off = offscreenRef.current;
      if (off.width !== cols || off.height !== rows) {
        off.width = cols;
        off.height = rows;
      }
      const offCtx = off.getContext('2d');
      const imgData = offCtx ? offCtx.createImageData(cols, rows) : null;
      const pixels = imgData?.data;

      // 流体膜整体透明度：起滚淡入，融合完毕（p: 0.80 -> 0.97）无缝交接给下方真实玻璃卡片边框
      const masterAlpha =
        p < 0.08 ? p / 0.08 : p > 0.8 ? clamp01(1 - (p - 0.8) / 0.18) : 1;

      for (let r = 0; r < rows; r++) {
        const py = r * STEP;
        for (let c = 0; c < cols; c++) {
          const px = c * STEP;

          // 大气泡 SDF
          let d = sdRoundBox(px, py, big.cx, big.cy, big.hw, big.hh, CORNER_R);

          // 逐颗与 5 颗小气泡做流体平滑并集 (smin)
          for (let i = 0; i < circles.length; i++) {
            const b = circles[i];
            const dc = sdCircle(px, py, b.cx, b.cy, b.r);
            d = smin(d, dc, K_BRIDGE);
          }

          const idx = r * cols + c;
          field[idx] = d;

          // 填充气泡膜内部半透明水光与内壁 18px 皂膜折射高光带
          if (pixels && d < 2) {
            const pIdx = idx * 4;
            if (d <= 0) {
              // 越靠近气泡边缘（-18 < d <= 0），皂膜边缘高光越明显，中间则清透如水
              const rimFactor = Math.max(0, 1 + d / 20);
              if (isDark) {
                pixels[pIdx] = Math.round(38 + rimFactor * 48);
                pixels[pIdx + 1] = Math.round(95 + rimFactor * 105);
                pixels[pIdx + 2] = Math.round(165 + rimFactor * 85);
                pixels[pIdx + 3] = Math.round((22 + rimFactor * 72) * masterAlpha);
              } else {
                pixels[pIdx] = Math.round(220 + rimFactor * 35);
                pixels[pIdx + 1] = Math.round(240 + rimFactor * 15);
                pixels[pIdx + 2] = 255;
                pixels[pIdx + 3] = Math.round((45 + rimFactor * 115) * masterAlpha);
              }
            }
          }
        }
      }

      if (offCtx && imgData) {
        offCtx.putImageData(imgData, 0, 0);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(off, 0, 0, cw, ch);
        ctx.restore();
      }

      // ── Marching Squares 提取精确的 d = 0 流体张力边界曲线，绘制高清皂膜虹彩轮廓线 ──
      const path = new Path2D();
      const lerp = (v0: number, v1: number) => {
        const denom = v0 - v1;
        return Math.abs(denom) < 1e-5 ? 0.5 : clamp01(v0 / denom);
      };

      for (let r = 0; r < rows - 1; r++) {
        const y = r * STEP;
        for (let c = 0; c < cols - 1; c++) {
          const x = c * STEP;
          const i00 = r * cols + c;
          const v00 = field[i00];
          const v10 = field[i00 + 1];
          const v01 = field[i00 + cols];
          const v11 = field[i00 + cols + 1];

          const mask =
            (v00 < 0 ? 8 : 0) |
            (v10 < 0 ? 4 : 0) |
            (v11 < 0 ? 2 : 0) |
            (v01 < 0 ? 1 : 0);

          if (mask === 0 || mask === 15) continue;

          const topX = x + STEP * lerp(v00, v10);
          const topY = y;
          const rightX = x + STEP;
          const rightY = y + STEP * lerp(v10, v11);
          const botX = x + STEP * lerp(v01, v11);
          const botY = y + STEP;
          const leftX = x;
          const leftY = y + STEP * lerp(v00, v01);

          const seg = (ax: number, ay: number, bx: number, by: number) => {
            path.moveTo(ax, ay);
            path.lineTo(bx, by);
          };

          switch (mask) {
            case 1:
            case 14:
              seg(leftX, leftY, botX, botY);
              break;
            case 2:
            case 13:
              seg(rightX, rightY, botX, botY);
              break;
            case 3:
            case 12:
              seg(leftX, leftY, rightX, rightY);
              break;
            case 4:
            case 11:
              seg(topX, topY, rightX, rightY);
              break;
            case 5:
              seg(topX, topY, leftX, leftY);
              seg(botX, botY, rightX, rightY);
              break;
            case 6:
            case 9:
              seg(topX, topY, botX, botY);
              break;
            case 7:
            case 8:
              seg(topX, topY, leftX, leftY);
              break;
            case 10:
              seg(topX, topY, rightX, rightY);
              seg(botX, botY, leftX, leftY);
              break;
          }
        }
      }

      // 绘制皂泡五彩干涉外轮廓 + 亮白高光内丝线
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, cw, ch);
      if (isDark) {
        grad.addColorStop(0, `rgba(56, 189, 248, ${0.72 * masterAlpha})`);
        grad.addColorStop(0.5, `rgba(167, 139, 250, ${0.68 * masterAlpha})`);
        grad.addColorStop(1, `rgba(52, 211, 153, ${0.65 * masterAlpha})`);
      } else {
        grad.addColorStop(0, `rgba(14, 165, 233, ${0.58 * masterAlpha})`);
        grad.addColorStop(0.5, `rgba(139, 92, 246, ${0.48 * masterAlpha})`);
        grad.addColorStop(1, `rgba(16, 185, 129, ${0.52 * masterAlpha})`);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke(path);

      ctx.strokeStyle = isDark
        ? `rgba(255, 255, 255, ${0.32 * masterAlpha})`
        : `rgba(255, 255, 255, ${0.9 * masterAlpha})`;
      ctx.lineWidth = 1.1;
      ctx.stroke(path);
      ctx.restore();
    },
    [computeSmallBubbleCircles]
  );

  useEffect(() => {
    if (isMobile) return;

    let rafId = 0;
    const onScrollOrResize = () => {
      const vh = Math.max(1, window.innerHeight);
      const p = clamp01(window.scrollY / (vh * 0.78));
      setScrollProgress(p);

      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => renderMetaballFusion(p));
    };

    onScrollOrResize();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [isMobile, renderMetaballFusion]);

  const [bloomReady, setBloomReady] = useState(false);
  useEffect(() => {
    if (initialPositions.size > 0 && !bloomReady) {
      const raf = requestAnimationFrame(() => setBloomReady(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [initialPositions.size, bloomReady]);

  const activeId = draggingId ?? hoveredId;
  const getBubbleClass = (id: string) => {
    if (!activeId || scrollProgress > 0.05) return '';
    return activeId === id ? 'bubble-active' : 'bubble-squeeze';
  };

  if (isMobile) {
    return (
      <section className="px-4 pt-4 pb-8">
        <div className="max-w-lg mx-auto grid grid-cols-2 gap-3.5">
          {BUBBLE_WIDGETS.map(({ id, mobileSpan, Component }, i) => (
            <div
              key={id}
              className={`stagger-item ${mobileSpan ?? 'col-span-1 aspect-square'}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <Component isHovered={false} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const overlayFade = clamp01(1 - scrollProgress * 3.2);
  const circleStates = scrollProgress > 0.005 ? computeSmallBubbleCircles(scrollProgress) : null;

  return (
    <section
      className="relative z-30 h-[calc(100vh-4.5rem)] sticky top-[4.5rem] overflow-visible"
      style={{ pointerEvents: scrollProgress > 0.1 ? 'none' : 'auto' }}
    >
      {/* 全宽流体融合液膜画布：把上方 5 颗小泡泡和下方升上来的大泡泡实时连成一体 */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        style={{ zIndex: 20 }}
      />

      <div className="max-w-6xl mx-auto h-full relative px-6 sm:px-10 py-4">
        <div ref={setStageNode} className="relative h-full w-full">
          {/* SVG 虚线连线与环绕粒子 */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 5, opacity: overlayFade }}
          >
            {connections.map((c) => (
              <line
                key={`${c.from}-${c.to}`}
                x1={c.fromX}
                y1={c.fromY}
                x2={c.toX}
                y2={c.toY}
                stroke="rgba(148,163,184,0.38)"
                strokeWidth={1.2}
                strokeDasharray="4 6"
                opacity={c.opacity}
              />
            ))}
            {particles.map((p) => (
              <circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={p.size}
                fill={BUBBLE_COLORS[p.bubbleId] ?? '#94a3b8'}
                opacity={p.opacity}
              />
            ))}
          </svg>

          {/* 5 颗小泡泡 DOM 卡片：位置与 Canvas 流体圆 1:1 同步，当边缘开始与大泡泡拉丝粘连时内部文字柔和隐去，让肉眼专注欣赏气泡膜的液体吞并过程 */}
          {scaledWidgets.map(({ id, scaledSize, Component }, index) => {
            const pos = initialPositions.get(id);
            const isDragging = draggingId === id;
            const cs = circleStates?.find((c) => c.id === id);

            const dx = cs ? cs.dx : 0;
            const dy = cs ? cs.dy : 0;
            const domOpacity = cs ? clamp01(1 - cs.t * 2.1) : 1;
            const domScale = cs ? cs.r / cs.baseR : 1;

            return (
              <div
                key={id}
                ref={registerCard(id)}
                className={`bubble-wrap ${getBubbleClass(id)} ${
                  isDragging ? '!cursor-grabbing' : 'cursor-grab'
                }`}
                style={
                  pos
                    ? {
                        transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
                        touchAction: 'none',
                        zIndex: 10,
                      }
                    : { zIndex: 10 }
                }
                onMouseEnter={() => setHoveredId(id)}
                onMouseLeave={() => setHoveredId(null)}
                onPointerDown={(e) => handlePointerDown(id, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onClickCapture={(e) => {
                  if (consumeDragClick()) {
                    e.stopPropagation();
                    e.preventDefault();
                  }
                }}
              >
                <div
                  className={`bubble-inner ${bloomReady ? 'bloom-start' : ''}`}
                  style={{
                    width: `${scaledSize}px`,
                    height: `${scaledSize}px`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    animationDelay: `${index * 0.06}s`,
                  }}
                >
                  <div
                    className="w-full h-full will-change-transform"
                    style={{
                      transform:
                        cs && cs.t > 0.001
                          ? `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${domScale.toFixed(3)})`
                          : 'none',
                      opacity: domOpacity,
                    }}
                  >
                    <Component isHovered={scrollProgress < 0.03 && activeId === id} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 底部滚轮引导 */}
        <button
          type="button"
          aria-label="向下滚动"
          style={{
            opacity: clamp01(1 - scrollProgress * 5),
            pointerEvents: scrollProgress > 0.1 ? 'none' : 'auto',
          }}
          onClick={() =>
            document.getElementById('home-below-fold')?.scrollIntoView({ behavior: 'smooth' })
          }
          className="absolute bottom-4 left-1/2 -translate-x-1/2 w-5 h-8 rounded-full border border-slate-300 dark:border-slate-600 flex justify-center pt-1.5 hover:border-sky-400 transition-all"
        >
          <span className="w-1 h-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" />
        </button>
      </div>
    </section>
  );
}
