// Types of the shared Math Adventures scripts (the global `MA`), for games that type-check
// their JavaScript (e.g. Abacus Adventure's `npm run check`). Never loaded by a browser.
// Keep in step with settings.js, audio.js, speech.js, rewards.js, effects.js, cast.js, ui.js.

declare namespace MA {
  interface Settings { sfx: boolean; music: boolean; voice: boolean; voiceId: string | null; }
  interface SettingsStore {
    KEY: string;
    get(): Settings;
    set(patch: Partial<Settings>): Settings;
    adopt(old: Partial<Settings> | null | undefined): boolean;
    onChange(fn: (s: Settings) => void): () => void;
  }

  type SfxName =
    | "tap" | "correct" | "wrong" | "star" | "fanfare" | "unlock" | "streak" | "sparkle" | "pop" | "unpop"
    | "whoosh" | "ding" | "hop" | "bump" | "click" | "swap" | "swoosh" | "beadPop" | "slice" | "splash"
    | "boom" | "splat" | "bubble" | "pour" | "horn" | "laugh";
  interface Audio {
    unlock(): void;
    sfx: { [name in SfxName]: (arg?: any) => void };
    music(on: boolean): void;
    duck(on: boolean): void;
    readonly musicPlaying: boolean;
    readonly musicWanted: boolean;
  }

  interface Speech {
    say(text: string, opts?: { force?: boolean; raw?: boolean }): Promise<boolean>;
    stop(): void;
    speakable(text: string): string;
    onSpeaking(fn: (on: boolean) => void): () => void;
    onStatus(fn: (status: string) => void): () => void;
    readonly status: "checking" | "ok" | "no-voices" | "unsupported";
    readonly available: boolean;
    readonly enabled: boolean;
    readonly speaking: boolean;
    readonly lastText: string;
  }

  interface Prize { id: string; emoji: string; name: string; stars: number; slot?: string; at?: object; }
  interface Rewards {
    STARS: { perfect: number; helped: number; none: number };
    MILESTONES: readonly number[];
    starsFor(how?: { solved?: boolean; mistakes?: number; helped?: boolean }): number;
    starText(n: number): string;
    unlocked<T extends Prize>(items: T[], stars: number): T[];
    isUnlocked(item: Prize | undefined, stars: number): boolean;
    newlyUnlocked<T extends Prize>(items: T[], before: number, after: number): T[];
    nextPrize<T extends Prize>(items: T[], stars: number): T | null;
    progressTo<T extends Prize>(items: T[], stars: number): { next: T | null; from: number; to: number; have: number; left: number; fraction: number };
  }

  type Mood = "idle" | "happy" | "cheer" | "oops" | "think";
  type CastId = "bunny" | "bear" | "pi";
  interface Character {
    el: HTMLElement | SVGGElement;
    svg: SVGSVGElement;
    id: CastId;
    readonly mood: Mood;
    setMood(mood: Mood, ms?: number): void;
    talking(on: boolean): void;
    setOutfit(things: object): void;
    destroy(): void;
  }
  interface Cast {
    create(id: CastId, opts?: { mood?: Mood; className?: string; tag?: string }): Character & { el: HTMLElement };
    standing(id: CastId, opts?: { height?: number; mood?: Mood; className?: string }): Character & { el: SVGGElement };
    dress(id: CastId, things: object, scope?: ParentNode): void;
    markup(id: CastId, opts?: { className?: string }): string;
  }

  interface Effects {
    speed: number;
    confetti(opts?: { count?: number; emojis?: string[] }): void;
    sparkle(target: Element | null, opts?: { count?: number; chars?: string[] }): void;
    floatText(target: Element | null, text: string, opts?: { color?: string; size?: number }): Promise<unknown>;
    shake(el: Element | null): Promise<unknown>;
    bounce(el: Element | null): Promise<unknown>;
    banner(text: string, opts?: { color?: string }): Promise<unknown>;
    starsTo(from: Element | { x: number; y: number } | null, to: Element | null, count?: number): Promise<unknown>;
  }

  interface Pill { el: HTMLElement; count: HTMLElement; readonly value: number; set(n: number, opts?: { bump?: boolean }): void; }
  interface PrizeButton { el: HTMLButtonElement; readonly hasNew: boolean; setNew(on: boolean): void; wiggle(): void; }
  interface Controls { voice: HTMLButtonElement; music: HTMLButtonElement; sfx: HTMLButtonElement; buttons: HTMLButtonElement[]; destroy(): void; }
  interface PrizeBoxOptions<T extends Prize> {
    title: string;
    hero?: Element | null;
    items: T[];
    stars: number;
    isOn?: (item: T) => boolean;
    onPick?: (item: T) => void;
    onLocked?: (item: T) => void;
    words?: { on?: string; open?: string; note?: string };
    doneLabel?: string;
    onClose?: () => void;
  }
  interface UI {
    h(tag: string, props?: object | null, ...children: any[]): HTMLElement;
    soundControls(opts?: { voiceLabel?: string; problemLabel?: string; onVoiceProblem?: () => void }): Controls;
    starsPill(opts?: { title?: string }): Pill;
    prizeButton(opts?: { label?: string }): PrizeButton;
    prizeBox<T extends Prize & { preview?: (open: boolean) => Element }>(opts: PrizeBoxOptions<T>): { el: HTMLElement; close(): void; refresh(stars?: number): void; setNote(text: string): void };
    announcePrize(items: Prize[], button?: PrizeButton): void;
    toast(text: string, opts?: { icon?: string; ms?: number; className?: string }): HTMLElement;
    dialog(opts: object): { el: HTMLElement; dialog: HTMLElement; close(): void };
    voiceHelp(): { el: HTMLElement; dialog: HTMLElement; close(): void };
  }
}

declare var MA: {
  settings: MA.SettingsStore;
  audio: MA.Audio;
  speech: MA.Speech;
  rewards: MA.Rewards;
  cast: MA.Cast;
  fx: MA.Effects;
  ui: MA.UI;
};
