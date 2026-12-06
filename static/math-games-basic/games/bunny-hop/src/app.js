/**
 * Browser game: the bunny hops along the number line to solve each puzzle.
 * The child picks where to start; after that the game picks every puzzle for the
 * child's skills, with more or less help (src/adaptive.js, src/puzzles.js), and the
 * growing meter shows how far they've come. Stars unlock things for the bunny to wear
 * (src/rewards.js); the bunny reads everything aloud. Bunny (and Bear, who pops up to
 * cheer), the sounds, the music, read-aloud, the stars and the prize box come from the
 * Math Adventures shared scripts (../../shared), the same in every game.
 *
 * A puzzle is solved in one or two steps: hop to the right place and press "I'm there!";
 * then, for missing-number puzzles ("3 + ? = 7") and when the child plays on their own,
 * pick the answer from three buttons ("how far?" / "which number?").
 *
 * Needs the shared scripts (MA), src/numberLine.js, src/puzzles.js, src/adaptive.js,
 * src/progress.js, src/rewards.js and src/lineView.js to be loaded first.
 *
 * Parents: open index.html?debug to see the skill and each puzzle's difficulty.
 */
(function () {
  "use strict";

  const { NumberLine, solve, checkAnswer, hopPlan, planHops } = window.NumberLineMath;
  const PZ = window.NumberLinePuzzles;
  const { FAMILIES, SUPPORT, hintsFor, familyById, lineFor, difficultyParts } = PZ;
  const A = window.NumberLineAdaptive;
  const P = window.NumberLineProgress;
  const R = window.NumberLineRewards;
  const MA = window.MA;
  const sound = MA.audio.sfx;     // the same sounds as in every game (hop climbs with the line)
  const speech = MA.speech;       // read-aloud: emoji and arrows are skipped, "+" reads "plus"
  const fx = MA.fx;

  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error("#" + id + " missing from page");
    return node;
  }

  /** localStorage can throw on access (e.g. some sandboxed file:// contexts). */
  function getStorage() {
    try { return window.localStorage; } catch (e) { return undefined; }
  }

  // Sound and read-aloud used to be Bunny Hop's own settings; they are shared now (MA.settings).
  const SOUND_KEY = "numberline-sound";
  const SPEECH_KEY = "numberline-speech";
  const storage = getStorage();
  const store = P.loadProgress(storage, PZ, R);
  const debug = new URLSearchParams(window.location.search).has("debug");
  const view = window.NumberLineView.create(el("scene"), { onTap: tapNumber });

  // ---- the top bar: stars, 🎁 prizes, 🗣️ 🎵 🔔 (shared pieces), 🏁 ------------------------
  const starsPill = MA.ui.starsPill({ title: "Stars collected" });
  starsPill.el.id = "stars";
  const prizeBtn = MA.ui.prizeButton({ label: "Bunny's prizes" });
  prizeBtn.el.id = "wardrobeBtn";
  const controls = MA.ui.soundControls({ voiceLabel: "Bunny's voice", problemLabel: "Bunny can't talk in this browser: tap for help" });
  controls.voice.id = "speech";
  controls.music.id = "music";
  controls.sfx.id = "sound";
  el("topbarRight").prepend(starsPill.el, prizeBtn.el, ...controls.buttons);

  // ---- Bunny (and her friends) from the shared cast ---------------------------------------
  /** Every Bunny on the page except the one on the line: { char, el }. */
  const avatars = [...document.querySelectorAll("[data-cast]")].map((slot) => {
    const char = MA.cast.create(slot.dataset.cast, { mood: slot.dataset.mood || "idle" });
    slot.appendChild(char.el);
    return char;
  });
  const bubbleBunny = avatars.find((c) => c.el.closest(".bubble-row"));
  speech.onSpeaking((on) => { if (bubbleBunny) bubbleBunny.talking(on); });
  /** Bear, who pops up to cheer. */
  let partyBear = null;

  let puzzle = null;       // the puzzle on screen: { a, b, op, family, support, difficulty, ... }
  let line = new NumberLine(0, 20, 0);
  let lineCfg = { min: 0, max: 20, unit: 1 };
  let hintUsed = false;
  let wrongTries = 0;
  let lastWrongAt = null;  // where the last wrong "I'm there!" was (a second tap there isn't another mistake)
  let solvedNow = false;   // the current puzzle was just answered correctly
  let choosing = null;     // the "pick the answer" step: { correct, options } or null
  let lastSpoken = "";
  let queue = Promise.resolve();
  let generation = 0;      // bumped on every new puzzle: stale queued actions are dropped
  let pendingHops = 0;

  const level = () => familyById(puzzle.family);
  const support = () => puzzle.support;
  const hints = () => hintsFor(support());
  const sizes = () => [...level().sizes].sort((a, b) => a - b);    // smallest first
  /** Levels that only hop by 1 count their hops (1, 2, 3...); the others add them up (+10, +1). */
  const counting = () => level().sizes.length === 1 && level().sizes[0] === 1;
  const playing = () => !el("play").hidden;
  const save = () => P.saveProgress(storage, store);
  const missing = () => puzzle.kind === "missing";
  /** Where the bunny has to get to: the answer, or for "3 + ? = 7" the 7 (a ± b either way). */
  const goal = () => solve(puzzle).result;
  /** After landing, pick the answer from three buttons? */
  const needsChoice = () => missing() || hints().readNumber;
  const stars = () => P.totalStars(store);

  /** Run actions one after another so animations never overlap. */
  function enqueue(action) {
    const gen = generation;
    queue = queue.then(() => (gen === generation ? action() : undefined)).catch((e) => console.error(e));
    return queue;
  }

  // ---- words ------------------------------------------------------------------------
  const OP = { "+": "+", "-": "−" };
  const dirOf = (p) => (p.op === "+" ? 1 : -1);
  const dirWord = (d) => (d > 0 ? "right" : "left");
  const arrow = (d) => (d > 0 ? "→" : "←");
  const hopsWord = (n) => (n === 1 ? "1 hop" : n + " hops");
  const signed = (n) => (n >= 0 ? "+" : "−") + Math.abs(n);

  /** Show `text` in the bunny's bubble and read it aloud (or `spoken`, if given). mood: "good" | "oops". */
  function say(text, mood, spoken) {
    const b = el("bubble");
    b.textContent = text;
    b.className = "bubble" + (mood ? ` is-${mood}` : "");
    void b.offsetWidth;               // restart the pop animation
    b.classList.add("pulse");
    if (bubbleBunny) bubbleBunny.setMood(mood === "good" ? "happy" : mood === "oops" ? "oops" : "idle", mood ? 2000 : 0);
    lastSpoken = spoken || text;
    speech.say(lastSpoken);
  }

  /** The sum as shown: "3 + 4 = ?" or, for missing-number puzzles, "3 + ? = 7". */
  const equationText = (p) => (p.kind === "missing"
    ? `${p.a} ${OP[p.op]} ? = ${PZ.answerOf(p)}` : `${p.a} ${OP[p.op]} ${p.b} = ?`);

  const SIZE_NAMES = { 1: ["one", "ones"], 5: ["five", "fives"], 10: ["ten", "tens"],
                       50: ["fifty", "fifties"], 100: ["hundred", "hundreds"] };

  /** "2 tens, 1 five and 3 ones" */
  function describePlan(p) {
    const plan = planHops(p.b, level().sizes);
    const parts = [...level().sizes].sort((a, b) => b - a)
      .map((s) => [s, plan.filter((h) => h === s).length])
      .filter(([, n]) => n > 0)
      .map(([s, n]) => `${n} ${SIZE_NAMES[s][n === 1 ? 0 : 1]}`);
    return parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts[0];
  }

  /** First puzzle of a new kind: introduce the new hops (this is about the buttons, not the answer). */
  function newFamilyIntro() {
    const f = level();
    const s = [...f.sizes].sort((a, b) => b - a);
    return `New! ${f.icon} ${f.name}: ` + (s.length === 1 && s[0] === 1 ? "bigger numbers!"
      : `use the ${s.join(", ").replace(/, (\d+)$/, " and $1")} buttons.`);
  }

  /** What the bunny says at the start of a puzzle: less and less as the help fades. */
  function greeting(p) {
    const d = dirOf(p), h = hints();
    if (p.kind === "missing") {
      const c = PZ.answerOf(p);
      if (h.plan) return `Start on ${p.a} 🚩 and hop to the carrot 🥕 on ${c}. ` + (counting() ? "Count your hops!" : "How far is it?");
      if (h.direction) return `Hop from ${p.a} to the carrot 🥕 on ${c}`;
      return "Your turn! Hop to the carrot 🥕 💪";
    }
    if (h.plan) {
      if (counting()) return `Start on ${p.a} 🚩 and take ${hopsWord(p.b)} to the ${dirWord(d)} ${arrow(d)}`;
      return `Start on ${p.a} 🚩. Hop ${describePlan(p)} to the ${dirWord(d)} ${arrow(d)}`;
    }
    if (h.direction) return `Start on ${p.a} 🚩 and hop ${p.b} to the ${dirWord(d)} ${arrow(d)}`;
    return "Your turn! Hop to the answer 💪";
  }

  /** After each hop: the running total when guided, just the number with less help, nothing on your own. */
  function hopMessage(pos) {
    const p = puzzle;
    const moved = pos - p.a;
    if (!hints().tally) return hints().direction ? `I'm on ${pos}` : null;
    if (moved === 0) return `Back at the start 🚩 on ${p.a}`;
    if (counting()) return `${hopsWord(Math.abs(moved))} ${arrow(Math.sign(moved))} · I'm on ${pos}`;
    return `I hopped ${signed(moved)} so far · I'm on ${pos}`;
  }

  function wrongMessage(p, pos) {
    const d = dirOf(p);
    const moved = pos - p.a;
    const style = hints().feedback;
    if (p.kind === "missing") {
      const c = PZ.answerOf(p);
      if (moved === 0) return "Let's hop to the carrot 🥕 first!";
      if (style === "plain") return "Not quite. Try again!";
      const wrongWay = Math.sign(moved) !== d, past = Math.abs(moved) > p.b;
      if (style === "direction") return wrongWay ? "Oops, wrong way!" : past ? "Too far, hop back!" : "Not there yet, keep going!";
      if (wrongWay) return `Oops, I went the wrong way! The carrot 🥕 is on ${c}.`;
      return past ? `I'm on ${pos}, past the carrot 🥕 on ${c}. Hop back!` : `I'm on ${pos}. The carrot 🥕 is on ${c}, keep going!`;
    }
    if (moved === 0) {
      return style === "plain" ? "Let's hop first!" : `Let's hop first! ${OP[p.op]} means hop to the ${dirWord(d)} ${arrow(d)}`;
    }
    if (style === "plain") return "Not quite. Try again!";
    const k = Math.abs(moved);
    if (Math.sign(moved) !== d) {
      return style === "detailed"
        ? `Oops, I went the wrong way! ${OP[p.op]} means hop to the ${dirWord(d)} ${arrow(d)}`
        : "Oops, wrong way!";
    }
    if (style === "direction") return k > p.b ? "Not quite: too far! Try again." : "Not quite: not far enough, keep going!";
    if (counting()) {
      if (k > p.b) return `I'm on ${pos}. That's ${hopsWord(k)}, too far! We need ${hopsWord(p.b)}.`;
      return `I'm on ${pos}. That's ${hopsWord(k)}, keep going! We need ${hopsWord(p.b)}.`;
    }
    if (k > p.b) return `I'm on ${pos}. I hopped ${k}, that's too far! We need ${p.b}.`;
    return `I'm on ${pos}. I hopped ${k} so far, we need ${p.b}. Keep going!`;
  }

  // ---- rendering ----------------------------------------------------------------------
  function renderEquation() {
    const p = puzzle;
    const answer = solve(p).result;
    const bClass = `b ${p.op === "+" ? "plus" : "minus"}`;
    const ask = (value) => `<span class="ans${solvedNow ? " solved" : ""}">${solvedNow ? value : "?"}</span>`;
    el("equation").innerHTML = missing()
      ? `<span class="a">${p.a}</span> ${OP[p.op]} ${ask(p.b)} = <span class="${bClass}">${answer}</span>`
      : `<span class="a">${p.a}</span> ${OP[p.op]} <span class="${bClass}">${p.b}</span> = ${ask(answer)}`;
  }

  function renderStars(bump) {
    starsPill.set(P.totalStars(store), { bump });
  }

  /**
   * The growing meter: fills up to the best skill so far (it never shrinks) and lights
   * up the icon of every kind of puzzle reached. The current puzzle's icon gets a ring.
   */
  function renderMeter() {
    const meter = el("meter");
    if (!meter.dataset.built) {
      const marks = meter.querySelector(".marks");
      FAMILIES.forEach((f, i) => {
        const m = document.createElement("span");
        m.className = "mark";
        m.dataset.family = f.id;
        m.style.left = (100 * i / FAMILIES.length) + "%";
        m.textContent = f.icon;
        m.title = f.name;
        marks.appendChild(m);
      });
      const crown = document.createElement("span");
      crown.className = "mark crown";
      crown.style.left = "100%";
      crown.textContent = "👑";
      crown.title = "Number line champion";
      marks.appendChild(crown);
      meter.dataset.built = "1";
    }
    const pos = A.meterPosition(store.best, FAMILIES);
    meter.querySelector(".fill").style.width = (100 * pos) + "%";
    meter.querySelectorAll(".mark").forEach((m) => {
      const f = m.dataset.family && familyById(m.dataset.family);
      const reached = f ? store.best >= f.base : store.best >= 100;
      m.classList.toggle("reached", reached);
      m.classList.toggle("current", !!(puzzle && f && f.id === puzzle.family));
    });
    meter.setAttribute("aria-valuenow", Math.round(store.best));
  }

  /** Light up newly reached icons with a little pop. */
  function popMarks(ids) {
    ids.forEach((id) => {
      const m = el("meter").querySelector(`.mark[data-family="${id}"]`);
      if (m) { m.classList.remove("pop"); void m.offsetWidth; m.classList.add("pop"); }
    });
  }

  /** Parents' view (index.html?debug): the numbers behind the current puzzle. */
  function renderDebug() {
    if (!debug) return;
    const box = el("debug");
    box.hidden = false;
    const p = puzzle;
    const parts = difficultyParts(p, level());
    const partsText = Object.keys(parts).filter((k) => k !== "total")
      .map((k) => `${k} ${Math.round(parts[k] * 10) / 10}`).join(" + ");
    const last = store.last
      ? `last puzzle: outcome ${store.last.outcome} -> ${store.last.strand} ${store.last.delta >= 0 ? "+" : ""}${store.last.delta}` : "";
    const sk = store.skills;
    box.textContent = [
      `skills: adding ${sk.add.toFixed(1)} · taking away ${sk.sub.toFixed(1)} · meter (best) ${store.best.toFixed(1)}` +
        (store.placement ? ` · placing: ${store.placement} puzzle(s) left` : "") + ` · solved ${store.solved} · ⭐ ${stars()}`,
      `puzzle ${equationText(p)}: ${level().icon} ${level().name}${missing() ? " (missing number)" : ""} · ` +
        `difficulty ${p.difficulty} (${partsText})`,
      `practising ${p.strand === "sub" ? "taking away" : "adding"} · aimed at ${p.target} · ` +
        `gap ${(p.difficulty - sk[p.strand]).toFixed(1)} -> ${SUPPORT[p.support].icon} ${SUPPORT[p.support].name}` +
        ` · expected clean solve ${Math.round(p.expected * 100)}%`,
      last,
    ].filter(Boolean).join("\n");
  }

  // ---- Bunny's prizes (the shared prize box) ----------------------------------------------
  /** Put the outfit on every Bunny on the page (the one on the line too). */
  function renderOutfit() {
    MA.cast.dress("bunny", R.things(store.outfit));
  }

  const prizesWon = () => R.ITEMS.filter((it) => R.isUnlocked(it, stars())).length;
  let prizeBox = null;

  function openWardrobe() {
    prizeBtn.setNew(false);
    store.seenPrizes = prizesWon();
    save();
    const hero = MA.cast.create("bunny", { mood: "happy" });
    hero.setOutfit(R.things(store.outfit));
    prizeBox = MA.ui.prizeBox({
      title: "🎁 Bunny's prizes",
      hero: hero.el,
      items: R.ITEMS,
      stars: stars(),
      isOn: (item) => store.outfit[item.slot] === item.id,
      onPick: (item) => {
        store.outfit = R.toggle(store.outfit, item.id, stars());
        save();
        hero.setOutfit(R.things(store.outfit));
        hero.setMood("cheer", 1200);
        renderOutfit();
      },
      onLocked: (item) => speech.say(`Collect ${item.stars} stars to get the ${item.name}!`),
      words: { on: "Wearing it", open: "Tap to wear" },
      doneLabel: "Back to the puzzles ▶",
      onClose: () => { prizeBox = null; },
    });
  }

  /** One ◀/▶ button per hop size; the biggest hops sit on the outside. */
  function renderHopButtons() {
    const left = el("hopsLeft"), right = el("hopsRight");
    left.innerHTML = ""; right.innerHTML = "";
    const s = sizes();
    el("hopsLeft").parentElement.classList.toggle("three-sizes", s.length >= 3);
    const make = (d, size) => {
      const b = document.createElement("button");
      b.type = "button";
      b.id = `${d > 0 ? "right" : "left"}-${size}`;
      b.className = `hop-btn ${d > 0 ? "right" : "left"}` + (size > s[0] ? " large" : "");
      b.setAttribute("aria-label", `Hop ${size} to the ${dirWord(d)}`);
      b.innerHTML = counting() ? (d > 0 ? "▶" : "◀")
        : `<span class="arr">${d > 0 ? "▶" : "◀"}</span><span class="n">${size}</span>`;
      b.addEventListener("click", () => hop(d, size));
      return b;
    };
    [...s].reverse().forEach((size) => left.appendChild(make(-1, size)));
    s.forEach((size) => right.appendChild(make(1, size)));
    el("keys").textContent = s.length > 1
      ? `Keys: ← → hop ${s[0]} · Shift + ← → hop ${s[s.length - 1]}` +
        (s.length > 2 ? ` · Alt + ← → hop ${s[1]}` : "") + " · Enter to check · or tap a number on the line"
      : `Keys: ← → to hop · Enter to check · or tap a number on the line`;
  }

  function showSolvedUI(on) {
    el("check").hidden = on;
    el("next").hidden = !on;
    el("hintBtn").hidden = !hints().helpButton;
    el("hintBtn").disabled = on || hintUsed;
    el("choices").hidden = true;
    document.querySelector(".main-controls").hidden = false;
    if (on) el("next").focus({ preventScroll: true });
  }

  /**
   * Second step: the bunny is in the right place; now pick the answer from three buttons.
   * Missing-number puzzles ask how far it was; "on my own" asks which number she's on.
   */
  function askChoice() {
    const p = puzzle, c = goal();
    const near = missing() ? Math.min(...level().sizes) : lineCfg.unit;
    choosing = missing()
      ? { correct: p.b, options: PZ.choicesFor(p.b, near, [c, p.a], store.seq) }
      : { correct: c, options: PZ.choicesFor(c, near, [c + 10 * near, c - 10 * near, p.a]
            .filter((v) => v >= lineCfg.min && v <= lineCfg.max), store.seq) };
    document.querySelector(".main-controls").hidden = true;
    el("hintBtn").hidden = true;
    const box = el("choiceButtons");
    box.innerHTML = "";
    choosing.options.forEach((v, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice";
      b.textContent = String(v);
      b.dataset.value = String(v);
      b.setAttribute("aria-label", `${v} (key ${i + 1})`);
      b.addEventListener("click", () => enqueue(() => choose(v, b)));
      box.appendChild(b);
    });
    el("choices").hidden = false;
    el("keys").textContent = "Keys: 1, 2 or 3 to pick an answer";
    say(missing()
      ? (counting() ? `How many hops from ${p.a} to ${c}?` : `How far did I hop from ${p.a} to ${c}?`)
      : "Which number am I on? 🤔");
  }

  async function choose(value, button) {
    if (!choosing || solvedNow) return;
    if (value === choosing.correct) {
      button.classList.add("right");
      choosing = null;
      await succeed();
      return;
    }
    wrongTries++;
    button.disabled = true;
    sound.wrong();
    const detailed = hints().feedback === "detailed";
    say(missing()
      ? (detailed ? (counting() ? "Not quite. Count the arcs again!" : "Not quite. Add up the jumps again!") : "Not quite. Try again!")
      : "Not quite. Look at the numbers on the line and try again!", "oops");
    await view.wobble(line.position);
  }

  // ---- celebration ------------------------------------------------------------------
  /** Bear pops up to cheer, in the half of the sky the hops are not using. */
  function showParty() {
    const p = puzzle;
    const middle = (p.a + solve(p).result) / 2;
    const box = el("party");
    if (!partyBear) {
      partyBear = MA.cast.create("bear", { mood: "cheer" });
      box.appendChild(partyBear.el);
    }
    partyBear.setMood("cheer");
    box.className = "party " + (middle > (lineCfg.min + lineCfg.max) / 2 ? "on-left" : "on-right");
    box.hidden = false;
  }

  function hideParty() {
    el("party").hidden = true;
    if (partyBear) partyBear.setMood("idle");
  }

  // ---- screens ----------------------------------------------------------------------
  /** The "where shall we start?" screen. `canResume`: offer to go back to the game. */
  function showStart(canResume) {
    generation++;
    hideParty();
    el("play").hidden = true;
    el("start").hidden = false;
    el("restart").hidden = true;
    el("resume").hidden = !canResume;
    const box = el("starts");
    box.innerHTML = "";
    A.STARTS.forEach((st) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "start-btn " + st.id;
      b.innerHTML = `<span class="icon">${st.icon}</span><span class="name">${st.name}</span>` +
        `<span class="about">${st.about}</span><span class="example">${st.example.replace("-", "−")}</span>`;
      b.addEventListener("click", () => {
        sound.tap();
        A.startAt(store, st.id, PZ);
        save();
        showPlay();
      });
      box.appendChild(b);
    });
  }

  function showPlay() {
    el("start").hidden = true;
    el("play").hidden = false;
    el("restart").hidden = false;
    play();
  }

  // ---- game flow ----------------------------------------------------------------------
  /** Show the current puzzle (a new one is dealt after each solve). */
  function play() {
    generation++;
    pendingHops = 0;
    hintUsed = false;
    wrongTries = 0;
    lastWrongAt = null;
    solvedNow = false;
    choosing = null;
    const isNew = !store.current;
    puzzle = A.currentPuzzle(store, PZ);
    const firstOfFamily = isNew && puzzle.firstOfFamily;
    save();
    const p = puzzle;
    try {
      lineCfg = lineFor(level(), p);
      line = new NumberLine(lineCfg.min, lineCfg.max, p.a);
      view.setup({ ...lineCfg, start: p.a, dir: dirOf(p), counting: counting(), arcLabels: hints().arcLabels,
                   hideNumber: hints().readNumber && !missing(), goal: missing() ? goal() : null });
    } catch (e) {
      // Should never happen (saved puzzles are checked on loading); if it does, deal a fresh one.
      console.warn("Puzzle could not be shown, dealing a new one:", e);
      if (isNew) throw e;
      store.current = null;
      play();
      return;
    }
    renderHopButtons();
    renderMeter();
    hideParty();
    showSolvedUI(false);
    renderEquation();
    renderDebug();
    const text = (firstOfFamily && store.solved > 0 ? newFamilyIntro() + " " : "") + greeting(p);
    say(text, "", `${equationText(p)}. ${text}`);
  }

  async function hopOnce(d, size) {
    if (solvedNow || choosing) return false;   // queued before the answer step began: ignore
    const from = line.position;
    const target = from + d * size;
    if (target > line.max || target < line.min) {
      sound.bump();
      say(hints().readNumber ? "That's the end of the line!"
        : `That's the end of the line! I can't hop ${size} ${dirWord(d)} from ${from}.`, "oops");
      await view.bump(from, d);
      return false;
    }
    const gen = generation;
    const to = d > 0 ? line.moveRight(size) : line.moveLeft(size);
    sound.hop((to - line.min) / (line.max - line.min));
    await view.hop(from, to);
    if (gen !== generation) return false;    // a new puzzle started meanwhile
    const m = hopMessage(to);
    if (m) say(m);
    return true;
  }

  function hop(d, size) {
    if (solvedNow || choosing || !playing()) return; // solved / picking the answer: no hopping
    if (pendingHops >= 4) return;       // ignore button mashing
    pendingHops++;
    enqueue(() => hopOnce(d, size)).then(() => { pendingHops = Math.max(0, pendingHops - 1); });
  }

  /** Tapping a number makes the bunny hop there, biggest hops first, one hop at a time. */
  function tapNumber(n) {
    if (solvedNow || choosing || pendingHops > 0 || !playing()) return;
    pendingHops++;
    const gen = generation;
    enqueue(async () => {
      while (gen === generation && line.position !== n) {
        const d = n > line.position ? 1 : -1;
        const size = planHops(Math.abs(n - line.position), level().sizes)[0];
        if (!(await hopOnce(d, size))) break;
      }
    }).then(() => { pendingHops = Math.max(0, pendingHops - 1); });
  }

  /** "I'm there!": is the bunny in the right place? Then pick the answer, or it's solved. */
  async function check() {
    const p = puzzle;
    const pos = line.position;
    if (solvedNow || choosing) return;
    if (!checkAnswer(p, pos)) {
      // "Hop first!" is not a wrong answer, and tapping again on the same spot is the same mistake.
      if (pos !== p.a && pos !== lastWrongAt) wrongTries++;
      lastWrongAt = pos;
      sound.wrong();
      say(wrongMessage(p, pos), "oops");
      await view.wobble(pos);
      return;
    }
    if (needsChoice()) { askChoice(); return; }
    await succeed();
  }

  async function succeed() {
    const p = puzzle;
    const pos = line.position;
    const starsBefore = stars();
    const { points, reached, champion } = A.recordSolve(store, { wrongTries, hintUsed }, PZ, P.pointsFor);
    const won = R.newlyUnlocked(starsBefore, stars());
    // the first thing won for each part of Bunny goes on straight away
    won.forEach((item) => { if (!store.outfit[item.slot]) store.outfit = R.toggle(store.outfit, item.id, stars()); });
    save();
    solvedNow = true;

    sound.correct();
    view.markCorrect();
    renderEquation();
    renderStars(false);
    renderMeter();
    renderOutfit();
    popMarks(reached);
    renderDebug();
    const big = reached.length > 0 || champion || won.length > 0;
    const bunnyEl = view.bunny ? view.bunny.el : el("scene");
    fx.sparkle(bunnyEl, { count: big ? 16 : 10 });
    if (big) fx.confetti({ count: champion ? 120 : 60 });
    if (reached.length || champion) sound.fanfare();
    fx.starsTo(bunnyEl, starsPill.el, P.starsFor(points)).then(() => renderStars(true));
    if (won.length) MA.ui.announcePrize(won, prizeBtn);
    showParty();
    const starText = "⭐".repeat(P.starsFor(points));
    const sum = missing() ? `${p.a} ${OP[p.op]} ${p.b} = ${goal()}` : `${p.a} ${OP[p.op]} ${p.b} = ${pos}`;
    let text = `Yes! ${sum} ${starText}`;
    if (champion) text += " Your meter is full! 👑 You're a number line champion!";
    else if (reached.length) {
      const f = familyById(reached[reached.length - 1]);
      text += ` Your meter grew all the way to ${f.icon} ${f.name}! 🎉`;
    } else if (hintUsed) text += " (try without help for 2 stars!)";
    else if (wrongTries > 0) text += " (right first time for 2 stars!)";
    if (won.length) {
      const item = won[won.length - 1];
      text += ` You won a ${item.emoji} ${item.name}! Tap 🎁 to dress up.`;
    }
    say(text, "good");
    showSolvedUI(true);
    await view.cheer(pos);
  }

  function next() {
    sound.tap();
    play();
  }

  function hint() {
    if (hintUsed || solvedNow) return;
    const p = puzzle;
    hintUsed = true;
    el("hintBtn").disabled = true;
    view.showGhosts(p.a, hopPlan(p, level().sizes));
    const d = dirOf(p);
    if (missing()) { say("Follow the dotted hops to the carrot 🥕, then count them!"); return; }
    say(counting()
      ? `Follow the dotted hops: ${hopsWord(p.b)} to the ${dirWord(d)} ${arrow(d)}`
      : `Follow the dotted hops: ${describePlan(p)} to the ${dirWord(d)} ${arrow(d)}`);
  }

  // ---- wiring -------------------------------------------------------------------------
  el("check").addEventListener("click", () => enqueue(check));
  el("next").addEventListener("click", next);
  el("restart").addEventListener("click", () => { sound.tap(); showStart(store.start !== null); });
  el("resume").addEventListener("click", () => { sound.tap(); showPlay(); });
  el("hintBtn").addEventListener("click", hint);
  prizeBtn.el.addEventListener("click", () => { sound.tap(); openWardrobe(); });
  // Tap the bunny or her bubble to hear it again.
  el("bubble").addEventListener("click", () => speech.say(lastSpoken));
  document.querySelector(".bubble-row .avatar").addEventListener("click", () => speech.say(lastSpoken));

  // (Sound and speech unlock by themselves on the first tap: see shared/audio.js and speech.js.)

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || !playing()) return;
    if (prizeBox || document.querySelector(".ma-overlay")) return;   // a pop-up is open: keys are its own
    if (choosing && ["1", "2", "3"].includes(e.key)) {
      const b = el("choiceButtons").children[Number(e.key) - 1];
      if (b && !b.disabled) b.click();
      return;
    }
    if (choosing) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const s = sizes();
      const size = e.shiftKey ? s[s.length - 1] : e.altKey && s.length > 2 ? s[1] : s[0];
      hop(e.key === "ArrowRight" ? 1 : -1, size);
    } else if (e.key === "Enter" || e.key === " ") {
      // Enter/Space means "check" (or "next") — also right after clicking a hop button,
      // which keeps focus. Other buttons (hint, sound, start) work as usual.
      const t = e.target;
      if (t instanceof HTMLButtonElement && !t.classList.contains("hop-btn") && t.id !== "check" && t.id !== "next") return;
      e.preventDefault();
      if (solvedNow) next(); else enqueue(check);
    }
  });

  // Settings from before they were shared: carried over the first time.
  let soundPref = null, speechPref = null;
  try {
    soundPref = storage ? storage.getItem(SOUND_KEY) : null;
    speechPref = storage ? storage.getItem(SPEECH_KEY) : null;
  } catch (e) { /* ignore */ }
  if (soundPref !== null || speechPref !== null) MA.settings.adopt({ sfx: soundPref !== "off", voice: speechPref !== "off" });
  MA.audio.music(true);   // the soft background tune (starts with the first tap, if music is on)
  renderOutfit();
  renderStars(false);
  prizeBtn.setNew(prizesWon() > store.seenPrizes);
  // First visit (or a save from an older version): choose where to start. Otherwise carry
  // on with the very same puzzle.
  if (store.start === null) showStart(false); else showPlay();
  window.__bunnyHopStarted = true;   // see the "too old" check in index.html
})();
