/*
 * 统一日期与相对时间工具。
 *
 * 兼容带时区（timestamptz）与无时区（timestamp，默认按 UTC 补 Z）字符串，
 * 确保全球任意时区访客看到的时间一致。
 */

export function parseDbTimestamp(value: string | Date): Date {
  if (value instanceof Date) return value;
  if (!value) return new Date(NaN);

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  if (hasTimezone || !value.includes('T')) return new Date(value);

  return new Date(`${value}Z`);
}

export function formatRelativeTime(value: string | Date, useDateFallback = false): string {
  const target = parseDbTimestamp(value);
  if (Number.isNaN(target.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - target.getTime();
  const mins = Math.floor(diffMs / 60_000);

  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;

  const nowDate = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDate = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const days = Math.floor((nowDate - targetDate) / 86_400_000);

  if (days < 30) return `${Math.max(1, days)} 天前`;

  if (useDateFallback) {
    return `${target.getMonth() + 1}月${target.getDate()}日`;
  }
  return `${Math.floor(days / 30)} 个月前`;
}

export function formatShanghaiDateTime(dateStr: string): string {
  const date = parseDbTimestamp(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return (
    date.toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      second: '2-digit',
    }) + ' (UTC+8)'
  );
}

export function formatShanghaiDate(dateStr: string): string {
  const date = parseDbTimestamp(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}
