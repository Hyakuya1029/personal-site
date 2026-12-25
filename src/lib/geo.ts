/*
 * 客户端真实 IP 提取与零第三方泄露的地理位置解析。
 *
 * 安全背景（修复 cf-connecting-ip 伪造漏洞）：
 *   攻击者若绕过 Cloudflare 直接请求 *.vercel.app 并伪造 cf-connecting-ip 请求头，
 *   Vercel 不会剥离该自定义头。如果无条件采信 cf-connecting-ip，限流与属地都会被 100% 伪造。
 *
 *   Vercel 边缘网关保证 x-vercel-forwarded-for / x-real-ip 是连接 Vercel 的真实 TCP 对端 IP（不可伪造）。
 *   因此：只有当连接 Vercel 的对端 IP 确实属于 Cloudflare 官方回源网段时，才采信 Cloudflare 注入的
 *   cf-connecting-ip 与 cf-ipcountry；否则直接使用 Vercel 边缘层的真实连接 IP 与地理位置头。
 *
 * 隐私与性能改进：
 *   不再使用明文 http://ip-api.com 把访客真实 IP 发给第三方，直接利用 Cloudflare / Vercel
 *   边缘节点注入的地理位置头完成零延迟本地解析（0ms、无超时拖死风险、无隐私外泄）。
 */

// Cloudflare 官方公布的全球回源 IPv4 CIDR（https://www.cloudflare.com/ips-v4）
const CF_IPV4_RAW: ReadonlyArray<readonly [string, number]> = [
  ['173.245.48.0', 20],
  ['103.21.244.0', 22],
  ['103.22.200.0', 22],
  ['103.31.4.0', 22],
  ['141.101.64.0', 18],
  ['108.162.192.0', 18],
  ['190.93.240.0', 20],
  ['188.114.96.0', 20],
  ['197.234.240.0', 22],
  ['198.41.128.0', 17],
  ['162.158.0.0', 15],
  ['104.16.0.0', 13],
  ['104.24.0.0', 14],
  ['172.64.0.0', 13],
  ['131.0.72.0', 22],
];

const CF_IPV4_CIDRS: Array<[number, number]> = CF_IPV4_RAW.map(([ip, bits]) => [
  ipv4ToInt(ip),
  bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0,
]);

// Cloudflare 官方公布的全球回源 IPv6 前缀（https://www.cloudflare.com/ips-v6）
const CF_IPV6_PREFIXES = [
  '2400:cb00:',
  '2606:4700:',
  '2803:f800:',
  '2405:b500:',
  '2405:8100:',
  '2a06:98c0:',
  '2c0f:f248:',
];

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.');
  if (parts.length !== 4) return -1;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return -1;
    const n = Number(part);
    if (n < 0 || n > 255) return -1;
    num = ((num << 8) | n) >>> 0;
  }
  return num;
}

function isCloudflarePeer(ip: string): boolean {
  if (!ip) return false;
  const clean = ip.trim().toLowerCase().replace(/^::ffff:/, '');
  if (clean.includes(':')) {
    return CF_IPV6_PREFIXES.some((prefix) => clean.startsWith(prefix));
  }
  const intVal = ipv4ToInt(clean);
  if (intVal < 0) return false;
  return CF_IPV4_CIDRS.some(([net, mask]) => (intVal & mask) >>> 0 === (net & mask) >>> 0);
}

function firstIp(headerValue: string | null): string {
  if (!headerValue) return '';
  return headerValue.split(',')[0].trim();
}

export function getClientIP(request: Request): string {
  // Vercel 边缘层不可伪造的连接对端 IP
  const vercelPeerIp =
    firstIp(request.headers.get('x-vercel-forwarded-for')) ||
    firstIp(request.headers.get('x-real-ip'));

  // 仅当对端确认为 Cloudflare 回源节点时，才信任 cf-connecting-ip
  if (vercelPeerIp && isCloudflarePeer(vercelPeerIp)) {
    const cfIp = firstIp(request.headers.get('cf-connecting-ip'));
    if (cfIp) return cfIp;
  }

  if (vercelPeerIp) return vercelPeerIp;

  // 本地开发环境（无 Vercel 网关头）回退
  if (process.env.NODE_ENV === 'development') {
    return firstIp(request.headers.get('x-forwarded-for')) || '127.0.0.1';
  }

  return 'unknown';
}

// 中国省级行政区 ISO 3166-2 代码映射（兼容字母码、数字码与常见英文名）
const CN_REGION_MAP: Record<string, string> = {
  BJ: '北京', '11': '北京', BEIJING: '北京',
  TJ: '天津', '12': '天津', TIANJIN: '天津',
  HE: '河北', '13': '河北', HEBEI: '河北',
  SX: '山西', '14': '山西', SHANXI: '山西',
  NM: '内蒙古', '15': '内蒙古', 'INNER MONGOLIA': '内蒙古', NEIMENGGU: '内蒙古',
  LN: '辽宁', '21': '辽宁', LIAONING: '辽宁',
  JL: '吉林', '22': '吉林', JILIN: '吉林',
  HL: '黑龙江', '23': '黑龙江', HEILONGJIANG: '黑龙江',
  SH: '上海', '31': '上海', SHANGHAI: '上海',
  JS: '江苏', '32': '江苏', JIANGSU: '江苏',
  ZJ: '浙江', '33': '浙江', ZHEJIANG: '浙江',
  AH: '安徽', '34': '安徽', ANHUI: '安徽',
  FJ: '福建', '35': '福建', FUJIAN: '福建',
  JX: '江西', '36': '江西', JIANGXI: '江西',
  SD: '山东', '37': '山东', SHANDONG: '山东',
  HA: '河南', '41': '河南', HENAN: '河南',
  HB: '湖北', '42': '湖北', HUBEI: '湖北',
  HN: '湖南', '43': '湖南', HUNAN: '湖南',
  GD: '广东', '44': '广东', GUANGDONG: '广东',
  GX: '广西', '45': '广西', GUANGXI: '广西',
  HI: '海南', '46': '海南', HAINAN: '海南',
  CQ: '重庆', '50': '重庆', CHONGQING: '重庆',
  SC: '四川', '51': '四川', SICHUAN: '四川',
  GZ: '贵州', '52': '贵州', GUIZHOU: '贵州',
  YN: '云南', '53': '云南', YUNNAN: '云南',
  XZ: '西藏', '54': '西藏', TIBET: '西藏', XIZANG: '西藏',
  SN: '陕西', '61': '陕西', SHAANXI: '陕西',
  GS: '甘肃', '62': '甘肃', GANSU: '甘肃',
  QH: '青海', '63': '青海', QINGHAI: '青海',
  NX: '宁夏', '64': '宁夏', NINGXIA: '宁夏',
  XJ: '新疆', '65': '新疆', XINJIANG: '新疆',
  TW: '台湾', '71': '台湾', TAIWAN: '台湾',
  HK: '香港', '91': '香港', 'HONG KONG': '香港',
  MO: '澳门', '92': '澳门', MACAO: '澳门', MACAU: '澳门',
};

const regionDisplayNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames !== 'undefined'
    ? new Intl.DisplayNames(['zh-CN'], { type: 'region' })
    : null;

function decodeHeaderText(raw: string | null): string {
  if (!raw) return '';
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

function resolveCountryName(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!upper || upper === 'XX' || upper === 'T1') return '未知';
  if (upper === 'CN') return '中国';
  if (upper === 'HK') return '香港';
  if (upper === 'MO') return '澳门';
  if (upper === 'TW') return '台湾';
  try {
    return regionDisplayNames?.of(upper) || upper;
  } catch {
    return upper;
  }
}

function resolveRegionName(countryCode: string, rawRegion: string): string {
  const cleaned = rawRegion.trim();
  if (!cleaned) return '未知';
  if (countryCode.toUpperCase() === 'CN') {
    const key = cleaned.toUpperCase().replace(/\s+(PROVINCE|SHI|SHENG|AUTONOMOUS REGION|ZIZHIQU)$/i, '');
    return CN_REGION_MAP[key] || cleaned;
  }
  return cleaned;
}

export function getGeoFromRequest(request: Request): { country: string; region: string } {
  if (process.env.NODE_ENV === 'development') {
    return { country: '本地开发', region: '测试环境' };
  }

  const vercelPeerIp =
    firstIp(request.headers.get('x-vercel-forwarded-for')) ||
    firstIp(request.headers.get('x-real-ip'));

  // 走 Cloudflare 橙云代理时，优先读 Cloudflare 注入的访客地理位置头
  // （在 Cloudflare 开启 Managed Transforms -> Add visitor location headers 后还会自动附带 cf-region）
  if (vercelPeerIp && isCloudflarePeer(vercelPeerIp)) {
    const cfCountry = decodeHeaderText(request.headers.get('cf-ipcountry'));
    const cfRegion =
      decodeHeaderText(request.headers.get('cf-region')) ||
      decodeHeaderText(request.headers.get('cf-ipcity'));
    if (cfCountry) {
      return {
        country: resolveCountryName(cfCountry),
        region: resolveRegionName(cfCountry, cfRegion),
      };
    }
  }

  // 直连 Vercel（Cloudflare 灰云仅 DNS）时，直接读 Vercel 边缘地理位置头
  const vercelCountry = decodeHeaderText(request.headers.get('x-vercel-ip-country'));
  const vercelRegion =
    decodeHeaderText(request.headers.get('x-vercel-ip-country-region')) ||
    decodeHeaderText(request.headers.get('x-vercel-ip-city'));

  if (vercelCountry) {
    return {
      country: resolveCountryName(vercelCountry),
      region: resolveRegionName(vercelCountry, vercelRegion),
    };
  }

  return { country: '未知', region: '未知' };
}
