// Types of the shared Number Squad scripts (the global `MA`), for `npm run check`, which
// type-checks the games' JavaScript. Never loaded by a browser.
// Keep in step with settings.js, audio.js, effects.js, cast.js, ui.js (rewards.js, numbers.js,
// stories.js, adaptive.js, progress.js and game.js carry their own types in JSDoc, read from
// the files themselves).

declare namespace MA {
  interface Settings { sfx: boolean; }
  interface SettingsStore {
    KEY: string;
    get(): Settings;
    set(patch: Partial<Settings>): Settings;
    onChange(fn: (s: Settings) => void): () => void;
  }

  type SfxName =
    | "tap" | "correct" | "wrong" | "star" | "fanfare" | "unlock" | "streak" | "sparkle" | "pop"
    | "whoosh" | "ding" | "pow" | "powerUp";
  interface Audio {
    unlock(): void;
    sfx: { [name in SfxName]: (arg?: any) => void };
    setEnabled(on: boolean): void;
    readonly enabled: boolean;
  }

  type Mood = "idle" | "happy" | "cheer" | "oops" | "think";
  type CastId = "nova" | "echo" | "zoom" | "atlas";
  interface Character {
    el: HTMLElement;
    svg: SVGSVGElement;
    id: CastId;
    readonly mood: Mood;
    setMood(mood: Mood, ms?: number): void;
    setOutfit(things: object): void;
    destroy(): void;
  }
  interface Cast {
    create(id: CastId, opts?: { mood?: Mood; className?: string; tag?: string }): Character;
    dress(id: CastId, things: object, scope?: ParentNode): void;
    markup(id: CastId, opts?: { className?: string }): string;
  }

  interface Effects {
    speed: number;
    pow(target: Element | null, word?: string, opts?: { color?: string }): Promise<unknown>;
    POW_WORDS: string[];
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
  interface Controls { sfx: HTMLButtonElement; buttons: HTMLButtonElement[]; destroy(): void; }
  type Prize = import("./rewards.js").Prize;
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
  interface DialogButton { label: string; primary?: boolean; className?: string; run?: () => void; keepOpen?: boolean; }
  interface DialogOptions {
    title: string;
    body?: (Node | string)[];
    buttons?: DialogButton[];
    label?: string;
    className?: string;
    modal?: boolean;
    onClose?: () => void;
  }
  interface UI {
    h(tag: string, props?: object | null, ...children: any[]): HTMLElement;
    soundControls(opts?: { label?: string }): Controls;
    starsPill(opts?: { title?: string }): Pill;
    prizeButton(opts?: { label?: string }): PrizeButton;
    prizeBox<T extends Prize>(opts: PrizeBoxOptions<T>): { el: HTMLElement; close(): void; refresh(stars?: number): void; setNote(text: string): void };
    announcePrize(items: Prize[], button?: PrizeButton): void;
    toast(text: string, opts?: { icon?: string; ms?: number; className?: string }): HTMLElement;
    dialog(opts: DialogOptions): { el: HTMLElement; dialog: HTMLElement; close(): void };
  }
}

declare var MA: {
  settings: MA.SettingsStore;
  audio: MA.Audio;
  rewards: typeof import("./rewards.js");
  cast: MA.Cast;
  fx: MA.Effects;
  ui: MA.UI;
  numbers: typeof import("./numbers.js");
  stories: typeof import("./stories.js");
  adaptive: typeof import("./adaptive.js");
  progress: typeof import("./progress.js");
  game: typeof import("./game.js");
};

interface Window {
  /** set when a game has started (see the "too old" check in each game's index.html) */
  __numberSquadStarted?: boolean;
}
