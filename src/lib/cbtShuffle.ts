export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface LocalizedText {
  hi?: string;
  en?: string;
}

export interface SourceOption {
  canonicalKey: OptionKey;
  text: LocalizedText;
  imageUrl?: string;
  lockPosition?: boolean;
}

export interface CbtRenderedOption {
  displayIndex: number;
  displayLabel: OptionKey;
  canonicalKey: OptionKey;
  text: LocalizedText;
  imageUrl?: string;
}

export interface ShuffleOptionsConfig {
  shuffleOptions: boolean;
  randomSeed: string;
  questionId: string;
}

const OPTION_LABELS: readonly OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function nextRandom(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildRenderedOptions(
  options: readonly SourceOption[],
  shuffleConfig: ShuffleOptionsConfig
): CbtRenderedOption[] {
  if (!Array.isArray(options) || options.length === 0) {
    throw new Error('INVALID_OPTIONS: question must have at least one option');
  }
  if (options.length > OPTION_LABELS.length) {
    throw new Error(`INVALID_OPTIONS: maximum ${OPTION_LABELS.length} options allowed`);
  }

  const slots: Array<SourceOption | null> = new Array<SourceOption | null>(options.length).fill(null);
  const unlockedPool: SourceOption[] = [];

  for (let i = 0; i < options.length; i += 1) {
    const opt = options[i];
    if (opt.lockPosition === true) {
      slots[i] = opt;
    } else {
      unlockedPool.push(opt);
    }
  }

  if (options.length > 0 && unlockedPool.length > 1) {
    const rng = mulberry32(fnv1aHash(`${shuffleConfig.randomSeed}:${shuffleConfig.questionId}`));
    for (let i = unlockedPool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const temp = unlockedPool[i];
      unlockedPool[i] = unlockedPool[j];
      unlockedPool[j] = temp;
    }
  }

  let poolCursor = 0;
  for (let i = 0; i < slots.length; i += 1) {
    if (slots[i] === null) {
      if (!shuffleConfig.shuffleOptions) {
        slots[i] = options[i];
      } else {
        slots[i] = unlockedPool[poolCursor] ?? options[i];
        poolCursor += 1;
      }
    }
  }

  return slots.map((opt, index) => {
    const resolved = opt ?? options[index];
    const rendered: CbtRenderedOption = {
      displayIndex: index,
      displayLabel: OPTION_LABELS[index],
      canonicalKey: resolved.canonicalKey,
      text: resolved.text,
    };
    if (resolved.imageUrl !== undefined) {
      rendered.imageUrl = resolved.imageUrl;
    }
    return rendered;
  });
}
