/**
 * Read-aloud for every game, with the browser's built-in speech synthesis (Web Speech API:
 * no audio files, nothing online). Children who can't read yet can play on their own.
 *
 *   MA.speech.say('Start on 4 🚩 and hop 3 to the right →')   // -> "Start on 4 and hop 3 to the right"
 *   MA.speech.stop()
 *   MA.speech.onSpeaking(fn)    fn(true/false): make a character's mouth move
 *
 * The browser does not ship voices itself: it uses what the operating system offers
 * (Windows/macOS voices, Google voices in Chrome, "Natural" voices in Edge,
 * speech-dispatcher on Linux). So we:
 *   - pick a natural-sounding voice when one exists, otherwise RESPECT THE SYSTEM
 *     DEFAULT (e.g. the speech-dispatcher voice you hear with `spd-say`);
 *   - never pitch-shift (it makes every voice sound more robotic);
 *   - let grown-ups choose a voice (MA.settings.voiceId, shared by all games);
 *   - detect browsers with no voices at all and report it (status) instead of failing silently.
 * The text is always on screen too, so every game works without speech.
 *
 * Follows MA.settings (voice on/off, voiceId) by itself, lowers the music while talking
 * (MA.audio.duck) and stops when the page is hidden or left.
 * Plain browser script: adds MA.speech to the global MA namespace; loadable with require()
 * (the pure parts: speakable, scoreVoice, rankVoices, chooseVoice).
 */
(function (root) {
  'use strict';

  /** Settings value meaning "don't choose a voice: let the system default speak". */
  const SYSTEM = '__system__';
  const RATE = 0.95; // a touch slower than normal for young listeners

  // ---------- what to say (pure: unit-tested) ----------

  // Emoji, matched by Unicode property where the browser knows it (older browsers get a
  // rougher pattern instead of failing to load this file).
  let EMOJI;
  try { EMOJI = new RegExp('\\p{Extended_Pictographic}|\\uFE0F|\\u200D|[\\u{1F3FB}-\\u{1F3FF}]', 'gu'); }
  catch { EMOJI = /[\u2190-\u21FF\u2300-\u27BF\u2B00-\u2BFF\uFE0F\u200D]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g; }

  /** Screen text -> words a voice reads well: no emoji or arrows, maths signs as words. */
  function speakable(text) {
    return String(text == null ? '' : text)
      .replace(EMOJI, '')
      .replace(/[→←⬅➡⬆⬇↩↪]/g, '')
      .replace(/\*/g, '')
      .replace(/\s*·\s*/g, ', ')
      .replace(/(^|[\s(])\+(\d)/g, '$1plus $2')                      // "+20" -> "plus 20"
      .replace(/(^|[\s(])[−-](\d)/g, '$1minus $2')                   // "−1"  -> "minus 1"
      .replace(/\s\+\s/g, ' plus ')
      .replace(/\s[−-]\s/g, ' minus ')
      .replace(/\s=\s/g, ' equals ')
      .replace(/(^|\s)\?(?=\s*(plus|minus|equals|[.,!]|$))/g, '$1what')   // a lone "?" in a sum
      .replace(/\s+([,.!?:])/g, '$1')
      .replace(/([,.!?:]){2,}/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  // ---------- voice ranking (pure: unit-tested) ----------

  const isEnglish = (lang) => /^en([-_]|$)/i.test(lang || '');
  // Joke voices on macOS: never use them for narration.
  const NOVELTY = /\b(bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox)\b/i;
  // Old robotic macOS voices.
  const OLD_MAC = /\b(albert|fred|junior|kathy|ralph)\b/i;
  // Modern neural / high-quality voices (Edge "Natural", Apple "Premium"/"Enhanced"...).
  const NATURAL = /natural|neural|premium|enhanced|siri|wavenet/i;

  /** Score one voice (higher = better), or null if it can't read English. */
  function scoreVoice(v) {
    if (!v || !isEnglish(v.lang)) return null;
    let score = 0;
    if (NATURAL.test(v.name)) score += 100;
    if (/^google\b/i.test(v.name)) score += 60;
    if (v.default) score += 40; // the user's/system's choice
    if (/espeak|festival|pico|flite/i.test(v.name)) score -= 20;
    if (OLD_MAC.test(v.name)) score -= 50;
    if (NOVELTY.test(v.name)) score -= 300;
    if (/^en[-_]us/i.test(v.lang)) score += 6;
    else if (/^en[-_]gb/i.test(v.lang)) score += 5;
    else score += 3;
    return score;
  }

  /** English voices, best first: [{ voice, score }] */
  function rankVoices(voices) {
    return (voices || [])
      .map((voice, i) => ({ voice, score: scoreVoice(voice), i }))
      .filter((x) => x.score !== null && x.score > -100)
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map(({ voice, score }) => ({ voice, score }));
  }

  const idOf = (v) => v.voiceURI || v.name;

  /**
   * Decide how to speak. Returns { voice, lang, mode }:
   *   mode 'chosen'  - the grown-up picked this voice
   *   mode 'best'    - a clearly good voice (natural / Google / the English system default)
   *   mode 'system'  - nothing clearly better: don't force a voice, the system default speaks
   */
  function chooseVoice(voices, preferredId) {
    const list = voices || [];
    if (preferredId === SYSTEM) return { voice: null, lang: null, mode: 'system' };
    if (preferredId) {
      const v = list.find((x) => idOf(x) === preferredId);
      if (v) return { voice: v, lang: v.lang, mode: 'chosen' };
    }
    const ranked = rankVoices(list);
    const best = ranked[0];
    if (best && best.score >= 40) return { voice: best.voice, lang: best.voice.lang, mode: 'best' };
    const sysDefault = list.find((v) => v.default);
    if (sysDefault && !isEnglish(sysDefault.lang) && best) {
      // the system voice speaks another language: use the best English one instead
      return { voice: best.voice, lang: best.voice.lang, mode: 'best' };
    }
    return { voice: null, lang: null, mode: 'system' };
  }

  const pure = { SYSTEM, speakable, scoreVoice, rankVoices, chooseVoice };
  if (typeof module === 'object' && module.exports) {
    module.exports = pure;
    return;
  }

  // ---------- browser glue ----------

  const MA = (root.MA = root.MA || {});
  const synth = root.speechSynthesis || null;
  let enabled = true;
  let preferredId = null;
  let choice = { voice: null, lang: null, mode: 'system' };
  let status = synth && root.SpeechSynthesisUtterance ? 'checking' : 'unsupported';
  const listeners = new Set();
  const statusListeners = new Set();
  let speaking = false;
  let currentId = 0;
  let lastText = '';
  let lastUtterance = null;

  function getVoices() {
    try {
      return synth ? synth.getVoices() || [] : [];
    } catch {
      return [];
    }
  }

  function setStatus(next) {
    if (next === status) return;
    status = next;
    statusListeners.forEach((fn) => fn(status));
  }

  function refresh() {
    const voices = getVoices();
    choice = chooseVoice(voices, preferredId);
    if (voices.length) setStatus('ok');
    statusListeners.forEach((fn) => fn(status)); // voice list may have changed
  }

  if (synth) {
    refresh();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh);
    // Some browsers never fire "voiceschanged": poll for a few seconds, then conclude.
    let polls = 0;
    const poll = setInterval(() => {
      polls++;
      if (getVoices().length) {
        refresh();
        clearInterval(poll);
      } else if (polls >= 8) {
        clearInterval(poll);
        if (status === 'checking') setStatus('no-voices');
      }
    }, 400);
  }

  function setSpeaking(on) {
    if (speaking === on) return;
    speaking = on;
    if (MA.audio) MA.audio.duck(on);
    listeners.forEach((fn) => fn(on));
  }

  function stop() {
    currentId++;
    if (synth) {
      try { synth.cancel(); } catch { /* ignore */ }
    }
    setSpeaking(false);
  }

  /** Browsers refuse speech before the first tap on the page. */
  function allowedYet() {
    const nav = root.navigator;
    return !(nav && nav.userActivation && !nav.userActivation.hasBeenActive);
  }

  /**
   * Say `text` now, cutting off whatever was being said. Resolves true if it was spoken,
   * false if read-aloud is off or unavailable, or it failed. `raw`: the text is already
   * words (skip speakable()). `force`: speak even when read-aloud is off (the Test button).
   */
  function say(text, { force = false, raw = false } = {}) {
    const words = raw ? String(text || '').trim() : speakable(text);
    const wasBusy = !!synth && (synth.speaking || synth.pending);
    stop();
    if ((!enabled && !force) || !synth || !words || !root.SpeechSynthesisUtterance || !allowedYet()) return Promise.resolve(false);
    const id = currentId;
    lastText = words;
    return new Promise((resolve) => {
      let u;
      try {
        u = new root.SpeechSynthesisUtterance(words);
      } catch {
        resolve(false);
        return;
      }
      if (choice.voice) u.voice = choice.voice;
      if (choice.lang) u.lang = choice.lang;
      u.rate = RATE;
      u.pitch = 1; // no pitch shifting: it makes voices sound mechanical
      lastUtterance = u;
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        if (id === currentId) setSpeaking(false);
        resolve(ok);
      };
      u.onstart = () => {
        if (id === currentId) setSpeaking(true);
        setStatus('ok');
      };
      u.onend = () => finish(true);
      u.onerror = (e) => {
        // An engine with no voices at all (e.g. Chromium on Linux without speech-dispatcher)
        if (e && /synthesis-(unavailable|failed)|voice-unavailable/.test(e.error || '') && !getVoices().length) {
          setStatus('no-voices');
        }
        finish(false);
      };
      // Chrome sometimes ignores speak() called right after cancel(): wait a moment.
      const go = () => {
        if (id !== currentId) { finish(false); return; }
        try {
          synth.speak(u);
        } catch {
          finish(false);
        }
      };
      if (wasBusy) setTimeout(go, 80);
      else go();
      // Safety net: some engines never fire onend.
      setTimeout(() => finish(false), 1500 + words.length * 120);
    });
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!enabled) stop();
  }

  /** Grown-ups' choice: a voice id, SYSTEM, or null for automatic. */
  function setPreferredVoice(id) {
    preferredId = id || null;
    choice = chooseVoice(getVoices(), preferredId);
  }

  /** Options for a voice picker. */
  function voiceOptions() {
    const voices = getVoices();
    const auto = chooseVoice(voices, null);
    const autoLabel = auto.voice ? auto.voice.name : 'system default voice';
    return [
      { id: '', label: `Automatic (${autoLabel})` },
      { id: SYSTEM, label: 'System default voice' },
      ...rankVoices(voices).map(({ voice }) => ({
        id: idOf(voice),
        label: `${voice.name} (${voice.lang})${voice.default ? ', system default' : ''}${voice.localService === false ? ', online' : ''}`,
      })),
    ];
  }

  // Follow the shared settings.
  if (MA.settings) {
    const s = MA.settings.get();
    enabled = s.voice;
    setPreferredVoice(s.voiceId);
    MA.settings.onChange((next) => {
      setEnabled(next.voice);
      setPreferredVoice(next.voiceId);
    });
  }

  // Some tablets only allow speech that starts from a tap: "speak" silence on the first one.
  if (synth && root.document && root.document.addEventListener) {
    const first = () => {
      root.document.removeEventListener('pointerdown', first, true);
      root.document.removeEventListener('keydown', first, true);
      if (speaking || synth.speaking || synth.pending) return;
      try { synth.speak(new root.SpeechSynthesisUtterance('')); } catch { /* ignore */ }
    };
    root.document.addEventListener('pointerdown', first, true);
    root.document.addEventListener('keydown', first, true);
  }

  // Never keep talking over another tab, or after leaving the page.
  if (root.addEventListener) root.addEventListener('pagehide', stop);
  if (root.document && root.document.addEventListener) {
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) stop(); });
  }

  MA.speech = {
    ...pure,
    say,
    stop,
    setEnabled,
    setPreferredVoice,
    voiceOptions,
    /** Say a sample sentence even if read-aloud is switched off (for a Test button). */
    test(sample = 'Hello! Let\'s play with numbers!') {
      return say(sample, { force: true });
    },
    onSpeaking(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    onStatus(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn); },
    /** 'checking' | 'ok' | 'no-voices' | 'unsupported' */
    get status() { return status; },
    get available() { return !!synth && !!root.SpeechSynthesisUtterance; },
    get enabled() { return enabled; },
    get speaking() { return speaking; },
    /** How the next sentence will be spoken: { voice, lang, mode } */
    get choice() { return choice; },
    /** Last text / utterance sent to the speech engine (for tests). */
    get lastText() { return lastText; },
    get lastUtterance() { return lastUtterance; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
