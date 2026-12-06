export type WarmthTone = 'archival' | 'natural' | 'golden';
export type AtmospherePreset = 'golden_dusk' | 'candlelight' | 'morning_mist';
export type FontStylePreset = 'serif' | 'editorial';
export type MediaKind = 'image' | 'video';
export type MemoryRole = 'remembered' | 'living' | 'combined';

export interface MemorySlot {
  id: string;
  slotNumber: number;
  role: MemoryRole;
  label: string;
  caption: string;
  dateLabel: string;
  mediaUrl: string;
  mediaType: MediaKind;
  warmthTone: WarmthTone;
  isCustom: boolean;
}

export interface TemplateConfig {
  templateVersion: string;
  templateName: string;
  title: string;
  subtitle: string;
  names: string;
  dates: string;
  endingHeading: string;
  personalMessage: string;
  closingSignoff: string;
  atmosphere: AtmospherePreset;
  fontStyle: FontStylePreset;
  musicVolume: number;
  sfxVolume: number;
  slots: MemorySlot[];
}

export const TIMELINE_DURATIONS = {
  INTRO_START: 0,
  INTRO_END: 10,      // 10-second introduction
  STORY_START: 10,
  STORY_END: 30,      // 20-second emotional story
  ENDING_START: 30,
  ENDING_END: 60,     // 30-second ending sequence
  TOTAL: 60,
} as const;

export type SequenceStage = 'intro' | 'story' | 'ending';

export function getStageAtTime(time: number): SequenceStage {
  if (time < TIMELINE_DURATIONS.INTRO_END) return 'intro';
  if (time < TIMELINE_DURATIONS.STORY_END) return 'story';
  return 'ending';
}

export function getActiveStorySlotIndex(time: number): number {
  if (time < 10) return 0;
  if (time < 16.6) return 1;
  if (time < 23.3) return 2;
  return 3;
}

export const DEFAULT_TEMPLATE_CONFIG: TemplateConfig = {
  templateVersion: '1.0',
  templateName: 'Forever Light · 9:16 Memory Tribute',
  title: 'Forever in Our Hearts',
  subtitle: 'A quiet tribute across generations',
  names: 'Arthur Bennett & Loved Ones',
  dates: '1942 – 2024  ·  Always With Us',
  endingHeading: 'Love That Never Fades',
  personalMessage:
    'Though time and distance gently turn the page, your kindness, laughter, and steady warmth remain woven into every chapter we live today.',
  closingSignoff: 'Held close across every generation',
  atmosphere: 'golden_dusk',
  fontStyle: 'serif',
  musicVolume: 0.4,
  sfxVolume: 0.28,
  slots: [
    {
      id: 'slot-intro',
      slotNumber: 1,
      role: 'remembered',
      label: 'In Loving Remembrance',
      caption: 'Your gentle wisdom shaped our home and every quiet morning.',
      dateLabel: 'Arthur · 1942 – 2024',
      mediaUrl: '/src/assets/images/memory_elder_portrait_1796525133527.jpg',
      mediaType: 'image',
      warmthTone: 'archival',
      isCustom: false,
    },
    {
      id: 'slot-living',
      slotNumber: 2,
      role: 'living',
      label: 'Carried Forward',
      caption: 'In our smiles and embraces, your warmth continues to shine.',
      dateLabel: 'Clara & Hannah · Today',
      mediaUrl: '/src/assets/images/memory_living_embrace_1796525135322.jpg',
      mediaType: 'image',
      warmthTone: 'natural',
      isCustom: false,
    },
    {
      id: 'slot-generations',
      slotNumber: 3,
      role: 'combined',
      label: 'Three Generations',
      caption: 'Every shared afternoon on the porch keeps our story alive.',
      dateLabel: 'Summer Gathering · Family Archive',
      mediaUrl: '/src/assets/images/memory_generations_porch_1796525134580.jpg',
      mediaType: 'image',
      warmthTone: 'golden',
      isCustom: false,
    },
    {
      id: 'slot-ending',
      slotNumber: 4,
      role: 'combined',
      label: 'Walking Together Always',
      caption: 'Side by side in memory, gratitude, and peaceful grace.',
      dateLabel: 'Autumn Memories · Forever',
      mediaUrl: '/src/assets/images/memory_autumn_walk_1796525134995.jpg',
      mediaType: 'image',
      warmthTone: 'golden',
      isCustom: false,
    },
  ],
};
