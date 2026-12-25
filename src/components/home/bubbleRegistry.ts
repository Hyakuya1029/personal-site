import type { ComponentType } from 'react';
import AboutBubble from './AboutBubble';
import CalendarBubble from './CalendarBubble';
import ClockBubble from './ClockBubble';
import BulletinBubble from './BulletinBubble';
import VinylBubble from './VinylBubble';

/*
 * 首屏泡泡卡片注册表（5 颗功能纯粹、视觉协调的泡泡）。
 * 移动端采用 1 宽卡 + 2×2 方卡排布，无任何单数留白。
 */
export interface BubbleWidgetDef {
  id: string;
  size: number;
  color: string;
  mobileSpan?: string;
  Component: ComponentType<{ isHovered?: boolean }>;
}

export const BUBBLE_WIDGETS: BubbleWidgetDef[] = [
  { id: 'about', size: 218, color: '#6366f1', mobileSpan: 'col-span-2 min-h-[120px]', Component: AboutBubble },
  { id: 'calendar', size: 196, color: '#f59e0b', mobileSpan: 'col-span-1 aspect-square', Component: CalendarBubble },
  { id: 'clock', size: 168, color: '#06b6d4', mobileSpan: 'col-span-1 aspect-square', Component: ClockBubble },
  { id: 'vinyl', size: 180, color: '#f97316', mobileSpan: 'col-span-1 aspect-square', Component: VinylBubble },
  { id: 'bulletin', size: 174, color: '#f43f5e', mobileSpan: 'col-span-1 aspect-square', Component: BulletinBubble },
];

export const BUBBLE_COLORS: Record<string, string> = Object.fromEntries(
  BUBBLE_WIDGETS.map((b) => [b.id, b.color])
);
