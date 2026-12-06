/** Small DOM/SVG helpers, message rendering and promise-based timing. */
(function (FI) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function append(parent, children) {
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      parent.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
  }

  function applyProps(el, props, isSvg) {
    if (!props) return;
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'on') {
        for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      } else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v)) {
          if (sk.startsWith('--')) el.style.setProperty(sk, sv);
          else el.style[sk] = sv;
        }
      } else if (k === 'dataset') {
        Object.assign(el.dataset, v);
      } else if (k === 'class') {
        el.setAttribute('class', Array.isArray(v) ? v.filter(Boolean).join(' ') : v);
      } else if (!isSvg && k in el && k !== 'list' && k !== 'type' && typeof v !== 'string') {
        el[k] = v;
      } else {
        el.setAttribute(k, v === true ? '' : v);
      }
    }
  }

  /** h('button', { class: 'btn', on: { click } }, 'Label') */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    applyProps(el, props, false);
    append(el, children);
    return el;
  }

  /** Same as h() for SVG elements. */
  function s(tag, attrs, ...children) {
    const el = document.createElementNS(SVG_NS, tag);
    applyProps(el, attrs, true);
    append(el, children);
    return el;
  }

  /** Parse a static SVG/HTML markup string into a node. */
  function fromHTML(markup) {
    const t = document.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstElementChild;
  }

  /** Stacked fraction: <span class="frac"><span class="num">3</span><span class="den">4</span></span> */
  function frac(f, extraClass) {
    return h('span', { class: ['frac', extraClass], role: 'img', 'aria-label': FI.words.fractionWords(f.num, f.den) },
      h('span', { class: 'num' }, f.num),
      h('span', { class: 'den' }, f.den));
  }

  /** Render a message (see words.js) into DOM nodes: stacked fractions, *bold*, symbols. */
  function message(msg) {
    const out = [];
    for (const p of FI.words.parts(msg)) {
      if (FI.words.isFraction(p)) out.push(frac(p));
      else if (p && typeof p === 'object' && 'sym' in p) out.push(h('span', { class: 'sym' }, ` ${p.sym} `));
      else {
        String(p).split(/(\*[^*]+\*)/).forEach((chunk) => {
          if (!chunk) return;
          out.push(chunk.startsWith('*') && chunk.endsWith('*') ? h('b', null, chunk.slice(1, -1)) : chunk);
        });
      }
    }
    return out;
  }

  // ---------- time ----------

  const ms = (t) => t * FI.config.speed;

  function wait(t) {
    return new Promise((resolve) => setTimeout(resolve, ms(t)));
  }

  /** Web Animations API with global speed scaling; resolves when finished (or cancelled). */
  function animate(el, keyframes, options = {}) {
    const opts = typeof options === 'number' ? { duration: options } : { ...options };
    opts.duration = ms(opts.duration ?? 300);
    if (opts.delay) opts.delay = ms(opts.delay);
    if (!el || !el.animate) return Promise.resolve();
    const a = el.animate(keyframes, opts);
    return a.finished.then(() => a, () => a);
  }

  FI.dom = { h, s, fromHTML, frac, message, wait, animate, ms };
})(globalThis.FI = globalThis.FI || {});
