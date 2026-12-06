/**
 * Landing page: the cast on the game cards, and the 🔊 "read aloud" buttons for children who
 * are still learning to read.
 *
 * The characters are the shared cast (shared/cast.js): they cheer when a card is hovered or
 * focused. Reading aloud uses the shared read-aloud engine (shared/speech.js), so it uses the
 * same voice as the games. The buttons stay hidden unless the browser really has a voice:
 * some browsers (e.g. Chromium on Linux) have the speech API but no voices, and a button
 * that does nothing would only confuse a child.
 *
 * Plain classic script (not a module), so double-clicking index.html keeps working.
 */
(function () {
  "use strict";

  var MA = window.MA || {};

  // ---- the cast on the cards --------------------------------------------------------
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
      var calm = function () { if (!card.matches(":hover") && !card.contains(document.activeElement)) chars.forEach(function (c) { c.setMood("idle"); }); };
      card.addEventListener("mouseenter", cheer);
      card.addEventListener("mouseleave", calm);
      card.addEventListener("focusin", cheer);
      card.addEventListener("focusout", function () { setTimeout(calm, 0); });
    });
  }

  // ---- read aloud -------------------------------------------------------------------
  var speech = MA.speech;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("button.say[data-say]"));
  if (!speech || !speech.available || !buttons.length) return;

  var speakingButton = null;

  function refresh() {
    var ok = speech.status === "ok";
    buttons.forEach(function (b) { b.hidden = !ok; });
  }

  function done(button) {
    button.classList.remove("speaking");
    if (speakingButton === button) speakingButton = null;
  }

  function say(button) {
    var again = speakingButton === button;
    if (speakingButton) done(speakingButton);
    speech.stop();
    if (again) return; // a second tap on the same button stops the voice
    speakingButton = button;
    button.classList.add("speaking");
    // a tap on 🔊 always reads, even if read-aloud was switched off in a game
    speech.say(button.getAttribute("data-say"), { force: true }).then(function () { done(button); });
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation(); // the button sits on a card that is a link: don't start the game
      say(b);
    });
  });

  speech.onStatus(refresh);
  refresh();
})();
