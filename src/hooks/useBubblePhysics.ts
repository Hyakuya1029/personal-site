import { useRef, useEffect, useCallback, useMemo, useState } from 'react';

export interface BubbleDef {
  id: string;
  radius: number;
}

interface BubbleState {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  currentScale: number;
  targetScale: number;
  element: HTMLElement | null;
}

export interface Connection {
  from: string;
  to: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  opacity: number;
}

export interface Particle {
  id: string;
  bubbleId: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

interface DragState {
  id: string;
  pointerId: number;
  captureEl: HTMLElement;
  captured: boolean;
  startClientX: number;
  startClientY: number;
  offsetX: number;
  offsetY: number;
  targetX: number;
  targetY: number;
  moved: boolean;
}

const GRAVITY = 0.0014;
const BUOYANCY_BASE = 0.0023;
const DAMPING_INITIAL = 0.985;
const DAMPING_NORMAL = 0.994;
const SETTLE_PERIOD = 190;
const CENTER_STRENGTH_X = 0.00024;
const CENTER_STRENGTH_Y = 0.00056;
const COLLISION_RESTITUTION = 0.28;
const DRAG_COLLISION_RESTITUTION = 0.68;
const HOVER_REPULSION = 0.4;
const HOVER_INFLUENCE = 360;
const BOUNDARY_STIFFNESS = 0.14;
const NOISE_STRENGTH = 0.0022;
const MAX_VELOCITY = 0.65;
const MAX_FLING_VELOCITY = 3.4;
const SCALE_SMOOTHING = 0.085;
const CONNECTION_THRESHOLD = 310;
const ACTIVE_SCALE = 1.1;
const DRAG_SCALE = 1.14;
const SQUEEZE_SCALE = 0.94;
const DRAG_CLICK_THRESHOLD_PX = 6;

export function useBubblePhysics(
  bubbles: BubbleDef[],
  hoveredId: string | null,
  containerWidth: number,
  containerHeight: number,
  containerEl: HTMLElement | null
) {
  const stateRef = useRef<Map<string, BubbleState>>(new Map());
  const animRef = useRef<number>(0);
  const sleepingRef = useRef<boolean>(false);
  const loopFnRef = useRef<(() => void) | null>(null);
  const timeRef = useRef<number>(0);
  const hoveredRef = useRef<string | null>(hoveredId);
  hoveredRef.current = hoveredId;
  const idleFramesRef = useRef<number>(0);

  const dragRef = useRef<DragState | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  const pageVisibleRef = useRef(true);
  const inViewRef = useRef(true);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const [connections, setConnections] = useState<Connection[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const wakeUp = useCallback(() => {
    idleFramesRef.current = 0;
    if (sleepingRef.current && loopFnRef.current) {
      sleepingRef.current = false;
      animRef.current = requestAnimationFrame(loopFnRef.current);
    }
  }, []);

  useEffect(() => {
    wakeUp();
  }, [hoveredId, wakeUp]);

  /** 给所有泡泡施加一次随机轻快冲量 */
  const jostleBubbles = useCallback(() => {
    stateRef.current.forEach((b) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 1.4;
      b.vx += Math.cos(angle) * speed;
      b.vy += Math.sin(angle) * speed;
    });
    timeRef.current = Math.max(timeRef.current, SETTLE_PERIOD + 1);
    wakeUp();
  }, [wakeUp]);

  /** 读取某颗泡泡当前的实时物理坐标与半径（供破裂粒子精准定位） */
  const getBubbleSnapshot = useCallback((id: string) => {
    const s = stateRef.current.get(id);
    if (!s) return null;
    return { x: s.x, y: s.y, radius: s.baseRadius * s.currentScale };
  }, []);

  /** 当某颗泡泡破裂时，对周围存活泡泡施加一圈轻微的气浪推力 */
  const impulseFromPoint = useCallback(
    (originId: string, ox: number, oy: number, strength = 1.8) => {
      stateRef.current.forEach((b) => {
        if (b.id === originId) return;
        const dx = b.x - ox;
        const dy = b.y - oy;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 380) {
          const falloff = (1 - dist / 380) * strength;
          b.vx += (dx / dist) * falloff;
          b.vy += (dy / dist) * falloff;
        }
      });
      timeRef.current = Math.max(timeRef.current, SETTLE_PERIOD + 1);
      wakeUp();
    },
    [wakeUp]
  );

  // ── 初始位置：按宽屏椭圆比例横向自然舒展，避免挤在屏幕正中间一团 ──
  const initialPositions = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    if (containerWidth === 0 || containerHeight === 0) return positions;
    const cx = containerWidth / 2;
    const cy = containerHeight / 2;
    const rx = Math.min(containerWidth * 0.26, 280);
    const ry = Math.min(containerHeight * 0.18, 130);
    bubbles.forEach((b, i) => {
      const angle = (2 * Math.PI * i) / bubbles.length - Math.PI / 2;
      positions.set(b.id, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
    return positions;
  }, [bubbles, containerWidth, containerHeight]);

  useEffect(() => {
    stateRef.current.clear();
    timeRef.current = 0;
    idleFramesRef.current = 0;
    initialPositions.forEach((pos, id) => {
      const def = bubbles.find((b) => b.id === id);
      if (!def) return;
      stateRef.current.set(id, {
        id,
        x: pos.x,
        y: pos.y,
        vx: 0,
        vy: 0,
        baseRadius: def.radius,
        currentScale: 1,
        targetScale: 1,
        element: null,
      });
    });
  }, [initialPositions, bubbles]);

  const registerCard = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      const s = stateRef.current.get(id);
      if (s && el) s.element = el;

      if (el && !observerRef.current && typeof IntersectionObserver !== 'undefined') {
        observerRef.current = new IntersectionObserver(
          ([entry]) => {
            const wasInView = inViewRef.current;
            inViewRef.current = entry.isIntersecting;
            if (!wasInView && entry.isIntersecting) {
              wakeUp();
            }
          },
          { rootMargin: '120px' }
        );
        observerRef.current.observe(el);
      }
    },
    [wakeUp]
  );

  // ── 指针按下：仅记录起点，不提前 setPointerCapture 以免拦截内部卡片点击事件 ──
  const handlePointerDown = useCallback(
    (id: string, e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button[data-no-drag], a')) return;
      if (!containerEl) return;

      const s = stateRef.current.get(id);
      if (!s) return;

      const rect = containerEl.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      dragRef.current = {
        id,
        pointerId: e.pointerId,
        captureEl: e.currentTarget,
        captured: false,
        startClientX: e.clientX,
        startClientY: e.clientY,
        offsetX: s.x - pointerX,
        offsetY: s.y - pointerY,
        targetX: s.x,
        targetY: s.y,
        moved: false,
      };

      suppressNextClickRef.current = false;
      wakeUp();
    },
    [containerEl, wakeUp]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId || !containerEl) return;

      const distMoved = Math.hypot(
        e.clientX - drag.startClientX,
        e.clientY - drag.startClientY
      );

      if (!drag.moved && distMoved <= DRAG_CLICK_THRESHOLD_PX) {
        return;
      }

      if (!drag.moved) {
        drag.moved = true;
        suppressNextClickRef.current = true;
        setDraggingId(drag.id);
        if (!drag.captured) {
          drag.captured = true;
          try {
            drag.captureEl.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
      }

      const rect = containerEl.getBoundingClientRect();
      const s = stateRef.current.get(drag.id);
      const margin = s ? s.baseRadius * 0.52 : 60;

      drag.targetX = Math.max(
        margin,
        Math.min(containerWidth - margin, e.clientX - rect.left + drag.offsetX)
      );
      drag.targetY = Math.max(
        margin,
        Math.min(containerHeight - margin, e.clientY - rect.top + drag.offsetY)
      );
      wakeUp();
    },
    [containerEl, containerWidth, containerHeight, wakeUp]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const wasCaptured = drag.captured;
      const captureEl = drag.captureEl;
      dragRef.current = null;
      setDraggingId(null);
      wakeUp();
      if (wasCaptured) {
        try {
          captureEl.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    },
    [wakeUp]
  );

  const consumeDragClick = useCallback((): boolean => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      pageVisibleRef.current = document.visibilityState === 'visible';
      if (pageVisibleRef.current) wakeUp();
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [wakeUp]);

  useEffect(() => {
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (containerWidth === 0 || containerHeight === 0) return;

    let frame = 0;
    sleepingRef.current = false;

    const emitOverlay = (arr: BubbleState[]) => {
      const conns: Connection[] = [];
      const pts: Particle[] = [];
      const t2 = timeRef.current * 0.01;

      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i];
          const b = arr[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_THRESHOLD) {
            conns.push({
              from: a.id,
              to: b.id,
              fromX: a.x,
              fromY: a.y,
              toX: b.x,
              toY: b.y,
              opacity: Math.max(0, (1 - dist / CONNECTION_THRESHOLD) * 0.32),
            });
          }
        }

        const bub = arr[i];
        const pCount = bub.baseRadius > 175 ? 3 : 2;
        for (let p = 0; p < pCount; p++) {
          const orbitR = bub.baseRadius * 0.56 + p * 7;
          const speed = 0.25 + p * 0.12;
          const offset = (i * 2.1 + p * 3.7) % (Math.PI * 2);
          const angle = t2 * speed + offset;
          pts.push({
            id: `${bub.id}-p${p}`,
            bubbleId: bub.id,
            x: bub.x + Math.cos(angle) * orbitR,
            y: bub.y + Math.sin(angle) * orbitR * 0.72,
            size: 2 + p * 1.1,
            opacity: 0.28 + p * 0.15,
          });
        }
      }

      setConnections(conns);
      setParticles(pts);
    };

    const loop = () => {
      if (!pageVisibleRef.current || !inViewRef.current) {
        sleepingRef.current = true;
        return;
      }

      timeRef.current += 1;
      const dt = 1;
      const arr = Array.from(stateRef.current.values());
      const drag = dragRef.current;
      const activeId = drag?.id ?? hoveredRef.current;
      const activeState = activeId ? stateRef.current.get(activeId) : undefined;

      const cx = containerWidth / 2;
      const cy = containerHeight / 2;

      const settled = timeRef.current > SETTLE_PERIOD;
      const damping = settled ? DAMPING_NORMAL : DAMPING_INITIAL;
      // 停稳后不死板冻结，而是保留柔和持续的呼吸漂浮感；仅在滚出视口或切到后台标签页时才挂起省电
      const noiseScale = settled ? 0.82 : Math.min(1, 0.35 + timeRef.current / SETTLE_PERIOD);

      arr.forEach((b) => {
        if (!activeId) {
          b.targetScale = 1;
        } else if (drag && b.id === drag.id) {
          b.targetScale = DRAG_SCALE;
        } else if (b.id === activeId) {
          b.targetScale = ACTIVE_SCALE;
        } else if (activeState) {
          const dx = b.x - activeState.x;
          const dy = b.y - activeState.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const t = 1 - Math.min(1, dist / HOVER_INFLUENCE);
          b.targetScale = 1 - t * (1 - SQUEEZE_SCALE);
        }
        b.currentScale += (b.targetScale - b.currentScale) * SCALE_SMOOTHING;
      });

      arr.forEach((b) => {
        if (drag && b.id === drag.id) {
          b.vx = (drag.targetX - b.x) * 0.34;
          b.vy = (drag.targetY - b.y) * 0.34;
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > MAX_FLING_VELOCITY) {
            b.vx = (b.vx / spd) * MAX_FLING_VELOCITY;
            b.vy = (b.vy / spd) * MAX_FLING_VELOCITY;
          }
          b.x += b.vx;
          b.y += b.vy;
          return;
        }

        b.vy -= BUOYANCY_BASE * (b.baseRadius / 200) * dt;
        b.vy += GRAVITY * dt;
        b.vx += (cx - b.x) * CENTER_STRENGTH_X * dt;
        b.vy += (cy - b.y) * CENTER_STRENGTH_Y * dt;

        const t = timeRef.current * 0.02;
        const seed = b.id.charCodeAt(0) * 1.3 + b.id.charCodeAt(b.id.length - 1);
        b.vx += Math.sin(t * 0.71 + seed) * Math.cos(t * 0.53 + seed * 0.6) * NOISE_STRENGTH * noiseScale * dt;
        b.vy += Math.cos(t * 0.63 + seed * 0.8) * Math.sin(t * 0.77 + seed) * NOISE_STRENGTH * noiseScale * dt;

        if (!drag && activeState && b.id !== activeId) {
          const dx = b.x - activeState.x;
          const dy = b.y - activeState.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < HOVER_INFLUENCE && dist > 1) {
            const f = (HOVER_REPULSION * 105) / (dist * dist);
            b.vx += (dx / dist) * f * dt;
            b.vy += (dy / dist) * f * dt;
          }
        }

        // 舞台边界柔和回弹 + 硬边界兜底
        const pad = b.baseRadius * 0.54;
        if (b.x < pad) b.vx += BOUNDARY_STIFFNESS * dt;
        if (b.x > containerWidth - pad) b.vx -= BOUNDARY_STIFFNESS * dt;
        if (b.y < pad) b.vy += BOUNDARY_STIFFNESS * dt;
        if (b.y > containerHeight - pad) b.vy -= BOUNDARY_STIFFNESS * dt;

        b.vx *= damping;
        b.vy *= damping;

        const cap = drag ? MAX_FLING_VELOCITY : MAX_VELOCITY;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > cap) {
          b.vx = (b.vx / spd) * cap;
          b.vy = (b.vy / spd) * cap;
        }

        b.x = Math.max(pad * 0.85, Math.min(containerWidth - pad * 0.85, b.x + b.vx * dt));
        b.y = Math.max(pad * 0.85, Math.min(containerHeight - pad * 0.85, b.y + b.vy * dt));
      });

      // ── 泡泡碰撞分离 ──
      const restitution = drag ? DRAG_COLLISION_RESTITUTION : COLLISION_RESTITUTION;
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i];
          const b = arr[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const minDist =
            ((a.baseRadius + b.baseRadius) / 2) *
              ((a.currentScale + b.currentScale) / 2) +
            8;

          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const dvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (dvn < 0) {
              const jImp = ((1 + restitution) * dvn) / 2;
              if (!drag || a.id !== drag.id) {
                a.vx += jImp * nx;
                a.vy += jImp * ny;
              }
              if (!drag || b.id !== drag.id) {
                b.vx -= jImp * nx;
                b.vy -= jImp * ny;
              }
              if (drag) idleFramesRef.current = 0;
            }
            const overlap = minDist - dist;
            if (drag && a.id === drag.id) {
              b.x += overlap * nx;
              b.y += overlap * ny;
            } else if (drag && b.id === drag.id) {
              a.x -= overlap * nx;
              a.y -= overlap * ny;
            } else {
              const correction = overlap * 0.5;
              a.x -= correction * nx;
              a.y -= correction * ny;
              b.x += correction * nx;
              b.y += correction * ny;
            }
          }
        }
      }

      arr.forEach((b) => {
        if (b.element) {
          b.element.style.transform = `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(${b.currentScale})`;
        }
      });

      frame++;
      if (frame % 3 === 0) {
        emitOverlay(arr);
      }

      animRef.current = requestAnimationFrame(loop);
    };

    loopFnRef.current = loop;
    animRef.current = requestAnimationFrame(loop);
    return () => {
      loopFnRef.current = null;
      cancelAnimationFrame(animRef.current);
    };
  }, [containerWidth, containerHeight]);

  return {
    registerCard,
    connections,
    particles,
    initialPositions,
    draggingId,
    jostleBubbles,
    getBubbleSnapshot,
    impulseFromPoint,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    consumeDragClick,
  } as const;
}
