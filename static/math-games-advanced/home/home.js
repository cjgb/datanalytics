/**
 * Start page: the heroes on the cover and on the game cards (the shared cast,
 * shared/cast.js), who cheer when their card is hovered or focused; and, for grown-ups, what
 * the games have saved in this browser, with a button that deletes it all.
 *
 * Every game saves under a key that starts with "number-squad-" (its folder name after it,
 * and "number-squad-settings" for the sound setting; see shared/progress.js), so deleting
 * those keys (and what the app's first version saved) deletes everything. A game open in
 * another tab notices, and starts again.
 *
 * Plain classic script (not a module), so double-clicking index.html keeps working.
 */
(function () {
  "use strict";

  var PREFIX = "number-squad-";
  /** What this app saved when it was still "Math Adventures" (its first games): deleted too. */
  var OLD_KEYS = ["math-adventures-settings", "abacus-progress", "abacus-sound", "numberline-progress", "numberline-sound",
    "numberline-speech", "fraction-island-save-v2"];
  var MA = window.MA || {};

  // ---- the heroes ------------------------------------------------------------------------

  if (MA.cast) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-cast]"), function (slot) {
      var chars = slot.getAttribute("data-cast").split(" ").map(function (id) {
        var c = MA.cast.create(id);
        slot.appendChild(c.el);
        return c;
      });
      var card = slot.closest(".card");
      if (!card) return;
      var cheer = function () { chars.forEach(function (c) { c.setMood("cheer"); }); };
      var calm = function () {
        if (!card.matches(":hover") && !card.contains(document.activeElement)) chars.forEach(function (c) { c.setMood("idle"); });
      };
      card.addEventListener("mouseenter", cheer);
      card.addEventListener("mouseleave", calm);
      card.addEventListener("focusin", cheer);
      card.addEventListener("focusout", function () { setTimeout(calm, 0); });
    });
  }

  // ---- for grown-ups: what is saved, and deleting it ---------------------------------------

  /** localStorage can be missing or throw (some privacy settings): then there is nothing to show. */
  function getStorage() {
    try { return window.localStorage || null; } catch (e) { return null; }
  }

  var storage = getStorage();
  var box = document.getElementById("saved");
  if (!storage || !box) return;

  var rows = document.getElementById("savedRows");
  var deleteAll = document.getElementById("deleteAll");
  var confirmBox = document.getElementById("deleteConfirm");
  var yes = document.getElementById("deleteYes");
  var no = document.getElementById("deleteNo");
  var done = document.getElementById("deleteDone");

  /** The games on this page: their folder (from the card's class) and name. */
  var games = Array.prototype.map.call(document.querySelectorAll(".games .card"), function (card) {
    var id = (card.className.match(/\bcard-([a-z0-9-]+)/) || [])[1];
    var name = card.querySelector(".name");
    return { id: id, name: name ? name.textContent.replace(/\s+/g, " ").trim() : id };
  }).filter(function (g) { return g.id && g.id !== "soon"; });

  /** Every key this app saved in this browser. */
  function savedKeys() {
    var keys = [];
    try {
      for (var i = 0; i < storage.length; i++) {
        var k = storage.key(i);
        if (k && (k.indexOf(PREFIX) === 0 || OLD_KEYS.indexOf(k) >= 0)) keys.push(k);
      }
    } catch (e) { /* nothing readable */ }
    return keys;
  }

  /** A whole number from saved data, or 0. */
  function count(v) {
    return typeof v === "number" && isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  }

  /** What a game has saved, in words: "⭐ 34 stars · 17 missions solved · 👑 Legend". */
  function summary(id) {
    var data = null;
    try { data = JSON.parse(storage.getItem(PREFIX + id)); } catch (e) { data = null; }
    if (!data || typeof data !== "object") return "Nothing saved yet";
    var stars = count(data.stars), solved = count(data.solved);
    var parts = ["⭐ " + stars + (stars === 1 ? " star" : " stars"), solved + (solved === 1 ? " mission" : " missions") + " solved"];
    if (data.legend === true) parts.push("👑 Legend");
    return parts.join(" · ");
  }

  function render() {
    rows.textContent = "";
    games.forEach(function (g) {
      var tr = document.createElement("tr");
      tr.setAttribute("data-game", g.id);
      var th = document.createElement("th");
      th.scope = "row";
      th.textContent = g.name;
      var td = document.createElement("td");
      td.textContent = summary(g.id);
      tr.appendChild(th);
      tr.appendChild(td);
      rows.appendChild(tr);
    });
    deleteAll.disabled = savedKeys().length === 0;
  }

  function ask() {
    done.hidden = true;
    confirmBox.hidden = false;
    deleteAll.hidden = true;
    no.focus();
  }

  function cancel() {
    confirmBox.hidden = true;
    deleteAll.hidden = false;
    deleteAll.focus();
  }

  function removeAll() {
    savedKeys().forEach(function (k) {
      try { storage.removeItem(k); } catch (e) { /* already gone */ }
    });
    confirmBox.hidden = true;
    deleteAll.hidden = false;
    render();
    var left = savedKeys().length;
    done.textContent = left === 0
      ? "Done: nothing is saved any more. Every game starts again from the beginning (games open in other tabs too)."
      : "Sorry, this browser didn't let the page delete everything. Its own settings can clear this site's data.";
    done.hidden = false;
  }

  deleteAll.addEventListener("click", ask);
  no.addEventListener("click", cancel);
  yes.addEventListener("click", removeAll);
  // a game playing in another tab saved something: show it
  window.addEventListener("storage", function (e) {
    if (!e.key || e.key.indexOf(PREFIX) === 0) render();
  });

  render();
  box.hidden = false;
})();
