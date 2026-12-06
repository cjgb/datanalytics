/**
 * The mission screen, the same in every Number Squad game: a game's page is this screen with
 * the game's own problems, hero, picture and words.
 *
 * The child picks where to start (the game's index.html has the briefing); after that the
 * game's engine (its src/adaptive.js) picks every problem for the child's skills, with more
 * or less help, and the meter shows how far they've come, up to the top rank, Legend. Stars
 * win hero gear (its src/rewards.js).
 *
 * A problem: read the story, then type the answer or pick it from the choices. A wrong answer
 * gets feedback about the likely mistake (the game's diagnose); after two, "Show me" explains
 * the answer (no stars). Help by stage: guided, hints (💡, for a star), on my own: what each
 * stage shows is up to the game.
 *
 *   MA.game.start({ hero: "nova", heroName: "Nova", N, P, A, R, PR, ...hooks })
 *
 * builds the mission screen into <main> (after the game's start screen) and runs it. The
 * hooks (see GameConfig) say what is particular to a game: what the hero says, the picture,
 * the choices, how a typed answer is read and checked, the working under the story…
 * Grown-ups: open a game's index.html?debug to see the skills and each problem's difficulty.
 *
 * Needs the other shared scripts (settings, audio, rewards, effects, cast, ui) and the game's
 * own scripts to be loaded first. Plain browser script: adds MA.game to the global MA namespace
 * (loadable with require() too, for the tests to read the markup).
 */
/** @typedef {import("./stories.js").Part} Part */
/** @typedef {Part[] | string} Line  one paragraph of what the hero says */
/** @typedef {import("./numbers.js").Unit} Unit */
/** @typedef {import("./adaptive.js").How} How */
/** @typedef {import("./adaptive.js").Current<any>} Current */
/** @typedef {import("./adaptive.js").Progress<any>} Progress */
/**
 * One of the answers to pick from.
 * @typedef {object} Choice
 * @property {Line} label            what the button says
 * @property {string} [noun]         after it, small: what it counts ("boxes"), as shown
 * @property {Record<string, string>} data  the button's data-… attributes (tests find the choices by them)
 * @property {unknown} value         the answer it gives (for feedback on a wrong one)
 * @property {boolean} right
 */
/**
 * The moment a picture is drawn (see GameConfig.picture):
 *   "start"   the problem is put on screen (in its saved state: the hint may have been used)
 *   "hint"    💡 was pressed
 *   "solved"  the right answer was given (`visible`: whether a picture is on screen)
 *   "shown"   👀 Show me (or a wrong yes / no)
 * @typedef {"start" | "hint" | "solved" | "shown"} Stage
 */
/**
 * What the game tells the mission screen. `Pb` is the game's problem, `H` what its hintsFor()
 * returns for a stage of help.
 * @template Pb, H
 * @typedef {object} GameConfig
 * @property {MA.CastId} hero        the game's hero, from the shared cast
 * @property {string} heroName       "Nova"
 * @property {string} legend         the Legend dialog: what the top level of this game is
 * @property {string} [rankColor]    the colour of the rank-up banner
 * @property {{ hintLabel?: string, placeholder?: string, answerNoun?: boolean }} [page]
 *   the 💡 button's words, the answer box's placeholder, and whether the word after the box
 *   says what the answer counts ("[ 5 ] boxes", small) rather than a unit ("km")
 * @property {{ format(n: number, unit: Unit): string, formatBare(n: number, unit: Unit): string, parseAnswer(text: string, unit: Unit): import("./numbers.js").Parsed }} N
 * @property {{ FAMILIES: readonly { id: string, base: number, icon: string, name: string, about: string }[],
 *   familyById(id: string): { id: string, base: number, icon: string, name: string, about: string } | undefined,
 *   makeProblem(spec: any): Pb, hintsFor(support: number): H & { detailed: boolean },
 *   diagnose(p: NoInfer<Pb>, value: any, o: { detailed: boolean }): { id: string, why: Line },
 *   difficultyParts(p: NoInfer<Pb>): Record<string, number> }} P
 * @property {Engine} A
 * @property {{ ITEMS: import("./rewards.js").Prize[], newlyUnlocked(before: number, after: number): import("./rewards.js").Prize[],
 *   wearNew(o: import("./rewards.js").Outfit, won: import("./rewards.js").Prize[], stars: number): import("./rewards.js").Outfit,
 *   toggle(o: import("./rewards.js").Outfit, id: string, stars: number): import("./rewards.js").Outfit,
 *   things(o: import("./rewards.js").Outfit): Record<string, object> }} R
 * @property {{ STORAGE_KEY: string, starsFor(how: How): number,
 *   load(storage: Storage | undefined, P: any, R: any): Progress, save(storage: Storage | undefined, p: Progress): void }} PR
 *
 * @property {(p: Pb, c: Current, h: H) => Line[]} intro
 *   what the hero says when the problem is put on screen (after "New level!", before "Try again")
 * @property {(p: Pb, h: H) => Choice[] | null} choices   the answers to pick from, or null: type it
 * @property {(h: H) => boolean} hintButton     whether this stage of help has the 💡 button
 * @property {(p: Pb, stage: Stage, o: { visible: boolean, c: Current, h: H }) => string | null} picture
 *   the picture under the story (SVG markup), or null for none
 * @property {(p: Pb) => Line[]} hint           what the hero says on 💡
 * @property {(p: Pb) => Line[]} showMe         how the hero explains the answer (👀 Show me)
 * @property {(p: Pb) => Part[]} complete       in "Mission complete! … ⭐⭐": the answer, if said
 * @property {(p: Pb, shown: boolean) => Part[]} working  the line under the story, once solved or shown
 * @property {(p: Pb) => Unit} [unit]           the answer's unit (default: p.unit)
 * @property {(p: Pb) => string} [unitAfter]    the word after the answer box, if any (default: none)
 * @property {(f: { icon: string, name: string, about: string }) => Line} [newLevel]  "New level: …!"
 * @property {(p: Pb) => boolean} [wordChoices]  the choices are words (yes / no), not numbers
 * @property {(parsed: import("./numbers.js").Parsed, p: Pb) => { value: unknown } | { wrong: unknown } | null} [read]
 *   a typed answer: a value to check, a mistake (not checked), or null: not an answer, a nudge
 *   (default: numbers are values; anything else, a decimal included, is a nudge)
 * @property {{ money?: Line, number?: Line }} [nudges]  how to write an amount of money, a number
 * @property {(p: Pb, value: unknown) => boolean} [isRight]  (default: value === p.answer)
 * @property {(p: Pb) => string | null} [tidy]  the right answer, as the box shows it once solved
 *   (default: the answer, written out; null: leave what the child typed)
 * @property {(p: Pb) => boolean} [endsOnWrong]  a wrong answer ends the problem (yes / no: the other
 *   choice is no choice), explained at once
 * @property {Record<string, (p: Pb) => boolean>} [tagClasses]  classes for the level tag
 * @property {(skills: Record<string, number>) => string} debugSkills  ?debug: "skills: adding 40.0 · …"
 * @property {(p: Pb) => string} debugProblem  ?debug: the problem, for grown-ups
 */
/**
 * The game's engine (made by adaptive.js), as far as the screen needs it.
 * @typedef {object} Engine
 * @property {readonly import("./adaptive.js").Start[]} STARTS
 * @property {readonly { icon: string, name: string }[]} SUPPORT
 * @property {(progress: Progress, startId: string, P: any) => void} startAt
 * @property {(progress: Progress, P: any) => Current} currentProblem
 * @property {(progress: Progress, how: How, P: any, starsFor: (how: How) => number) =>
 *   { stars: number, reached: string[], rankUp: { name: string, icon: string } | null, legend: boolean }} record
 * @property {(skill: number, families: readonly { base: number }[]) => number} meterPosition
 * @property {(position: number) => { name: string, icon: string }} rankAt
 */

(function () {
  "use strict";

  /** @param {string} s */
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch] || ch);

  /**
   * The mission screen's markup (inserted at the end of <main>, after the start screen).
   * @param {{ hero: string, page?: { hintLabel?: string, placeholder?: string, answerNoun?: boolean } }} game
   */
  function markup(game) {
    const page = game.page || {};
    return `
<section id="play" class="play" aria-label="Mission" hidden>
  <div class="meter-row">
    <div id="rank" class="rank" title="Your hero rank"></div>
    <div id="meter" class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Your level">
      <div class="meter-track"><div class="meter-fill"></div></div>
      <div class="meter-marks"></div>
    </div>
    <div id="level" class="level-name"></div>
  </div>

  <div class="stage">
    <div class="hero-col">
      <span id="hero" class="hero-char" data-cast="${esc(game.hero)}"></span>
    </div>
    <div class="main-col">
      <div class="host">
        <div id="bubble" class="bubble" role="status" aria-live="polite"></div>
      </div>

      <article id="mission" class="mission panel" aria-labelledby="missionTitle">
        <header class="mission-head">
          <h2 id="missionTitle" class="caption mission-title">Mission</h2>
          <span id="missionTag" class="mission-tag"></span>
        </header>
        <div id="story" class="story"></div>
        <div id="bar" class="bar-wrap" hidden></div>
        <p id="working" class="working" hidden></p>
      </article>

      <div class="answer-row">
        <form id="answerForm" class="answer-form" autocomplete="off">
          <label for="answer" class="sr-only">Your answer</label>
          <span id="unitBefore" class="unit unit-before" hidden>€</span>
          <input id="answer" class="answer-input" type="text" inputmode="decimal" spellcheck="false" placeholder="${esc(page.placeholder || "?")}">
          <span id="unitAfter" class="unit unit-after${page.answerNoun ? " unit-noun" : ""}" hidden></span>
          <button id="check" class="btn btn-primary btn-big" type="submit">Check ✔</button>
        </form>
        <div id="choices" class="choices" role="group" aria-label="Pick the answer" hidden></div>
        <div class="helps">
          <button id="hintBtn" class="btn btn-secondary btn-small" type="button">${esc(page.hintLabel || "💡 Hint (costs a ⭐)")}</button>
          <button id="showBtn" class="btn btn-plain btn-small" type="button" hidden>👀 Show me</button>
          <button id="next" class="btn btn-go btn-big btn-next" type="button" hidden>Next mission ▶</button>
        </div>
      </div>
    </div>
  </div>
  <pre id="debug" class="debug" hidden></pre>
</section>
`;
  }

  /**
   * Build the mission screen and run the game.
   * @template Pb, H
   * @param {GameConfig<Pb, H>} game
   */
  function start(game) {
    const { N, P, A, R, PR } = game;
    const sound = MA.audio.sfx;
    const fx = MA.fx;

    // the hooks a game may leave out
    const unitOf = game.unit || ((/** @type {Pb} */ p) => /** @type {{ unit: Unit }} */ (/** @type {unknown} */ (p)).unit);
    const answerOf = (/** @type {Pb} */ p) => /** @type {{ answer: number }} */ (/** @type {unknown} */ (p)).answer;
    const familyOf = (/** @type {Pb} */ p) => /** @type {{ family: string }} */ (/** @type {unknown} */ (p)).family;
    const isRight = game.isRight || ((/** @type {Pb} */ p, /** @type {unknown} */ v) => v === answerOf(p));
    const read = game.read || ((/** @type {import("./numbers.js").Parsed} */ parsed) => (parsed.ok ? { value: parsed.value } : null));
    const tidy = game.tidy || ((/** @type {Pb} */ p) => {
      const unit = unitOf(p);
      return N.formatBare(answerOf(p), unit === "km" ? "count" : unit).replace("€", "");
    });
    const newLevel = game.newLevel || ((/** @type {{ icon: string, name: string, about: string }} */ f) => [`New level: ${f.icon} ${f.name}! `, f.about, "."]);
    /** @type {Line} */
    const nudgeMoney = (game.nudges && game.nudges.money) || ["Type the answer as an amount of money, like ", { n: 1250, unit: "money" }, "."];
    /** @type {Line} */
    const nudgeNumber = (game.nudges && game.nudges.number) || "Type your answer as a number, like 245.";

    /** @template {HTMLElement} [T=HTMLElement] @param {string} id @returns {T} */
    function el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error("#" + id + " missing from page");
      return /** @type {T} */ (node);
    }

    // the mission screen, after the game's start screen
    /** @type {HTMLElement} */ (document.querySelector("main")).insertAdjacentHTML("beforeend", markup(game));

    /** localStorage can throw on access (e.g. some sandboxed file:// contexts). */
    function getStorage() {
      try { return window.localStorage; } catch { return undefined; }
    }

    const storage = getStorage();
    const store = PR.load(storage, P, R);
    const debug = new URLSearchParams(window.location.search).has("debug");
    const save = () => PR.save(storage, store);

    // ---- the top bar: ⭐, 🎁, 🔔 (shared pieces), 🏁 -------------------------------------------
    const starsPill = MA.ui.starsPill({ title: "Stars collected" });
    starsPill.el.id = "stars";
    const prizeBtn = MA.ui.prizeButton({ label: `${game.heroName}'s hero gear` });
    prizeBtn.el.id = "gearBtn";
    const controls = MA.ui.soundControls();
    controls.sfx.id = "sound";
    el("topbarRight").prepend(starsPill.el, prizeBtn.el, ...controls.buttons);

    // ---- the hero (the shared cast) -----------------------------------------------------------
    const heroes = [...document.querySelectorAll("[data-cast]")].map((slot) => {
      const s = /** @type {HTMLElement} */ (slot);
      const mood = /** @type {MA.Mood} */ (s.dataset.mood || "idle");
      const c = MA.cast.create(/** @type {MA.CastId} */ (s.dataset.cast), { mood });
      s.appendChild(c.el);
      return c;
    });
    const hero = /** @type {MA.Character} */ (heroes.find((c) => c.el.closest("#hero")));

    // ---- the problem on screen -------------------------------------------------------------
    /** @type {Pb | null} */
    let problem = null;
    let finished = false;   // solved, or the answer was shown
    let streak = 0;         // right first time in a row
    /** @type {Choice[]} */
    let choices = [];       // the answers to pick from, if any

    const current = () => /** @type {Current} */ (store.current);
    const hints = () => P.hintsFor(current().support);
    const stars = () => store.stars;
    const prob = () => /** @type {Pb} */ (problem);
    const playing = () => !el("play").hidden;

    // ---- words and numbers on screen -----------------------------------------------------------

    /** Parts (text and number tokens) as page nodes; numbers in bold. @param {Line} parts */
    function nodes(parts) {
      const list = typeof parts === "string" ? [parts] : parts;
      return list.map((p) => {
        if (typeof p === "string") return document.createTextNode(p);
        const b = document.createElement("b");
        b.className = "num";
        b.textContent = N.format(p.n, p.unit);
        return b;
      });
    }

    /**
     * What the hero says (the speech bubble). `tone`: "good" or "oops" colours the bubble.
     * @param {Line[]} lines @param {"good" | "oops" | null} [tone]
     */
    function say(lines, tone = null) {
      const b = el("bubble");
      b.replaceChildren(...lines.filter((l) => l && l.length).map((l) => {
        const p = document.createElement("p");
        p.append(...nodes(l));
        return p;
      }));
      b.classList.toggle("is-good", tone === "good");
      b.classList.toggle("is-oops", tone === "oops");
      b.classList.remove("bubble-pop");
      void b.offsetWidth;
      b.classList.add("bubble-pop");
    }

    // ---- the start screen -------------------------------------------------------------------

    function showStart(canResume = false) {
      el("play").hidden = true;
      el("start").hidden = false;
      el("resume").hidden = !canResume;
      const box = el("starts");
      box.replaceChildren(...A.STARTS.map((s) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `start-card start-${s.id}`;
        b.dataset.start = s.id;
        b.innerHTML = `<span class="start-icon" aria-hidden="true">${s.icon}</span>`
          + `<span class="start-name">${s.name}</span><span class="start-example">${s.example}</span>`;
        b.addEventListener("click", () => {
          sound.tap();
          A.startAt(store, s.id, P);
          save();
          showPlay();
        });
        return b;
      }));
      /** @type {HTMLElement | null} */ (box.querySelector("button"))?.focus({ preventScroll: true });
    }

    // ---- the missions -------------------------------------------------------------------------

    function showPlay() {
      el("start").hidden = true;
      el("play").hidden = false;
      const c = A.currentProblem(store, P);
      save();
      problem = P.makeProblem(c.spec);
      finished = false;
      renderProblem();
      renderMeter();
      renderDebug();
    }

    /** Draw the problem on screen, in its saved state (wrong tries, hint used). */
    function renderProblem() {
      const p = prob();
      const c = current();
      const h = hints();
      const fam = /** @type {{ icon: string, name: string, about: string }} */ (P.familyById(familyOf(p)));

      el("missionTitle").textContent = `Mission ${store.seq}`;
      el("missionTag").textContent = `${fam.icon} ${fam.name}`;
      el("missionTag").classList.toggle("is-new", !!c.firstOfFamily);
      for (const [cls, on] of Object.entries(game.tagClasses || {})) el("missionTag").classList.toggle(cls, on(p));
      const story = el("story");
      const text = document.createElement("p");
      text.className = "story-text";
      const st = /** @type {{ story: { sentences: Part[][], question: Part[] } }} */ (/** @type {unknown} */ (p)).story;
      st.sentences.forEach((s, i) => {
        if (i > 0) text.append(" ");
        text.append(...nodes(s));
      });
      const q = document.createElement("p");
      q.className = "question";
      q.append(...nodes(st.question));
      story.replaceChildren(text, q);

      el("working").hidden = true;
      el("next").hidden = true;
      el("mission").classList.remove("is-solved", "is-shown");

      // the picture: from the start, after 💡, or not at all
      renderPicture("start", c);

      // the answer: picked from the choices, or typed
      const list = game.choices(p, h);
      choices = list || [];
      const typed = !list;
      const form = el("answerForm");
      const input = /** @type {HTMLInputElement} */ (el("answer"));
      input.value = "";
      input.disabled = false;
      input.classList.remove("is-wrong", "is-right");
      // the box says what the answer is: € in front of money, a unit or what it counts after it
      const after = game.unitAfter ? game.unitAfter(p) : "";
      el("unitBefore").hidden = unitOf(p) !== "money";
      el("unitAfter").hidden = !after;
      el("unitAfter").textContent = after;
      form.hidden = !typed;
      /** @type {HTMLButtonElement} */ (el("check")).disabled = false;
      renderChoices(typed ? null : p);

      const hintBtn = /** @type {HTMLButtonElement} */ (el("hintBtn"));
      hintBtn.hidden = !game.hintButton(h);
      hintBtn.disabled = c.helped;
      el("showBtn").hidden = c.tries < 2;

      // what the hero says
      /** @type {Line[]} */
      const lines = [];
      if (c.firstOfFamily) lines.push(newLevel(fam));
      lines.push(...game.intro(p, c, h));
      if (c.tries >= 2) lines.push("Try again, or press 👀 Show me.");
      say(lines);
      hero.setMood(c.firstOfFamily ? "cheer" : "idle", 1600);

      if (typed) setTimeout(() => { if (!input.disabled && playing()) input.focus({ preventScroll: true }); }, 30);
    }

    /**
     * The picture under the story, at a stage (see GameConfig.picture), for the problem on
     * screen and how it went (`c`: once finished, it is no longer the current one).
     * @param {Stage} stage @param {Current} c
     */
    function renderPicture(stage, c) {
      const box = el("bar");
      const svg = game.picture(prob(), stage, { visible: !box.hidden, c, h: P.hintsFor(c.support) });
      box.hidden = !svg;
      if (svg) box.innerHTML = svg;
      else box.replaceChildren();
    }

    /** The answers to pick from (`p`), or none (null). @param {Pb | null} p */
    function renderChoices(p) {
      const box = el("choices");
      box.hidden = !p;
      box.classList.toggle("choices-words", !!p && !!game.wordChoices && game.wordChoices(p));
      box.replaceChildren(...choices.map((ch, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "choice";
        Object.assign(b.dataset, ch.data);
        const key = document.createElement("span");
        key.className = "choice-key";
        key.setAttribute("aria-hidden", "true");
        key.textContent = String(i + 1);
        b.append(key, ...nodes(ch.label));
        if (ch.noun) {
          const noun = document.createElement("span");
          noun.className = "choice-noun";
          noun.textContent = ch.noun;
          b.append(noun);
        }
        b.addEventListener("click", () => {
          if (finished || b.disabled) return;
          if (ch.right) {
            b.classList.add("is-correct");
            succeed();
          } else {
            b.classList.add("is-wrong");
            b.disabled = true;
            wrong(ch.value);
          }
        });
        return b;
      }));
    }

    // ---- answering -----------------------------------------------------------------------------

    function check() {
      if (finished) return;
      const p = prob();
      const input = /** @type {HTMLInputElement} */ (el("answer"));
      const parsed = N.parseAnswer(input.value, unitOf(p));
      const answer = read(parsed, p);
      if (!answer) {
        // not a mistake: just say how to write it
        sound.tap();
        say([!parsed.ok && parsed.reason === "empty"
          ? "Type your answer in the box first."
          : !parsed.ok && parsed.reason === "cents"
            ? ["Cents have two digits, like ", { n: 1250, unit: "money" }, "."]
            : unitOf(p) === "money" ? nudgeMoney : nudgeNumber], "oops");
        input.focus({ preventScroll: true });
        return;
      }
      if ("value" in answer && isRight(p, answer.value)) {
        input.classList.add("is-right");
        const shown = tidy(p);
        if (shown !== null) input.value = shown;
        succeed();
      } else {
        input.classList.remove("is-wrong");
        void input.offsetWidth;
        input.classList.add("is-wrong");
        wrong("value" in answer ? answer.value : answer.wrong);
        input.select();
      }
    }

    /** A wrong answer: say what it most likely means. @param {unknown} value */
    function wrong(value) {
      const p = prob();
      const c = current();
      c.tries += 1;
      streak = 0;
      save();
      const d = P.diagnose(p, value, { detailed: hints().detailed });
      sound.wrong();
      hero.setMood("oops", 1800);
      fx.shake(el("answerForm").hidden ? el("choices") : el("answerForm"));
      // yes or no: once one is wrong, the other is no choice at all. Explain it and move on.
      if (game.endsOnWrong && game.endsOnWrong(p)) {
        renderDebug(d.id);
        showMe([d.why]);
        return;
      }
      /** @type {Line[]} */
      const lines = [d.why];
      if (c.tries >= 2) {
        el("showBtn").hidden = false;
        lines.push("Have another go, or press 👀 Show me.");
      }
      say(lines, "oops");
      renderDebug(d.id);
    }

    function succeed() {
      const p = prob();
      const c = current();
      finished = true;
      const before = stars();
      const how = { wrongTries: c.tries, hintUsed: c.helped, shown: false };
      const res = A.record(store, how, P, PR.starsFor);
      const won = R.newlyUnlocked(before, stars());
      store.outfit = R.wearNew(store.outfit, won, stars());
      save();
      streak = c.tries === 0 && !c.helped ? streak + 1 : 0;

      lockAnswer();
      el("mission").classList.add("is-solved");
      renderPicture("solved", c);
      showWorking(false);
      sound.correct();
      setTimeout(() => sound.pow(), 120);
      fx.pow(el("mission"));
      hero.setMood("cheer", 2200);
      fx.starsTo(el("mission"), starsPill.el, res.stars).then(() => renderStars(true));
      if (won.length) MA.ui.announcePrize(won, prizeBtn);
      renderOutfit();

      /** @type {Line[]} */
      const lines = [["Mission complete! ", ...game.complete(p), MA.rewards.starText(res.stars)]];
      if (c.helped) lines.push("Next time, try it without the hint for ⭐⭐!");
      else if (c.tries > 0) lines.push("Right first time wins ⭐⭐!");
      else if (streak === 5 || streak === 10) lines.push(`${streak} in a row! You're on fire! 🔥`);
      if (res.reached.length) {
        const f = /** @type {{ icon: string, name: string }} */ (P.familyById(res.reached[res.reached.length - 1]));
        lines.push(`Level up! You've reached ${f.icon} ${f.name}!`);
      }
      if (res.rankUp) lines.push(`Rank up! You're now a ${res.rankUp.icon} ${res.rankUp.name}!`);
      say(lines, "good");
      if (res.rankUp) {
        sound.powerUp();
        fx.banner(`${res.rankUp.name.toUpperCase()}!`, { color: game.rankColor || "#2455c3" });
        fx.confetti({ count: 70 });
      } else if (res.reached.length) {
        sound.fanfare();
        fx.confetti({ count: 40 });
      } else if (streak === 5 || streak === 10) {
        sound.streak();
        fx.banner(`${streak} IN A ROW!`);
      }
      renderMeter(true);
      renderDebug();
      showNext();
      if (res.legend) setTimeout(showLegend, 1400 * fx.speed);
    }

    /**
     * 👀 Show me (or a wrong answer that ends the problem): explain the answer; no stars, and
     * the skill learns it was hard. `first`: what to say before the explanation.
     * @param {Line[]} [first]
     */
    function showMe(first = []) {
      if (finished) return;
      const p = prob();
      const c = current();
      finished = true;
      if (!first.length) sound.whoosh();
      A.record(store, { wrongTries: c.tries, hintUsed: c.helped, shown: true }, P, PR.starsFor);
      save();
      streak = 0;
      lockAnswer();
      el("mission").classList.add("is-shown");
      renderPicture("shown", c);
      showWorking(true);
      hero.setMood("think", 2000);
      say(first.length ? [...first, "Got it? The next one is yours!"] : [...game.showMe(p), "Got it? The next one is yours!"], first.length ? "oops" : null);
      renderStars(false);
      renderMeter();
      renderDebug();
      showNext();
    }

    /** The line under the story, once solved or shown. @param {boolean} shown */
    function showWorking(shown) {
      const w = el("working");
      w.replaceChildren(...nodes(game.working(prob(), shown)));
      w.hidden = false;
    }

    function lockAnswer() {
      const input = /** @type {HTMLInputElement} */ (el("answer"));
      input.disabled = true;
      /** @type {HTMLButtonElement} */ (el("check")).disabled = true;
      el("choices").querySelectorAll("button").forEach((b, i) => {
        b.disabled = true;
        if (choices[i] && choices[i].right) b.classList.add("is-correct");
      });
      el("hintBtn").hidden = true;
      el("showBtn").hidden = true;
    }

    function showNext() {
      const next = el("next");
      next.hidden = false;
      setTimeout(() => {
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: "nearest" }); // small screens: never below the fold
      }, 50);
    }

    /** 💡 The hint (the problem then earns ⭐ instead of ⭐⭐). */
    function hint() {
      const c = current();
      if (finished || c.helped) return;
      c.helped = true;
      save();
      sound.pop();
      /** @type {HTMLButtonElement} */ (el("hintBtn")).disabled = true;
      renderPicture("hint", c);
      say(game.hint(prob()));
      hero.setMood("think", 1600);
      renderDebug();
      if (!el("answerForm").hidden) /** @type {HTMLInputElement} */ (el("answer")).focus({ preventScroll: true });
    }

    function next() {
      if (!finished) return;
      sound.tap();
      showPlay();
    }

    // ---- the top level ------------------------------------------------------------------------

    function showLegend() {
      sound.fanfare();
      fx.confetti({ count: 140, emojis: ["👑", "⭐", "⚡", "💥"] });
      const champion = MA.cast.create(game.hero, { mood: "cheer" });
      champion.setOutfit(R.things(store.outfit));
      MA.ui.dialog({
        title: "👑 LEGEND!",
        className: "legend-dialog",
        body: [
          champion.el,
          MA.ui.h("p", null, game.legend),
          MA.ui.h("p", null, "You're a Number Squad Legend. Take a bow, hero! You can keep training here as long as you like."),
        ],
        buttons: [
          { label: "Keep training ▶", primary: true },
          { label: "Back to Number Squad", run: () => { window.location.href = "../../index.html"; } },
        ],
      });
    }

    // ---- the meter and the rank ---------------------------------------------------------------

    function renderMeter(bump = false) {
      const meter = el("meter");
      const pos = A.meterPosition(store.best, P.FAMILIES);
      const fill = /** @type {HTMLElement} */ (meter.querySelector(".meter-fill"));
      fill.style.width = `${(pos * 100).toFixed(1)}%`;
      meter.setAttribute("aria-valuenow", String(Math.round(pos * 100)));
      const marks = /** @type {HTMLElement} */ (meter.querySelector(".meter-marks"));
      if (!marks.children.length) {
        P.FAMILIES.forEach((f, i) => {
          const m = document.createElement("span");
          m.className = "meter-mark";
          m.style.left = `${(i / P.FAMILIES.length) * 100}%`;
          m.title = f.name;
          m.textContent = f.icon;
          marks.append(m);
        });
      }
      [...marks.children].forEach((m, i) => m.classList.toggle("is-reached", store.best >= P.FAMILIES[i].base && (i > 0 || store.best > 0 || store.solved > 0)));
      const rank = A.rankAt(pos);
      const r = el("rank");
      r.innerHTML = `<span class="rank-icon" aria-hidden="true">${rank.icon}</span><span class="rank-name">${rank.name}</span>`;
      r.setAttribute("aria-label", `Rank: ${rank.name}`);
      if (bump) fx.bounce(r);
      const fam = P.familyById(store.current ? store.current.family : problem ? familyOf(problem) : "");
      el("level").textContent = store.placement > 0 ? "Finding your level…" : fam ? `Now: ${fam.name}` : "";
    }

    function renderStars(bump = false) {
      starsPill.set(stars(), { bump });
    }

    // ---- the hero's gear (the shared prize box) -----------------------------------------------

    function renderOutfit() {
      MA.cast.dress(game.hero, R.things(store.outfit));
    }

    const prizesWon = () => R.ITEMS.filter((it) => MA.rewards.isUnlocked(it, stars())).length;
    /** @type {{ close(): void } | null} */
    let prizeBox = null;

    function openGear() {
      prizeBtn.setNew(false);
      store.seenPrizes = prizesWon();
      save();
      const wearer = MA.cast.create(game.hero, { mood: "happy" });
      wearer.setOutfit(R.things(store.outfit));
      prizeBox = MA.ui.prizeBox({
        title: `🎁 ${game.heroName}'s hero gear`,
        hero: wearer.el,
        items: R.ITEMS,
        stars: stars(),
        isOn: (item) => !!item.slot && store.outfit[/** @type {import("./rewards.js").Slot} */ (item.slot)] === item.id,
        onPick: (item) => {
          store.outfit = R.toggle(store.outfit, item.id, stars());
          save();
          wearer.setOutfit(R.things(store.outfit));
          wearer.setMood("cheer", 1200);
          renderOutfit();
        },
        words: { on: "Wearing it", open: "Click to wear" },
        doneLabel: "Back to the mission ▶",
        onClose: () => { prizeBox = null; },
      });
    }

    // ---- grown-ups: ?debug --------------------------------------------------------------------

    /** @param {string} [lastMistake] */
    function renderDebug(lastMistake) {
      if (!debug) return;
      const box = el("debug");
      box.hidden = false;
      const lines = [
        `${game.debugSkills(store.skills)} · meter ${store.best.toFixed(1)}` +
          (store.placement > 0 ? ` (placing: ${store.placement} to go)` : "") + ` · stars ${store.stars} · solved ${store.solved}`,
      ];
      if (problem && store.current) {
        const c = store.current;
        const parts = P.difficultyParts(problem);
        lines.push(game.debugProblem(problem));
        lines.push(`difficulty ${c.difficulty}: ` + Object.entries(parts).filter(([k]) => k !== "total").map(([k, v]) => `${k} ${v}`).join(" + ") +
          ` · aimed at ${c.target} · help: ${A.SUPPORT[c.support].icon} ${A.SUPPORT[c.support].name}` +
          ` · expected clean solve ${Math.round(c.expected * 100)}% · wrong tries ${c.tries}${c.helped ? " · hint used" : ""}`);
      }
      if (lastMistake) lines.push(`last wrong answer: ${lastMistake}`);
      if (store.last) lines.push(`last result: outcome ${store.last.outcome} · ${store.last.strand} ${store.last.delta >= 0 ? "+" : ""}${store.last.delta}`);
      box.textContent = lines.join("\n");
    }

    // ---- wiring -------------------------------------------------------------------------------

    el("answerForm").addEventListener("submit", (e) => { e.preventDefault(); check(); });
    el("next").addEventListener("click", next);
    el("hintBtn").addEventListener("click", hint);
    el("showBtn").addEventListener("click", () => { sound.tap(); showMe(); });
    el("restart").addEventListener("click", () => { sound.tap(); showStart(store.start !== null); });
    el("resume").addEventListener("click", () => { sound.tap(); showPlay(); });
    prizeBtn.el.addEventListener("click", () => { sound.tap(); openGear(); });
    el("hero").addEventListener("click", () => hero.setMood("happy", 1200));

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !playing()) return;
      if (prizeBox || document.querySelector(".ma-overlay")) return; // a pop-up is open: keys are its own
      if (finished && e.key === "Enter") {
        const t = e.target;
        if (t instanceof HTMLButtonElement && t.id !== "next") return; // another button: its own click
        e.preventDefault();
        next();
        return;
      }
      if (!finished && !el("choices").hidden && ["1", "2", "3", "4"].includes(e.key)) {
        const b = /** @type {HTMLButtonElement | undefined} */ (el("choices").querySelectorAll("button")[Number(e.key) - 1]);
        if (b && !b.disabled) b.click();
      }
    });

    // The grown-ups deleted the saved games on the start page (in another tab): start afresh.
    window.addEventListener("storage", (e) => {
      if ((e.key === null || e.key === PR.STORAGE_KEY) && e.newValue === null) window.location.reload();
    });

    renderOutfit();
    renderStars(false);
    prizeBtn.setNew(prizesWon() > store.seenPrizes);
    // First visit: choose where to start. Otherwise carry on with the very same problem.
    if (store.start === null) showStart(false); else showPlay();
    window.__numberSquadStarted = true; // see the "too old" check in index.html
  }

  const api = { start, markup };

  if (typeof module === "object" && module.exports) module.exports = api; // Node (tests: the markup)
  else /** @type {any} */ (window).MA.game = api;
})();
