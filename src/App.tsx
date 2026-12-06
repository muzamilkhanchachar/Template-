import { useCallback, useEffect, useRef, useState } from 'react';
import { MemoryAudioEngine } from './audio/memoryAudioEngine';
import { BottomControlDock, DockTab } from './components/BottomControlDock';
import { VerticalOverlayPreview } from './components/VerticalOverlayPreview';
import {
  MemoryStageController,
  StageViewMode,
} from './three/MemoryStageController';
import {
  DEFAULT_TEMPLATE_CONFIG,
  TemplateConfig,
  TIMELINE_DURATIONS,
} from './types/template';

const STORAGE_KEY = 'forever_light_memory_template_v1';

function loadSavedTemplate(): TemplateConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TEMPLATE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TemplateConfig>;
    if (!parsed || !Array.isArray(parsed.slots) || parsed.slots.length !== 4) {
      return DEFAULT_TEMPLATE_CONFIG;
    }
    return {
      ...DEFAULT_TEMPLATE_CONFIG,
      ...parsed,
      slots: parsed.slots.map((s, idx) => ({
        ...DEFAULT_TEMPLATE_CONFIG.slots[idx],
        ...s,
        // Guard against stale blob: URLs from a prior session
        mediaUrl:
          typeof s.mediaUrl === 'string' && s.mediaUrl.startsWith('blob:')
            ? DEFAULT_TEMPLATE_CONFIG.slots[idx].mediaUrl
            : s.mediaUrl || DEFAULT_TEMPLATE_CONFIG.slots[idx].mediaUrl,
      })),
    };
  } catch {
    return DEFAULT_TEMPLATE_CONFIG;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<MemoryStageController | null>(null);
  const audioRef = useRef<MemoryAudioEngine | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [config, setConfig] = useState<TemplateConfig>(loadSavedTemplate);
  const [currentTime, setCurrentTime] = useState<number>(2.4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<StageViewMode>('portrait_9_16');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<DockTab>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportSeconds, setExportSeconds] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportUrl, setLastExportUrl] = useState<string | null>(null);

  const timeRef = useRef<number>(currentTime);
  const playingRef = useRef<boolean>(isPlaying);
  timeRef.current = currentTime;
  playingRef.current = isPlaying;

  // Initialize Three.js WebGL Stage & Web Audio Engine once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const audio = new MemoryAudioEngine();
    audio.setMusicVolume(config.musicVolume);
    audio.setSfxVolume(config.sfxVolume);
    audioRef.current = audio;

    const stage = new MemoryStageController(mountEl, config, (lost) => {
      setContextLost(lost);
    });
    stage.setTimelineTime(timeRef.current);
    stageRef.current = stage;

    return () => {
      exportAbortRef.current?.abort();
      stage.dispose();
      audio.dispose();
      stageRef.current = null;
      audioRef.current = null;
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync template config updates to 3D stage, audio, and localStorage
  useEffect(() => {
    stageRef.current?.updateFromConfig(config);
    audioRef.current?.setMusicVolume(config.musicVolume);
    audioRef.current?.setSfxVolume(config.sfxVolume);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota overflow for large embedded custom images
    }
  }, [config]);

  useEffect(() => {
    stageRef.current?.setViewMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  // Master 60-second timeline playback loop
  useEffect(() => {
    if (!isPlaying || isExporting) return;

    let rafId = 0;
    let lastMs = performance.now();

    const step = () => {
      const now = performance.now();
      const dt = Math.min((now - lastMs) / 1000, 0.1);
      lastMs = now;

      let next = timeRef.current + dt;
      if (next >= TIMELINE_DURATIONS.TOTAL) {
        next = TIMELINE_DURATIONS.TOTAL;
        timeRef.current = next;
        setCurrentTime(next);
        stageRef.current?.setTimelineTime(next);
        stageRef.current?.setPlaybackState(false, next);
        audioRef.current?.setPlaying(false, next);
        setIsPlaying(false);
        return;
      }

      timeRef.current = next;
      setCurrentTime(next);
      stageRef.current?.setTimelineTime(next);
      audioRef.current?.update(next);

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isExporting]);

  const handleTogglePlay = useCallback(() => {
    if (isExporting) return;
    setIsPlaying((prev) => {
      const nextPlaying = !prev;
      let startAt = timeRef.current;
      if (nextPlaying && startAt >= TIMELINE_DURATIONS.TOTAL - 0.1) {
        startAt = 0;
        timeRef.current = 0;
        setCurrentTime(0);
      }
      stageRef.current?.setPlaybackState(nextPlaying, startAt);
      audioRef.current?.setPlaying(nextPlaying, startAt);
      return nextPlaying;
    });
  }, [isExporting]);

  const handleRestart = useCallback(() => {
    if (isExporting) return;
    timeRef.current = 0;
    setCurrentTime(0);
    stageRef.current?.setTimelineTime(0);
    stageRef.current?.setPlaybackState(true, 0);
    audioRef.current?.onSeek(0);
    audioRef.current?.setPlaying(true, 0);
    setIsPlaying(true);
  }, [isExporting]);

  const handleSeek = useCallback(
    (time: number) => {
      if (isExporting) return;
      const clamped = Math.max(0, Math.min(TIMELINE_DURATIONS.TOTAL, time));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      stageRef.current?.setTimelineTime(clamped);
      audioRef.current?.onSeek(clamped);
    },
    [isExporting],
  );

  // Keyboard shortcuts (Space = Play/Pause, H = Hide/Show Dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const handleReplaceSlotMedia = useCallback((slotIndex: number, file: File) => {
    const isVideo = file.type.startsWith('video/');
    if (!isVideo && file.size <= 3_500_000) {
      // Embed image as Data URL so exported JSON templates stay self-contained
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const dataUrl = reader.result;
        setConfig((prev) => ({
          ...prev,
          slots: prev.slots.map((s, idx) =>
            idx === slotIndex
              ? { ...s, mediaUrl: dataUrl, mediaType: 'image', isCustom: true }
              : s,
          ),
        }));
      };
      reader.readAsDataURL(file);
    } else {
      const blobUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(blobUrl);
      setConfig((prev) => ({
        ...prev,
        slots: prev.slots.map((s, idx) =>
          idx === slotIndex
            ? {
                ...s,
                mediaUrl: blobUrl,
                mediaType: isVideo ? 'video' : 'image',
                isCustom: true,
              }
            : s,
        ),
      }));
    }
  }, []);

  const handleStartExport = useCallback(async () => {
    const stage = stageRef.current;
    const audio = audioRef.current;
    if (!stage || !audio || isExporting) return;

    setExportError(null);
    setViewMode('portrait_9_16');
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress(0);
    setExportSeconds(0);

    const abortController = new AbortController();
    exportAbortRef.current = abortController;

    // Start Web Audio timeline from 0 so exported stream carries full soundtrack
    audio.onSeek(0);
    audio.setPlaying(true, 0);
    stage.setPlaybackState(true, 0);
    const audioStream = audio.getExportAudioStream();

    try {
      const blob = await stage.exportVerticalVideo({
        config,
        audioStream,
        abortSignal: abortController.signal,
        onProgress: (p, sec) => {
          setExportProgress(p);
          setExportSeconds(sec);
        },
        onFrameTime: (sec) => {
          timeRef.current = sec;
          setCurrentTime(sec);
          audio.update(sec);
        },
      });

      const url = URL.createObjectURL(blob);
      objectUrlsRef.current.push(url);
      setLastExportUrl(url);

      const link = document.createElement('a');
      link.href = url;
      link.download = 'forever-light-9x16-1080p.webm';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setExportError(
          'Video export could not complete in this browser environment. Try again or save the reusable JSON template.',
        );
      }
    } finally {
      audio.setPlaying(false, 0);
      stage.setPlaybackState(false, 0);
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  }, [config, isExporting]);

  const handleCancelExport = useCallback(() => {
    exportAbortRef.current?.abort();
  }, []);

  const handleSaveTemplateJson = useCallback(() => {
    const payload = JSON.stringify(config, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'forever-light-memory-template.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [config]);

  const handleImportTemplateJson = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const parsed = JSON.parse(reader.result) as Partial<TemplateConfig>;
        if (!parsed || !Array.isArray(parsed.slots) || parsed.slots.length !== 4) {
          setExportError('Selected file is not a valid Forever Light template.');
          return;
        }
        setExportError(null);
        setConfig({
          ...DEFAULT_TEMPLATE_CONFIG,
          ...parsed,
          slots: parsed.slots.map((s, idx) => ({
            ...DEFAULT_TEMPLATE_CONFIG.slots[idx],
            ...s,
          })),
        });
      } catch {
        setExportError('Could not read template JSON file.');
      }
    };
    reader.readAsText(file);
  }, []);

  const handleResetDefault = useCallback(() => {
    setExportError(null);
    setConfig(DEFAULT_TEMPLATE_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#120f0d]">
      {/* Dedicated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* 9:16 Safe-Frame Preview & Cinematic Typography Overlay */}
      <VerticalOverlayPreview
        config={config}
        currentTime={currentTime}
        viewMode={viewMode}
        isExporting={isExporting}
        exportProgress={exportProgress}
        exportSeconds={exportSeconds}
        contextLost={contextLost}
      />

      {/* Collapsible Bottom Control Dock */}
      <BottomControlDock
        config={config}
        currentTime={currentTime}
        isPlaying={isPlaying}
        isMuted={isMuted}
        viewMode={viewMode}
        isCollapsed={isCollapsed}
        activeTab={activeTab}
        isExporting={isExporting}
        exportError={exportError}
        lastExportUrl={lastExportUrl}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onSelectTab={setActiveTab}
        onTogglePlay={handleTogglePlay}
        onRestart={handleRestart}
        onSeek={handleSeek}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        onChangeViewMode={(mode) => {
          setViewMode(mode);
          if (mode === 'orbit_3d') {
            setIsPlaying(false);
            stageRef.current?.setPlaybackState(false, timeRef.current);
            audioRef.current?.setPlaying(false, timeRef.current);
          }
        }}
        onUpdateConfig={setConfig}
        onReplaceSlotMedia={handleReplaceSlotMedia}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        onSaveTemplateJson={handleSaveTemplateJson}
        onImportTemplateJson={handleImportTemplateJson}
        onResetDefault={handleResetDefault}
      />
    </main>
  );
}
