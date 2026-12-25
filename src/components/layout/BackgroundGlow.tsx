export default function BackgroundGlow() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
      {/* 柔和流动极光色块 */}
      <div className="absolute -top-[18%] -right-[8%] w-[62vw] h-[62vw] max-w-[760px] max-h-[760px] rounded-full bg-sky-300/25 dark:bg-indigo-600/20 blur-[110px] animate-aurora-1" />
      <div className="absolute top-[25%] -left-[12%] w-[52vw] h-[52vw] max-w-[640px] max-h-[640px] rounded-full bg-indigo-200/25 dark:bg-sky-700/18 blur-[110px] animate-aurora-2" />
      <div className="absolute -bottom-[15%] right-[12%] w-[45vw] h-[45vw] max-w-[540px] max-h-[540px] rounded-full bg-amber-200/20 dark:bg-purple-800/18 blur-[110px] animate-aurora-3" />

      {/* 空间点阵底纹（横向覆盖更饱满，两侧不再显得空洞） */}
      <div
        className="absolute inset-0 opacity-[0.38] dark:opacity-[0.2]"
        style={{
          backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.45) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 96% 85% at 50% 42%, #000 45%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 96% 85% at 50% 42%, #000 45%, transparent 100%)',
        }}
      />

      {/* 极细微 SVG 胶片噪点层：消除大面积渐变色带，赋予磨砂琉璃真实触感 */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.022] dark:opacity-[0.035] mix-blend-overlay">
        <filter id="hyakuya-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#hyakuya-grain)" />
      </svg>
    </div>
  );
}
