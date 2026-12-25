import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { dayKey, pickForDay, secondsUntilNextDay, type MemeFile } from '@/lib/dailyGif';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const BUCKET = 'daily-gif';

let cached: { at: number; files: MemeFile[] } | null = null;
const LIST_TTL_MS = 60_000;

async function listMemes(): Promise<MemeFile[]> {
  if (cached && Date.now() - cached.at < LIST_TTL_MS) return cached.files;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage.from(BUCKET).list('', { limit: 200 });
  if (error) throw error;

  const files: MemeFile[] = (data ?? [])
    .filter((f) => f.id !== null && !f.name.startsWith('.'))
    .map((f) => ({
      name: f.name,
      url: supabase.storage.from(BUCKET).getPublicUrl(f.name).data.publicUrl,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  cached = { at: Date.now(), files };
  return files;
}

export async function GET() {
  try {
    const files = await listMemes();
    const date = dayKey();
    const meme = pickForDay(files);

    const maxAge = Math.min(secondsUntilNextDay(), 300);

    return NextResponse.json(
      {
        success: true,
        data: {
          date,
          total: files.length,
          file: meme?.name ?? null,
          src: meme?.url ?? null,
        },
      },
      {
        headers: {
          'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=600`,
        },
      }
    );
  } catch (error: any) {
    console.error('Daily GIF API Error:', error);
    return NextResponse.json({ success: false, error: '读取今日表情包失败' }, { status: 500 });
  }
}
