/**
 * Deterministic PRNG (Mulberry32) for reproducible problem generation.
 */
export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

export function shuffleWithRng(items, rng) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeSimpleChoices(answer, min, max, choiceCount, rng) {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < choiceCount && guard < 200) {
    guard++;
    const delta = randInt(rng, -3, 3);
    const candidate = Math.min(max, Math.max(min, answer + delta));
    if (candidate !== answer) set.add(candidate);
  }
  for (let v = min; set.size < choiceCount && v <= max; v++) {
    set.add(v);
  }
  return shuffleWithRng([...set], rng);
}

function makeMathChoices(kind, a, b, answer, max, choiceCount, rng) {
  const count = Math.max(2, choiceCount);
  const set = new Set([answer]);

  if (kind === "add" || kind === "combine") {
    const upper = max + 2;
    // Guarantee at least one distractor strictly greater than answer
    set.add(answer + 1);
    const minRef = Math.max(a, b);
    const offsets = [2, -1, -2, 3, -3, 4];
    const candidates = [];
    for (const d of offsets) {
      const v = answer + d;
      if (v >= 0 && v <= upper && v !== answer) candidates.push(v);
    }
    // Prefer distractors >= max(a, b) first so child cannot eliminate smaller numbers trivially
    for (const v of candidates) {
      if (set.size >= count) break;
      if (v >= minRef) set.add(v);
    }
    for (const v of candidates) {
      if (set.size >= count) break;
      set.add(v);
    }
    for (let v = upper; set.size < count && v >= 0; v--) {
      set.add(v);
    }
    return shuffleWithRng([...set], rng);
  }

  // take, missing, compare
  const upper = Math.max(max, answer + 2);
  if (answer >= 1) {
    // Guarantee at least one distractor strictly smaller than answer
    set.add(answer - 1);
  }
  const offsets = [1, -2, 2, -3, 3, 4, -4];
  const candidates = [];
  for (const d of offsets) {
    const v = answer + d;
    if (v >= 0 && v <= upper && v !== answer) candidates.push(v);
  }
  // Prefer distractors strictly < a so child cannot just reject >= a
  for (const v of candidates) {
    if (set.size >= count) break;
    if (v < a) set.add(v);
  }
  for (const v of candidates) {
    if (set.size >= count) break;
    set.add(v);
  }
  for (let v = 0; set.size < count && v <= upper; v++) {
    set.add(v);
  }
  return shuffleWithRng([...set], rng);
}

function isRepeatedTwice(recent, a, b) {
  if (!Array.isArray(recent) || recent.length < 2) return false;
  const p1 = recent[recent.length - 1];
  const p2 = recent[recent.length - 2];
  return p1 && p2 && p1[0] === a && p1[1] === b && p2[0] === a && p2[1] === b;
}

function samplePair(kind, max, minFocus, rng, recent) {
  const cap = Math.max(2, max);
  const useFocus = minFocus > 0 && minFocus <= cap;

  for (let attempt = 0; attempt < 50; attempt++) {
    let a = 1;
    let b = 1;
    let answer = 0;
    const focused = useFocus && rng() < 0.7;

    if (kind === "add" || kind === "combine") {
      if (focused) {
        const total = randInt(rng, Math.max(2, minFocus), cap);
        a = randInt(rng, 1, total - 1);
        b = total - a;
      } else {
        a = randInt(rng, 1, cap - 1);
        b = randInt(rng, 1, cap - a);
      }
      answer = a + b;
    } else if (kind === "take") {
      a = focused ? randInt(rng, Math.max(2, minFocus), cap) : randInt(rng, 2, cap);
      b = rng() < 0.85 ? randInt(rng, 1, a - 1) : a;
      answer = a - b;
    } else if (kind === "compare") {
      if (focused) {
        a = randInt(rng, Math.max(2, minFocus), cap);
        b = randInt(rng, 1, a - 1);
      } else {
        a = randInt(rng, 1, cap);
        b = randInt(rng, 1, cap);
        if (a === b) {
          b = a < cap ? a + 1 : a - 1;
        }
        if (a < b) [a, b] = [b, a];
      }
      answer = a - b;
    } else if (kind === "missing") {
      a = focused ? randInt(rng, Math.max(2, minFocus), cap) : randInt(rng, 2, cap);
      b = randInt(rng, 1, a - 1);
      answer = a - b;
    } else if (kind === "ordinal") {
      const n = randInt(rng, 3, Math.min(10, Math.max(3, max)));
      const p = randInt(rng, 1, n);
      a = n;
      b = p;
      answer = p;
    } else {
      throw new Error(`Unsupported problem kind: ${kind}`);
    }

    if (!isRepeatedTwice(recent, a, b)) {
      return { a, b, answer };
    }
  }
  return { a: 2, b: 1, answer: kind === "add" || kind === "combine" ? 3 : 1 };
}

/**
 * Generate a deterministic math problem for the given kind and max.
 */
export function generateProblem({ kind, max = 10, minFocus = 0, choiceCount, seed = 1, recent = [] }) {
  const rng = mulberry32(seed);
  const { a, b, answer } = samplePair(kind, max, minFocus, rng, recent);
  const count = choiceCount ?? (kind === "ordinal" ? 3 : 4);
  const choices = kind === "ordinal"
    ? makeSimpleChoices(answer, 1, a, count, rng)
    : makeMathChoices(kind, a, b, answer, max, count, rng);
  return { kind, a, b, answer, choices };
}

function buildEquationForVal(val, preferredOp, max, allowMixed, rng) {
  const upper = max + 2;
  let useAdd = preferredOp === "add";
  if (val < 2) {
    useAdd = false;
  } else if (allowMixed) {
    useAdd = rng() < 0.5;
  }

  if (useAdd) {
    const x = randInt(rng, 1, val - 1);
    const y = val - x;
    return { a: x, b: y, op: "+", val, label: `${x} + ${y}` };
  }

  const maxX = Math.max(upper, val + 3);
  const x = randInt(rng, val + 1, maxX);
  const y = x - val;
  return { a: x, b: y, op: "-", val, label: `${x} − ${y}` };
}

/**
 * Generate 4 equation choices where exactly one equals the target value,
 * ensuring both smaller and larger distractor values are present when possible.
 */
export function generateEquationChoices({ op = "add", max = 10, minFocus = 0, choiceCount = 4, seed = 1 }) {
  const rng = mulberry32(seed);
  const cap = Math.max(2, max);
  const actualOp = op === "mixed" ? (rng() < 0.5 ? "add" : "take") : op;
  const allowMixed = op === "mixed";
  const { a, b, answer } = samplePair(actualOp, cap, minFocus, rng, []);
  const sym = actualOp === "add" ? "+" : "−";
  const correctEq = {
    a,
    b,
    op: actualOp === "add" ? "+" : "-",
    val: answer,
    label: `${a} ${sym} ${b}`
  };

  const list = [correctEq];
  const seenLabels = new Set([correctEq.label]);
  const upper = cap + 2;

  const tryAddVal = (targetVal) => {
    if (targetVal === answer || targetVal < 0 || targetVal > upper) return false;
    for (let t = 0; t < 25; t++) {
      const cand = buildEquationForVal(targetVal, actualOp, cap, allowMixed, rng);
      if (!seenLabels.has(cand.label)) {
        seenLabels.add(cand.label);
        list.push(cand);
        return true;
      }
    }
    return false;
  };

  // Guarantee at least one > answer and one < answer when possible
  if (answer < upper) {
    tryAddVal(answer + 1) || tryAddVal(answer + 2);
  }
  if (answer > 0) {
    tryAddVal(answer - 1) || tryAddVal(answer - 2);
  }

  const offsets = [2, -2, 1, -1, 3, -3, 4, -4];
  for (let pass = 0; pass < 3 && list.length < choiceCount; pass++) {
    for (const d of offsets) {
      if (list.length >= choiceCount) break;
      tryAddVal(answer + d);
    }
  }
  for (let v = 0; list.length < choiceCount && v <= upper; v++) {
    if (v !== answer) tryAddVal(v);
  }

  return {
    target: answer,
    correctLabel: correctEq.label,
    choices: shuffleWithRng(list.slice(0, choiceCount), rng)
  };
}

/**
 * Generate a problem asking the child to pick "+" or "−" for `a ? b = result`.
 */
export function generateOpSignProblem({ max = 10, minFocus = 0, seed = 1 }) {
  const rng = mulberry32(seed);
  const cap = Math.max(2, max);
  const op = rng() < 0.5 ? "+" : "-";
  const kind = op === "+" ? "add" : "take";

  let { a, b, answer } = samplePair(kind, cap, minFocus, rng, []);
  if (a < 1) a = 1;
  if (b < 1) b = 1;
  const result = op === "+" ? a + b : a - b;

  return {
    a,
    b,
    result,
    answer: op,
    choices: ["+", "−"]
  };
}
