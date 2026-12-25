'use client';

import {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import { useApiData } from '@/hooks/useApiData';

export interface Song {
  title: string;
  artist: string;
  audio_url: string;
}

interface MusicContextValue {
  songs: Song[];
  index: number;
  playing: boolean;
  active: boolean;
  muted: boolean;
  toggle: () => void;
  prev: () => void;
  next: () => void;
  stop: () => void;
  toggleMute: () => void;
  song: Song | null;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be inside MusicProvider');
  return ctx;
}

const EMPTY_SONGS: Song[] = [];

export default function MusicProvider({ children }: { children: ReactNode }) {
  // 歌单统一由全局 Provider 拉取，从任意子页面进入都能直接播放音乐
  const { data } = useApiData<Song[]>('/api/music', 300_000);
  const songs = data ?? EMPTY_SONGS;

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(false);
  const [muted, setMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const endedHandlerRef = useRef<(() => void) | null>(null);
  const mutedRef = useRef(false);

  const cleanupAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (endedHandlerRef.current) {
      audio.removeEventListener('ended', endedHandlerRef.current);
      endedHandlerRef.current = null;
    }
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audioRef.current = null;
  }, []);

  const stop = useCallback(() => {
    cleanupAudio();
    setPlaying(false);
    setActive(false);
  }, [cleanupAudio]);

  const playIndex = useCallback(
    (i: number, list: Song[]) => {
      if (list.length === 0 || !list[i]) return;
      cleanupAudio();

      const audio = new Audio(list[i].audio_url);
      audio.muted = mutedRef.current;

      const onEnded = () => {
        const nextIdx = (i + 1) % list.length;
        setIndex(nextIdx);
        playIndex(nextIdx, list);
      };
      endedHandlerRef.current = onEnded;
      audio.addEventListener('ended', onEnded);

      audioRef.current = audio;
      setActive(true);
      setPlaying(true);

      audio.play().catch(() => {
        setPlaying(false);
      });
    },
    [cleanupAudio]
  );

  const toggle = useCallback(() => {
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    if (songs.length === 0) return;
    if (audioRef.current) {
      setActive(true);
      setPlaying(true);
      audioRef.current.play().catch(() => setPlaying(false));
      return;
    }
    playIndex(index, songs);
  }, [playing, songs, index, playIndex]);

  const prev = useCallback(() => {
    if (songs.length < 2) return;
    const i = (index - 1 + songs.length) % songs.length;
    setIndex(i);
    if (playing || active) playIndex(i, songs);
  }, [songs, index, playing, active, playIndex]);

  const next = useCallback(() => {
    if (songs.length < 2) return;
    const i = (index + 1) % songs.length;
    setIndex(i);
    if (playing || active) playIndex(i, songs);
  }, [songs, index, playing, active, playIndex]);

  const toggleMute = useCallback(() => {
    setMuted((prevMuted) => {
      const nextMuted = !prevMuted;
      mutedRef.current = nextMuted;
      if (audioRef.current) audioRef.current.muted = nextMuted;
      return nextMuted;
    });
  }, []);

  useEffect(() => {
    return () => cleanupAudio();
  }, [cleanupAudio]);

  return (
    <MusicContext.Provider
      value={{
        songs,
        index,
        playing,
        active,
        muted,
        toggle,
        prev,
        next,
        stop,
        toggleMute,
        song: songs[index] ?? null,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}
