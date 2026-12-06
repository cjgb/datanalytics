/** Core fraction math. No DOM here so it is easy to test. */
(function (FI) {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  class Fraction {
    constructor(num, den) {
      if (!Number.isInteger(num) || !Number.isInteger(den)) {
        throw new Error('numerator and denominator must be integers');
      }
      if (den <= 0) throw new Error('denominator must be > 0');
      this.num = num;
      this.den = den;
    }

    /** Numeric value, e.g. 0.75 for 3/4. Only use for drawing, never for equality. */
    value() {
      return this.num / this.den;
    }

    simplify() {
      const g = gcd(this.num, this.den);
      return new Fraction(this.num / g, this.den / g);
    }

    /** Same fraction with top and bottom multiplied by k (an equivalent fraction). */
    scale(k) {
      return new Fraction(this.num * k, this.den * k);
    }

    /** Same amount, possibly written differently (1/2 equals 2/4). */
    equals(other) {
      return this.num * other.den === other.num * this.den;
    }

    /** Written exactly the same way (1/2 is not identical to 2/4). */
    identical(other) {
      return this.num === other.num && this.den === other.den;
    }

    /** -1 if this < other, 0 if equal, 1 if greater */
    compare(other) {
      const l = this.num * other.den;
      const r = other.num * this.den;
      return l < r ? -1 : l > r ? 1 : 0;
    }

    add(other) {
      return new Fraction(
        this.num * other.den + other.num * this.den,
        this.den * other.den,
      ).simplify();
    }

    toString() {
      return `${this.num}/${this.den}`;
    }
  }

  /** Shorthand: F(3, 4) */
  const F = (num, den) => new Fraction(num, den);

  FI.fractions = { gcd, Fraction, F };
})(globalThis.FI = globalThis.FI || {});
