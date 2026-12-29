import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Repeat, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type BakedBoilFrames,
  type TitleConfig,
} from '../lib/hatchedBoilText';
import {
  PART2_DING_START_SEC,
  PART2_DING_URL,
  PART2_VOICEOVER2_START_SEC,
  PART2_VOICEOVER2_URL,
  PART2_VOICEOVER3_START_SEC,
  PART2_VOICEOVER3_URL,
  PART2_VOICEOVER4_START_SEC,
  PART2_VOICEOVER4_URL,
  PART2_VOICEOVER_START_SEC,
  PART2_VOICEOVER_URL,
  drawPart2Frame,
  getPart2Cues,
  type Part2Assets,
  type Part2Config,
} from '../lib/part2Renderer';

interface Part2StageProps {
  bakedTitle: BakedBoilFrames;
  part1BakedTitle?: BakedBoilFrames;
  titleConfig: TitleConfig;
  part2Config: Part2Config;
  assets: Part2Assets;
  timeRef: React.MutableRefObject<number>;
  seekSignal: { time: number; nonce: number } | null;
  onTimelineTick: (t: number) => void;
}

function formatTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export function Part2Stage({
  bakedTitle,
  part1BakedTitle,
  titleConfig,
  part2Config,
  assets,
  timeRef,
  seekSignal,
  onTimelineTick,
}: Part2StageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audio2Ref = useRef<HTMLAudioElement | null>(null);
  const audio3Ref = useRef<HTMLAudioElement | null>(null);
  const audio4Ref = useRef<HTMLAudioElement | null>(null);
  const audio5Ref = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const isPlayingRef = useRef(isPlaying);
  const isLoopingRef = useRef(isLooping);
  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (audioRef.current) audioRef.current.muted = isMuted;
    if (audio2Ref.current) audio2Ref.current.muted = isMuted;
    if (audio3Ref.current) audio3Ref.current.muted = isMuted;
    if (audio4Ref.current) audio4Ref.current.muted = isMuted;
    if (audio5Ref.current) audio5Ref.current.muted = isMuted;
  }, [isMuted]);

  const syncSingleAudio = (
    audio: HTMLAudioElement | null,
    startSec: number,
    fallbackDur: number,
    t: number,
    shouldPlay: boolean,
  ) => {
    if (!audio) return;
    const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : fallbackDur;
    const audioTime = t - startSec;
    audio.muted = isMutedRef.current;
    if (audioTime < 0) {
      if (!audio.paused) audio.pause();
      if (audio.readyState >= 1 && !audio.seeking && Math.abs(audio.currentTime) > 0.05) {
        try {
          audio.currentTime = 0;
        } catch {
          // ignore before metadata loaded
        }
      }
      return;
    }
    if (audioTime >= dur) {
      if (!audio.paused) audio.pause();
      if (audio.readyState >= 1 && !audio.seeking) {
        try {
          audio.currentTime = dur;
        } catch {
          // ignore
        }
      }
      return;
    }
    if (audio.readyState >= 1 && !audio.seeking && Math.abs(audio.currentTime - audioTime) > 0.18) {
      try {
        audio.currentTime = Math.max(0, audioTime);
      } catch {
        // ignore before metadata loaded
      }
    }
    if (shouldPlay) {
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  };

  const syncAudioToTime = (t: number, shouldPlay: boolean) => {
    syncSingleAudio(audioRef.current, PART2_VOICEOVER_START_SEC, 13.35, t, shouldPlay);
    syncSingleAudio(audio2Ref.current, PART2_VOICEOVER2_START_SEC, 15.12, t, shouldPlay);
    syncSingleAudio(audio3Ref.current, PART2_VOICEOVER3_START_SEC, 24.15, t, shouldPlay);
    syncSingleAudio(audio4Ref.current, PART2_DING_START_SEC, 0.95, t, shouldPlay);
    syncSingleAudio(audio5Ref.current, PART2_VOICEOVER4_START_SEC, 16.82, t, shouldPlay);
  };

  useEffect(() => {
    if (!seekSignal) return;
    const clamped = Math.max(0, Math.min(part2Config.durationSec, seekSignal.time));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    onTimelineTick(clamped);
    syncAudioToTime(clamped, isPlayingRef.current);
  }, [onTimelineTick, part2Config.durationSec, seekSignal, timeRef]);

  useEffect(() => {
    const initCanvas = canvasRef.current;
    if (initCanvas) {
      // Guarantees any stale clip/transform state from HMR or an aborted frame is fully cleared
      initCanvas.width = CANVAS_WIDTH;
      initCanvas.height = CANVAS_HEIGHT;
      const initCtx = initCanvas.getContext('2d');
      if (initCtx) {
        try {
          drawPart2Frame(
            initCtx,
            bakedTitle,
            titleConfig,
            assets,
            part2Config,
            timeRef.current,
            part1BakedTitle,
          );
        } catch (err) {
          console.error('Part2 initial render error:', err);
        }
      }
    }

    let rafId = 0;
    let lastPerf = performance.now();
    let lastUi = 0;
    let lastAudioSync = 0;
    let lastAudio2Sync = 0;
    let lastAudio3Sync = 0;
    let lastAudio4Sync = 0;
    let lastAudio5Sync = 0;

    syncAudioToTime(timeRef.current, isPlayingRef.current);

    const resetAudio = (audio: HTMLAudioElement | null) => {
      if (!audio) return;
      if (!audio.paused) audio.pause();
      if (audio.readyState >= 1 && !audio.seeking) {
        try {
          audio.currentTime = 0;
        } catch {
          // ignore
        }
      }
    };

    const tickAudioTrack = (
      audio: HTMLAudioElement | null,
      startSec: number,
      fallbackDur: number,
      videoTime: number,
      now: number,
      lastSyncRef: number,
    ): number => {
      if (!audio || !isPlayingRef.current) return lastSyncRef;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : fallbackDur;
      const audioTime = videoTime - startSec;
      if (audioTime < 0 || audioTime >= dur) {
        if (!audio.paused) audio.pause();
        return lastSyncRef;
      }
      if (audio.paused) {
        if (audio.readyState >= 1 && !audio.seeking && Math.abs(audio.currentTime - audioTime) > 0.18) {
          try {
            audio.currentTime = audioTime;
          } catch {
            // ignore
          }
        }
        if (!isMutedRef.current) {
          audio.play().catch(() => {});
        }
        return lastSyncRef;
      }
      if (
        !audio.seeking &&
        audio.readyState >= 3 &&
        now - lastSyncRef > 2000 &&
        Math.abs(audio.currentTime - audioTime) > 0.6
      ) {
        try {
          audio.currentTime = audioTime;
        } catch {
          // ignore
        }
        return now;
      }
      return lastSyncRef;
    };

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      let t = timeRef.current;
      if (isPlayingRef.current) {
        t += dt;
        if (t >= part2Config.durationSec) {
          if (isLoopingRef.current) {
            t = 0;
            resetAudio(audioRef.current);
            resetAudio(audio2Ref.current);
            resetAudio(audio3Ref.current);
            resetAudio(audio4Ref.current);
            resetAudio(audio5Ref.current);
          } else {
            t = part2Config.durationSec;
            isPlayingRef.current = false;
            setIsPlaying(false);
            audioRef.current?.pause();
            audio2Ref.current?.pause();
            audio3Ref.current?.pause();
            audio4Ref.current?.pause();
            audio5Ref.current?.pause();
          }
        }
        timeRef.current = t;
      }

      if (now - lastUi > 55) {
        lastUi = now;
        setCurrentTime(t);
        onTimelineTick(t);
        lastAudioSync = tickAudioTrack(
          audioRef.current,
          PART2_VOICEOVER_START_SEC,
          13.35,
          t,
          now,
          lastAudioSync,
        );
        lastAudio2Sync = tickAudioTrack(
          audio2Ref.current,
          PART2_VOICEOVER2_START_SEC,
          15.12,
          t,
          now,
          lastAudio2Sync,
        );
        lastAudio3Sync = tickAudioTrack(
          audio3Ref.current,
          PART2_VOICEOVER3_START_SEC,
          24.15,
          t,
          now,
          lastAudio3Sync,
        );
        lastAudio4Sync = tickAudioTrack(
          audio4Ref.current,
          PART2_DING_START_SEC,
          0.95,
          t,
          now,
          lastAudio4Sync,
        );
        lastAudio5Sync = tickAudioTrack(
          audio5Ref.current,
          PART2_VOICEOVER4_START_SEC,
          16.82,
          t,
          now,
          lastAudio5Sync,
        );
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          try {
            drawPart2Frame(ctx, bakedTitle, titleConfig, assets, part2Config, t, part1BakedTitle);
          } catch (err) {
            console.error('Part2 render error:', err);
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      audioRef.current?.pause();
      audio2Ref.current?.pause();
      audio3Ref.current?.pause();
      audio4Ref.current?.pause();
      audio5Ref.current?.pause();
    };
  }, [assets, bakedTitle, onTimelineTick, part1BakedTitle, part2Config, timeRef, titleConfig]);

  const handleTogglePlay = () => {
    const nextPlaying = !isPlaying;
    let t = timeRef.current;
    if (nextPlaying && t >= part2Config.durationSec - 0.05) {
      t = 0;
      timeRef.current = 0;
      setCurrentTime(0);
      onTimelineTick(0);
    }
    setIsPlaying(nextPlaying);
    isPlayingRef.current = nextPlaying;
    syncAudioToTime(t, nextPlaying);
  };

  const handleReplay = () => {
    timeRef.current = 0;
    setCurrentTime(0);
    onTimelineTick(0);
    setIsPlaying(true);
    isPlayingRef.current = true;
    syncAudioToTime(0, true);
  };

  const handleScrub = (val: number) => {
    timeRef.current = val;
    setCurrentTime(val);
    onTimelineTick(val);
    syncAudioToTime(val, isPlayingRef.current);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    isMutedRef.current = next;
    if (audioRef.current) audioRef.current.muted = next;
    if (audio2Ref.current) audio2Ref.current.muted = next;
    if (audio3Ref.current) audio3Ref.current.muted = next;
    if (audio4Ref.current) audio4Ref.current.muted = next;
    if (audio5Ref.current) audio5Ref.current.muted = next;
    if (!next && isPlayingRef.current) {
      syncAudioToTime(timeRef.current, true);
    }
  };

  const cues = getPart2Cues(part2Config);
  const activeCueLabel = (() => {
    for (let i = cues.length - 1; i >= 0; i--) {
      if (currentTime >= cues[i].time) return cues[i].label;
    }
    return cues[0].label;
  })();

  return (
    <div className="flex flex-col items-center gap-4">
      <audio
        ref={audioRef}
        src={PART2_VOICEOVER_URL}
        preload="auto"
        muted={isMuted}
        className="hidden"
      />
      <audio
        ref={audio2Ref}
        src={PART2_VOICEOVER2_URL}
        preload="auto"
        muted={isMuted}
        className="hidden"
      />
      <audio
        ref={audio3Ref}
        src={PART2_VOICEOVER3_URL}
        preload="auto"
        muted={isMuted}
        className="hidden"
      />
      <audio
        ref={audio4Ref}
        src={PART2_DING_URL}
        preload="auto"
        muted={isMuted}
        className="hidden"
      />
      <audio
        ref={audio5Ref}
        src={PART2_VOICEOVER4_URL}
        preload="auto"
        muted={isMuted}
        className="hidden"
      />
      <div className="w-full max-w-[380px] sm:max-w-[400px] lg:max-w-[410px]">
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl bg-[#163A84] shadow-[0_8px_30px_rgba(15,23,42,0.14)] ring-1 ring-black/10">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            aria-label="第2段蓝图电路与工具区动画预览"
            className="block h-full w-full"
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-[#5E6573]">
          <span>{activeCueLabel}</span>
          <span className="font-mono tabular-nums">
            1080 × 1920 · {part2Config.durationSec.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Transport controls */}
      <div className="flex w-full max-w-[440px] items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? '暂停' : '播放'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E408A] text-white transition-colors hover:bg-[#17336F]"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="从头重播"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D7DCE5] bg-white text-[#2B3240] transition-colors hover:bg-[#F1F3F7]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <div className="flex flex-1 flex-col gap-1">
          <input
            type="range"
            min={0}
            max={part2Config.durationSec}
            step={0.05}
            value={Math.min(currentTime, part2Config.durationSec)}
            onChange={(e) => handleScrub(Number(e.target.value))}
            aria-label="第2段进度"
            className="studio-slider"
          />
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#5E6573]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(part2Config.durationSec)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? '开启配音' : '静音'}
          aria-pressed={!isMuted}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            !isMuted
              ? 'border-[#1E408A]/30 bg-[#1E408A]/8 text-[#1E408A]'
              : 'border-[#D7DCE5] bg-white text-[#5E6573] hover:bg-[#F1F3F7]'
          }`}
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setIsLooping((prev) => !prev)}
          aria-label="循环播放"
          aria-pressed={isLooping}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            isLooping
              ? 'border-[#1E408A]/30 bg-[#1E408A]/8 text-[#1E408A]'
              : 'border-[#D7DCE5] bg-white text-[#5E6573] hover:bg-[#F1F3F7]'
          }`}
        >
          <Repeat className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
