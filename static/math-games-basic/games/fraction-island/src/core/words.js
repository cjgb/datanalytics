/**
 * Messages and words.
 *
 * Everything Captain Pi says is a "message": a string, or an array of parts where a
 * part is a string, a Fraction, or { sym: '<' | '>' | '=' }. Strings may use *stars*
 * for emphasis. The same message is rendered on screen (stacked fractions, bold) and
 * turned into natural speech ("three quarters", "is less than") for narration.
 */
(function (FI) {
  'use strict';

  const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
    'eighteen', 'nineteen', 'twenty'];

  const ORDINAL_SINGULAR = {
    2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth',
    9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth', 16: 'sixteenth',
  };
  const ORDINAL_PLURAL = { 2: 'halves' };

  const SYMBOL_WORDS = { '<': 'is less than', '>': 'is more than', '=': 'is the same as' };

  function numberWord(n) {
    return NUMBERS[n] ?? String(n);
  }

  /** 4 -> "quarter" / "quarters". */
  function denominatorWord(den, plural = true) {
    const singular = ORDINAL_SINGULAR[den] ?? `${den}th`;
    if (!plural) return singular;
    return ORDINAL_PLURAL[den] ?? `${singular}s`;
  }

  /** 3/4 -> "three quarters", 1/2 -> "one half", 5/1 -> "five". */
  function fractionWords(num, den) {
    if (den === 1) return numberWord(num);
    return `${numberWord(num)} ${denominatorWord(den, num !== 1)}`;
  }

  function isFraction(part) {
    return part !== null && typeof part === 'object' && 'num' in part && 'den' in part;
  }

  /** Normalise a message to an array of parts. */
  function parts(message) {
    if (message === null || message === undefined) return [];
    return Array.isArray(message) ? message.flat(Infinity) : [message];
  }

  /** Plain speakable text for narration. */
  function toSpeech(message) {
    return parts(message)
      .map((p) => {
        if (isFraction(p)) return fractionWords(p.num, p.den);
        if (p && typeof p === 'object' && 'sym' in p) return ` ${SYMBOL_WORDS[p.sym]} `;
        return String(p)
          .replace(/\*/g, '')
          .replace(/(\d+)\s*\/\s*(\d+)/g, (_, n, d) => fractionWords(Number(n), Number(d)));
      })
      .join('')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.!?])/g, '$1')
      .trim();
  }

  /** Plain text (for titles, aria-labels, tests): fractions as "3/4". */
  function toPlain(message) {
    return parts(message)
      .map((p) => {
        if (isFraction(p)) return `${p.num}/${p.den}`;
        if (p && typeof p === 'object' && 'sym' in p) return ` ${p.sym} `;
        return String(p).replace(/\*/g, '');
      })
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  FI.words = {
    numberWord, denominatorWord, fractionWords, toSpeech, toPlain, parts, isFraction, SYMBOL_WORDS,
  };
})(globalThis.FI = globalThis.FI || {});
