import { createRequire as __formylRequire } from 'node:module';const require = __formylRequire(import.meta.url);

// ../cli/src/runner.ts
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access, mkdtemp, rm as rm3 } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join as join3, resolve as resolve2 } from "node:path";

// ../../packages/stats/src/rng.ts
var TWO_32 = 4294967296;
var TWO_NEG_32 = 1 / TWO_32;
var MAX_INDEX_RANGE = 2 ** 21;

// ../../packages/stats/src/direction.ts
var WORDS = {
  /** A word that makes a metric higher-is-better. */
  higher: ["accuracy", "score", "pass", "success", "throughput", "rate", "rps", "qps"],
  /** A word that makes a metric lower-is-better: a cost, a time, or tokens spent. */
  lower: ["cost", "duration", "latency", "ms", "ttft", "tokens", "token"],
  /**
   * With `per` (or `/`) the name is a rate, higher-is-better (`tokens_per_second`), unless one of these comes before
   * `per` (`cost_per_token`: lower).
   */
  lowerBeforePer: ["cost", "duration", "latency", "ms", "ttft"],
  /** A word that never makes a guess, and blocks one: `error_rate`, `timeout_ms` and `prefetch_wasted` have none. */
  unclear: [
    "error",
    "errors",
    "fail",
    "fails",
    "failed",
    "failure",
    "failures",
    "wasted",
    "miss",
    "missed",
    "misses",
    "drop",
    "dropped",
    "drops",
    "loss",
    "reject",
    "rejected",
    "rejects",
    "timeout",
    "timeouts",
    "retry",
    "retries"
  ]
};
var HIGHER = new Set(WORDS.higher);
var LOWER = new Set(WORDS.lower);
var LOWER_BEFORE_PER = new Set(WORDS.lowerBeforePer);
var UNCLEAR = new Set(WORDS.unclear);

// ../../packages/stats/src/order.ts
import { createHash } from "node:crypto";
function alternateOrder(seed, keys) {
  const order = /* @__PURE__ */ new Map();
  hashOrder(seed, keys).forEach((key, i) => {
    order.set(key, i % 2 === 0 ? "AB" : "BA");
  });
  return order;
}
function hashOrder(seed, keys) {
  const hashed = keys.map((key) => ({ key, hex: createHash("sha256").update(`${seed}
${key}`, "utf8").digest("hex") }));
  hashed.sort((a, b) => a.hex < b.hex ? -1 : a.hex > b.hex ? 1 : a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  return hashed.map(({ key }) => key);
}

// ../../packages/stats/src/sequential.ts
var SEQUENTIAL_RULE = "haybittle-peto-v1";
var LOOKS = 4;
var EARLY_LEVEL = 0.9973;
var LAST_LEVEL = 0.9524;
var MIN_BUDGET = 40;
function sequentialPlan(budget) {
  if (!Number.isInteger(budget) || budget < MIN_BUDGET)
    throw new RangeError(`a budget must be a whole number of at least ${MIN_BUDGET} cases, not ${budget}`);
  const looks = Array.from({ length: LOOKS }, (_, i) => Math.max(10, Math.round(budget * (i + 1) / LOOKS)));
  const levels = Array.from({ length: LOOKS }, (_, i) => i === LOOKS - 1 ? LAST_LEVEL : EARLY_LEVEL);
  return { looks, levels };
}

// ../../packages/stats/src/rule.ts
var MIN_CASES = 10;
var SIGNIFICANCE = 0.05;
function missableRate(n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`n must be a whole number of at least 1, got ${n}`);
  return 1 - 0.025 ** (1 / n);
}
function missableOneIn(n) {
  return Math.floor(1 / missableRate(n) + 0.5);
}

// ../../packages/stats/src/size.ts
var GATE_LEVEL = 0.95;
var DOMINANT_SHARE = 1 / 3;
var CENTRAL_NUM = [
  3.3871328727963665,
  133.14166789178438,
  1971.5909503065513,
  13731.69376550946,
  45921.95393154987,
  67265.7709270087,
  33430.57558358813,
  2509.0809287301227
];
var CENTRAL_DEN = [
  1,
  42.31333070160091,
  687.1870074920579,
  5394.196021424751,
  21213.794301586597,
  39307.89580009271,
  28729.085735721943,
  5226.495278852546
];
var NEAR_NUM = [
  1.4234371107496835,
  4.630337846156546,
  5.769497221460691,
  3.6478483247632045,
  1.2704582524523684,
  0.2417807251774506,
  0.022723844989269184,
  7745450142783414e-19
];
var NEAR_DEN = [
  1,
  2.053191626637759,
  1.6763848301838038,
  0.6897673349851,
  0.14810397642748008,
  0.015198666563616457,
  5475938084995345e-19,
  10507500716444169e-25
];
var FAR_NUM = [
  6.657904643501103,
  5.463784911164114,
  1.7848265399172913,
  0.29656057182850487,
  0.026532189526576124,
  0.0012426609473880784,
  27115555687434876e-21,
  20103343992922881e-23
];
var FAR_DEN = [
  1,
  0.599832206555888,
  0.1369298809227358,
  0.014875361290850615,
  7868691311456133e-19,
  18463183175100548e-21,
  1421511758316446e-22,
  20442631033899397e-31
];
function poly(c, x) {
  let y = 0;
  for (let i = c.length - 1; i >= 0; i--) y = y * x + c[i];
  return y;
}
function normalQuantile(p) {
  if (!(p > 0 && p < 1)) throw new RangeError(`p must be between 0 and 1, got ${p}`);
  const q = p - 0.5;
  if (Math.abs(q) <= 0.425) {
    const r2 = 0.180625 - q * q;
    return q * poly(CENTRAL_NUM, r2) / poly(CENTRAL_DEN, r2);
  }
  const r = Math.sqrt(-Math.log(q < 0 ? p : 1 - p));
  const x = r <= 5 ? poly(NEAR_NUM, r - 1.6) / poly(NEAR_DEN, r - 1.6) : poly(FAR_NUM, r - 5) / poly(FAR_DEN, r - 5);
  return q < 0 ? -x : x;
}
var Z_GATE = normalQuantile(1 - (1 - GATE_LEVEL) / 2);

// ../../packages/eval-core/src/acceptances.ts
import { createHash as createHash2 } from "node:crypto";

// ../../packages/eval-core/src/errors.ts
var EXIT = { ok: 0, gate: 1, usage: 2, failed: 3, waiting: 4, unreplayable: 4, interrupted: 130 };
var UsageError = class extends Error {
  exitCode = EXIT.usage;
  name = "UsageError";
};
var FormylError = class extends Error {
  exitCode = EXIT.failed;
  name = "FormylError";
  runUrl;
  /** The run's ID, set with `runUrl`: a caller that records the decision on the run needs the ID, not the link. */
  runId;
  /**
   * Set when the API didn't answer at all: no connection, or no answer within a try's deadline (`timedOut`). `sent` is
   * false when the request certainly never left (the connection refused, the host not found), so nothing was done;
   * otherwise it may have reached the API, which may have done it. Still a FormylError, by class and name.
   */
  unreachable;
  /** Which of a pair's runs `runId` is (#337: a decision record is the candidate's); unset outside a pair. */
  runRole;
  /**
   * The decision record made of this failure on the run (#337: an execution error recorded once the run exists), for
   * the CLI's --json error object; unset when none was made.
   */
  record;
};
var ScoresLate = class extends FormylError {
};
var ComparisonFailed = class extends FormylError {
};
var Interrupted = class extends FormylError {
  exitCode = EXIT.interrupted;
  name = "Interrupted";
};

// ../../packages/eval-core/src/policy-yaml.ts
var PolicyError = class extends Error {
  name = "PolicyError";
  path;
  line;
  constructor(path, line, problem) {
    super(line === null ? `${path}: ${problem}` : `${path} line ${line}: ${problem}`);
    this.path = path;
    this.line = line;
  }
};
var MAX_BYTES = 65536;
var MAX_NESTING = 16;
var TOO_LARGE = `larger than 64 KiB (${MAX_BYTES} bytes); a policy file is at most that`;
function keySegment(key) {
  let plain = key !== "";
  for (const c of key) if (c === "." || c === "[" || c === "]" || c === '"' || c === "\\") plain = false;
  if (plain) return key;
  let out = '"';
  for (const c of key) out += c === '"' || c === "\\" ? `\\${c}` : c;
  return `${out}"`;
}
var keyPath = (parent, key) => parent === "" ? keySegment(key) : `${parent}.${keySegment(key)}`;
var itemPath = (parent, index) => `${parent}[${index}]`;
var at = (kp) => kp === "" ? "" : `${kp}: `;
var JSON_NUMBER = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;
var HEX4 = /^[0-9a-fA-F]{4}$/;
var NULLS = /* @__PURE__ */ new Set(["null", "Null", "NULL", "~"]);
function spacesAt(s, from = 0) {
  let i = from;
  while (s[i] === " ") i++;
  return i - from;
}
function trimEndSpaces(s) {
  let end = s.length;
  while (end > 0 && s[end - 1] === " ") end--;
  return s.slice(0, end);
}
var isItem = (text) => text === "-" || text.startsWith("- ") || text.startsWith("-	");
var isMarker = (content) => (content.startsWith("---") || content.startsWith("...")) && (content.length === 3 || content[3] === " ");
function refusedChar(code2) {
  return code2 < 32 && code2 !== 9 && code2 !== 10 || code2 >= 127 && code2 <= 159 || code2 === 65279;
}
var codePoint = (code2) => `U+${code2.toString(16).toUpperCase().padStart(4, "0")}`;
function parseYamlSubset(text, path) {
  const where2 = /* @__PURE__ */ new Map();
  const lineOf = (kp) => where2.get(kp) ?? null;
  const fail = (no, problem) => {
    throw new PolicyError(path, no, problem);
  };
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new PolicyError(path, null, TOO_LARGE);
  const lines = [];
  const body = (text.startsWith("\uFEFF") ? text.slice(1) : text).split("\r\n").join("\n");
  let started = false;
  for (const [index, line] of body.split("\n").entries()) {
    const no = index + 1;
    for (let c = 0; c < line.length; c++) {
      const code2 = line.charCodeAt(c);
      if (code2 === 65279) fail(no, "a byte order mark (U+FEFF) after the start of the file");
      if (refusedChar(code2))
        fail(no, `a control character (${codePoint(code2)}); write it as an escape in double quotes`);
    }
    let lead = 0;
    while (line[lead] === " " || line[lead] === "	") lead++;
    if (lead === line.length) continue;
    if (line.slice(0, lead).includes("	")) fail(no, "a tab in the indentation; indent with spaces");
    const content = line.slice(lead);
    if (content.startsWith("#")) continue;
    if (lead === 0 && isMarker(content)) {
      const rest = content.slice(3 + spacesAt(content, 3));
      if (!started && content.startsWith("---") && (rest === "" || rest.startsWith("#"))) {
        started = true;
        if (lines.length === 0) continue;
      }
      fail(no, "a document marker (--- or ...) after the start; the policy file is one document");
    }
    lines.push({ no, indent: lead, text: content });
  }
  function quoted(text2, kp, no) {
    if (text2[0] === "'") {
      const parts = [];
      for (let i2 = 1; i2 < text2.length; i2++) {
        if (text2[i2] !== "'") parts.push(text2[i2]);
        else if (text2[i2 + 1] === "'") {
          parts.push("'");
          i2++;
        } else return { value: parts.join(""), end: i2 + 1 };
      }
      return fail(no, `${at(kp)}a quoted value must end on its line`);
    }
    for (let i2 = 1; i2 < text2.length; i2++) {
      const c = text2[i2];
      if (c === '"') return { value: JSON.parse(text2.slice(0, i2 + 1)), end: i2 + 1 };
      if (c < " ") fail(no, `${at(kp)}a control character in a double-quoted value; write it as an escape, such as \\t`);
      if (c === "\\") {
        const e = text2[i2 + 1];
        if (e === void 0) break;
        if (e === "u") {
          if (!HEX4.test(text2.slice(i2 + 2, i2 + 6))) fail(no, `${at(kp)}\\u needs four hex digits`);
          i2 += 5;
        } else if ('"\\/bfnrt'.includes(e)) i2++;
        else fail(no, `${at(kp)}"\\${e}" isn't one of JSON's escapes`);
      }
    }
    return fail(no, `${at(kp)}a quoted value must end on its line`);
  }
  function afterQuoted(rest, kp, no) {
    const spaces = spacesAt(rest);
    if (spaces === rest.length || spaces > 0 && rest[spaces] === "#") return;
    let blank = 0;
    while (rest[blank] === " " || rest[blank] === "	") blank++;
    if (rest.slice(0, blank).includes("	")) fail(no, "a tab outside quotes; use spaces");
    fail(no, `${at(kp)}text after a quoted value`);
  }
  function checkStart(plain, kp, no) {
    const c = plain[0];
    const spaced = plain.length === 1 || plain[1] === " ";
    if (c === "&") fail(no, `${at(kp)}anchors (&) aren't supported`);
    if (c === "*") fail(no, `${at(kp)}aliases (*) aren't supported`);
    if (c === "!") fail(no, `${at(kp)}tags (!) aren't supported`);
    if (c === "[" || c === "{")
      fail(no, `${at(kp)}flow collections ([ ] and { }) aren't supported; use a block list or map`);
    if (c === "|" || c === ">")
      fail(no, `${at(kp)}block scalars (| and >) aren't supported; keep the value on one line`);
    if (c === "?" && spaced) fail(no, `${at(kp)}complex keys (?) aren't supported`);
    if (c === "-" && spaced) fail(no, `${at(kp)}a list must start on a line of its own`);
    if ("%@`,]}".includes(c)) fail(no, `${at(kp)}a plain value can't start with "${c}"; quote it`);
  }
  function inline(text2, kp, no) {
    const rest = text2.slice(spacesAt(text2));
    if (rest === "" || rest.startsWith("#")) return { scalar: false };
    if (rest[0] === '"' || rest[0] === "'") {
      const q = quoted(rest, kp, no);
      afterQuoted(rest.slice(q.end), kp, no);
      return { scalar: true, value: q.value };
    }
    const comment2 = rest.indexOf(" #");
    const plain = trimEndSpaces(comment2 === -1 ? rest : rest.slice(0, comment2));
    if (plain.includes("	")) fail(no, "a tab outside quotes; use spaces");
    checkStart(plain, kp, no);
    if (NULLS.has(plain)) fail(no, `${at(kp)}${plain} reads as no value; quote it for the text, or leave the key out`);
    if (plain.includes(": ") || plain.endsWith(":"))
      fail(no, `${at(kp)}a plain value can't hold ": " or end in ":"; quote it`);
    if (plain === "true") return { scalar: true, value: true };
    if (plain === "false") return { scalar: true, value: false };
    if (JSON_NUMBER.test(plain)) {
      const n = Number(plain);
      if (!Number.isFinite(n)) fail(no, `${at(kp)}a number too large to hold`);
      return { scalar: true, value: n === 0 ? 0 : n };
    }
    return { scalar: true, value: plain };
  }
  function splitKey(text2, no) {
    if (text2[0] === '"' || text2[0] === "'") {
      let q;
      try {
        q = quoted(text2, "", no);
      } catch {
        return null;
      }
      const colon = q.end + spacesAt(text2, q.end);
      if (text2[colon] === ":" && (colon + 1 === text2.length || text2[colon + 1] === " "))
        return { key: q.value, rest: text2.slice(colon + 1) };
      return null;
    }
    for (let i2 = 0; i2 < text2.length; i2++) {
      if (text2[i2] === "#" && i2 > 0 && text2[i2 - 1] === " ") return null;
      if (text2[i2] === ":" && (i2 + 1 === text2.length || text2[i2 + 1] === " "))
        return { key: trimEndSpaces(text2.slice(0, i2)), rest: text2.slice(i2 + 1) };
    }
    return null;
  }
  let i = 0;
  function node(indent, kp, depth) {
    return isItem(lines[i].text) ? list2(indent, kp, false, depth) : map(indent, kp, depth);
  }
  function enter(depth) {
    if (depth > MAX_NESTING) fail(lines[i].no, `nested deeper than ${MAX_NESTING} levels`);
  }
  function map(n, kp, depth) {
    enter(depth);
    const out = {};
    let inlineOf = null;
    while (i < lines.length) {
      const line = lines[i];
      if (line.indent < n) break;
      if (line.indent > n)
        fail(
          line.no,
          inlineOf === null ? "unexpected indentation" : `${inlineOf}: a continued line; a value must fit on one line`
        );
      if (isItem(line.text)) fail(line.no, "a list item among keys");
      const quotedKey = line.text[0] === '"' || line.text[0] === "'";
      const split = splitKey(line.text, line.no);
      if (split === null) {
        if (quotedKey) {
          const q = quoted(line.text, "", line.no);
          if (line.text[q.end + spacesAt(line.text, q.end)] === ":") fail(line.no, 'expected ": " after a quoted key');
        } else if (line.text.includes("	")) fail(line.no, "a tab outside quotes; use spaces");
        fail(line.no, 'expected "key: value" here');
      }
      const { key, rest } = split;
      if (!quotedKey) {
        if (key === "") fail(line.no, "a key can't be empty");
        if (key.includes("	")) fail(line.no, "a tab outside quotes; use spaces");
        checkStart(key, "", line.no);
      }
      const ckp = keyPath(kp, key);
      if (Object.hasOwn(out, key)) fail(line.no, `${ckp}: duplicate key (the first is on line ${where2.get(ckp)})`);
      where2.set(ckp, line.no);
      i++;
      const v = inline(rest, ckp, line.no);
      let value2;
      if (v.scalar) {
        value2 = v.value;
        inlineOf = ckp;
      } else {
        const next = lines[i];
        if (next !== void 0 && next.indent > n) value2 = node(next.indent, ckp, depth + 1);
        else if (next !== void 0 && next.indent === n && isItem(next.text)) value2 = list2(n, ckp, true, depth + 1);
        else fail(line.no, `${ckp}: no value, and no indented block under it`);
        inlineOf = null;
      }
      Object.defineProperty(out, key, { value: value2, enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  function list2(n, kp, atKeyIndent, depth) {
    enter(depth);
    const out = [];
    let inlineOf = null;
    while (i < lines.length) {
      const line = lines[i];
      if (line.indent < n) break;
      if (line.indent > n)
        fail(
          line.no,
          inlineOf === null ? "unexpected indentation" : `${inlineOf}: a continued line; a value must fit on one line`
        );
      if (!isItem(line.text)) {
        if (atKeyIndent) break;
        fail(line.no, "expected a list item here");
      }
      const ikp = itemPath(kp, out.length);
      where2.set(ikp, line.no);
      const spaces = spacesAt(line.text, 1);
      const content = line.text.slice(1 + spaces);
      if (content.startsWith("	")) fail(line.no, "a tab outside quotes; use spaces");
      if (content === "" || content.startsWith("#")) {
        i++;
        const next = lines[i];
        if (next === void 0 || next.indent <= n) fail(line.no, `${ikp}: no value, and no indented block under it`);
        out.push(node(next.indent, ikp, depth + 1));
        inlineOf = null;
      } else if (isItem(content) || splitKey(content, line.no) !== null) {
        const column = n + 1 + spaces;
        lines[i] = { no: line.no, indent: column, text: content };
        out.push(node(column, ikp, depth + 1));
        inlineOf = null;
      } else {
        i++;
        out.push(inline(content, ikp, line.no).value);
        inlineOf = ikp;
      }
    }
    return out;
  }
  const first = lines[0];
  if (first === void 0) return { value: null, lineOf };
  where2.set("", first.no);
  let value;
  if (!isItem(first.text) && splitKey(first.text, first.no) === null) {
    i = 1;
    value = inline(first.text, "", first.no).value;
    if (i < lines.length) fail(lines[i].no, "a continued line; a value must fit on one line");
  } else {
    value = node(first.indent, "", 1);
    if (i < lines.length) fail(lines[i].no, "unexpected indentation");
  }
  return { value, lineOf };
}

// ../../packages/eval-core/src/policy-rules.ts
var POLICY_FILE = ".formyl/policy.yml";
var EXCEPTION_MAX_DAYS = 90;
var ALLOWS = ["not_proven", "worse", "missing"];
var ROOT_KEYS = ["version", "mode", "limits", "exceptions"];
var LIMIT_KEYS = ["scorer", "metric", "over", "under", "max_loss", "max_increase", "max_gain", "max_decrease"];
var EXCEPTION_KEYS = ["scorer", "metric", "over", "under", "allow", "reason", "expires"];
var AGENT_ERROR_RATE = "agent_error_rate";
var SHARES_LIMIT = 8;
var shareOf = (t) => {
  if (!("metric" in t)) return null;
  if (t.over !== void 0) return { side: "over", threshold: t.over };
  if (t.under !== void 0) return { side: "under", threshold: t.under };
  return null;
};
var targetName = (t) => {
  if ("scorer" in t) return t.scorer;
  const share = shareOf(t);
  return share === null ? t.metric : `${t.metric} ${share.side} ${String(share.threshold)}`;
};
var isMap = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
var has = (m, key) => Object.hasOwn(m, key);
function kind(v) {
  if (v === null) return "no value";
  if (typeof v === "string") return "text";
  if (typeof v === "number") return "a number";
  if (typeof v === "boolean") return "true or false";
  if (Array.isArray(v)) return "a list";
  return "a map";
}
function isBlank(s) {
  for (const c of s) if (c !== " " && c !== "	" && c !== "\n" && c !== "\r") return false;
  return true;
}
var DATE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
function isDate(s) {
  const m = DATE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
  return y >= 1 && days !== void 0 && d >= 1 && d <= days;
}
var describeTarget = (t) => {
  if ("scorer" in t) return `scorer "${t.scorer}"`;
  return shareOf(t) === null ? `metric "${t.metric}"` : targetName(t);
};
var sameTarget = (a, b) => {
  if ("scorer" in a) return "scorer" in b && a.scorer === b.scorer;
  if (!("metric" in b) || a.metric !== b.metric) return false;
  const [x, y] = [shareOf(a), shareOf(b)];
  return x === null || y === null ? x === y : x.side === y.side && x.threshold === y.threshold;
};
function validatePolicy(raw, path, lineOf = () => null) {
  const fail = (kp, problem) => {
    throw new PolicyError(path, lineOf(kp), problem);
  };
  const checkKeys = (m, kp, known, takes) => {
    const unknown = Object.keys(m).filter((k) => !known.includes(k)).map((k) => ({ k, line: lineOf(keyPath(kp, k)) ?? Number.POSITIVE_INFINITY })).sort((a, b) => a.line - b.line)[0];
    if (unknown) fail(keyPath(kp, unknown.k), `${keyPath(kp, unknown.k)} is an unknown key; ${takes}`);
  };
  const text = (m, kp, key) => {
    const v = m[key];
    const at2 = keyPath(kp, key);
    if (typeof v !== "string") return fail(at2, `${at2} must be text, not ${kind(v)}`);
    if (isBlank(v)) return fail(at2, `${at2} must not be blank`);
    return v;
  };
  const target = (m, kp) => {
    if (has(m, "scorer") && has(m, "metric")) fail(kp, `${kp} names both a scorer and a metric; name one`);
    if (has(m, "scorer")) return { scorer: text(m, kp, "scorer") };
    if (has(m, "metric")) return { metric: text(m, kp, "metric") };
    return fail(kp, `${kp} names no scorer or metric`);
  };
  const withShare = (m, kp, t, isLimit) => {
    if (has(m, "over") && has(m, "under")) fail(kp, `${kp} has both over and under; give one`);
    const side = has(m, "over") ? "over" : has(m, "under") ? "under" : null;
    if (side === null) return t;
    const at2 = `${kp}.${side}`;
    if ("scorer" in t)
      return fail(at2, `${at2}: over and under take a metric; a number scorer's limit is on its mean, so give it a scale`);
    const v = m[side];
    if (typeof v !== "number") return fail(at2, `${at2} must be a number, not ${kind(v)}`);
    if (!Number.isFinite(v)) fail(at2, `${at2} must be a finite number`);
    if (isLimit && has(m, "max_loss"))
      fail(
        `${kp}.max_loss`,
        `${kp}.max_loss: a share past a threshold takes max_increase: more cases past it is always worse`
      );
    if (t.metric === AGENT_ERROR_RATE)
      fail(at2, `${at2}: agent_error_rate is already a share (of failed trials); limit it with max_increase alone`);
    return { metric: t.metric, [side]: v === 0 ? 0 : v };
  };
  const list2 = (key) => {
    if (!has(root, key)) return [];
    const v = root[key];
    if (!Array.isArray(v)) return fail(key, `${key} must be a list`);
    return v;
  };
  if (raw === null || raw === void 0) throw new PolicyError(path, null, "the file is empty; it needs version: 1");
  if (!isMap(raw)) return fail("", `the file must hold keys, such as version: 1, not ${kind(raw)}`);
  const root = raw;
  checkKeys(root, "", ROOT_KEYS, "the file takes version, mode, limits and exceptions");
  if (!has(root, "version")) fail("", "version is missing; the file needs version: 1");
  if (root.version !== 1) fail("version", "version must be 1, the only version formyl reads");
  const mode = has(root, "mode") ? root.mode : "enforce";
  if (mode !== "enforce" && mode !== "warn") fail("mode", "mode must be enforce or warn");
  const limits = [];
  for (const [index, item] of list2("limits").entries()) {
    const kp = `limits[${index}]`;
    if (!isMap(item)) fail(kp, `${kp} must be a map, with scorer or metric, and max_loss or max_increase`);
    const m = item;
    checkKeys(m, kp, LIMIT_KEYS, "a limit takes scorer or metric, and max_loss or max_increase");
    const t = withShare(m, kp, target(m, kp), true);
    if (has(m, "max_loss") && has(m, "max_increase")) fail(kp, `${kp} has both max_loss and max_increase; give one`);
    const key = has(m, "max_loss") ? "max_loss" : has(m, "max_increase") ? "max_increase" : null;
    if (key === null) return fail(kp, `${kp} has no max_loss or max_increase`);
    const bound = m[key];
    if (typeof bound !== "number") fail(`${kp}.${key}`, `${kp}.${key} must be a number, not ${kind(bound)}`);
    if (bound < 0) fail(`${kp}.${key}`, `${kp}.${key} must be 0 or more`);
    const isShare = shareOf(t) !== null;
    if (isShare && bound >= 1)
      fail(
        `${kp}.${key}`,
        `${kp}.${key} must be below 1 for a share past a threshold: a share can't rise by 100 points or more`
      );
    if (has(m, "max_gain") && has(m, "max_decrease")) fail(kp, `${kp} has both max_gain and max_decrease; give one`);
    if (has(m, "max_gain") && key !== "max_loss")
      fail(kp, `${kp}: max_gain goes with max_loss; beside max_increase the second end is max_decrease`);
    if (has(m, "max_decrease") && key !== "max_increase")
      fail(kp, `${kp}: max_decrease goes with max_increase; beside max_loss the second end is max_gain`);
    const second = key === "max_loss" ? "max_gain" : "max_decrease";
    const end = has(m, second) ? m[second] : void 0;
    if (end !== void 0) {
      if (typeof end !== "number") fail(`${kp}.${second}`, `${kp}.${second} must be a number, not ${kind(end)}`);
      if (bound === 0) fail(`${kp}.${key}`, `${kp}.${key} must be above 0 in a range`);
      if (!(end > 0)) fail(`${kp}.${second}`, `${kp}.${second} must be above 0 in a range`);
      if (isShare && end >= 1)
        fail(
          `${kp}.${second}`,
          `${kp}.${second} must be below 1 for a share past a threshold: a share can't fall by 100 points or more`
        );
    }
    const first = limits.findIndex((l) => sameTarget(l, t));
    if (first !== -1) fail(kp, `${kp} is a second limit on ${describeTarget(t)}, after limits[${first}]`);
    if (isShare && limits.filter((l) => shareOf(l) !== null).length === SHARES_LIMIT)
      fail(kp, `${kp} is a ninth share past a threshold; a comparison takes at most 8, overs and unders together`);
    const by = key === "max_loss" ? { maxLoss: bound, ...end === void 0 ? {} : { maxGain: end } } : { maxIncrease: bound, ...end === void 0 ? {} : { maxDecrease: end } };
    limits.push({ ...t, ...by, line: lineOf(kp) });
  }
  const exceptions = [];
  for (const [index, item] of list2("exceptions").entries()) {
    const kp = `exceptions[${index}]`;
    if (!isMap(item)) fail(kp, `${kp} must be a map, with scorer or metric, allow, reason and expires`);
    const m = item;
    checkKeys(m, kp, EXCEPTION_KEYS, "an exception takes scorer or metric, allow, reason and expires");
    const t = withShare(m, kp, target(m, kp), false);
    if (!has(m, "allow")) fail(kp, `${kp}.allow is missing`);
    const allow = m.allow;
    if (!ALLOWS.includes(allow)) fail(`${kp}.allow`, `${kp}.allow must be not_proven, worse or missing`);
    if (!has(m, "reason")) fail(kp, `${kp}.reason is missing`);
    const reason = text(m, kp, "reason");
    if (!has(m, "expires")) fail(kp, `${kp}.expires is missing`);
    const expires = m.expires;
    if (typeof expires !== "string" || !isDate(expires))
      fail(`${kp}.expires`, `${kp}.expires must be a date, YYYY-MM-DD`);
    const first = exceptions.findIndex((e) => sameTarget(e, t) && e.allow === allow);
    if (first !== -1)
      fail(kp, `${kp} is a second exception allowing ${allow} for ${describeTarget(t)}, after exceptions[${first}]`);
    exceptions.push({
      ...t,
      allow,
      reason,
      expires,
      line: lineOf(kp)
    });
  }
  return { version: 1, mode, limits, exceptions, path };
}
function parsePolicy(text, path) {
  const { value, lineOf } = parseYamlSubset(text, path);
  return validatePolicy(value, path, lineOf);
}
var DAY_MS = 864e5;
var dayOf = (date) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
function exceptionState(e, today) {
  if (!isDate(today)) throw new Error(`today must be a date, YYYY-MM-DD, not "${today}"`);
  if (!isDate(e.expires)) throw new Error(`an exception's expires must be a date, YYYY-MM-DD, not "${e.expires}"`);
  const ahead = dayOf(e.expires) - dayOf(today);
  if (ahead < 0) return "expired";
  if (ahead > EXCEPTION_MAX_DAYS) return "too_long";
  return "in_force";
}

// ../../packages/eval-core/src/acceptances.ts
var GRAY_WORDS = {
  accepted: "accepted by the label",
  exception: "passed by an exception",
  no_baseline: "no baseline",
  warn_mode: "warn mode"
};
async function recordAcceptance(api, runId, d, q = {}) {
  const made = acceptanceOf(d, {
    runId,
    ...q.pullRequest ? { pullRequest: q.pullRequest } : {},
    ...q.baselineRunId ? { baselineRunId: q.baselineRunId } : {}
  });
  if (!made) return;
  const log = q.log ?? (() => {
  });
  const unrecorded = `this result (gray: ${GRAY_WORDS[made.body.why] ?? made.body.why}) wasn't recorded on the run`;
  let answer;
  try {
    answer = await api.createAcceptance(runId, made.body, made.idempotencyKey, q.signal);
  } catch (e) {
    if (!(e instanceof FormylError)) throw e;
    log(`warning: ${unrecorded}: ${e.message}`);
    return;
  }
  const body = answer.body ?? {};
  const code2 = typeof body.error === "string" ? body.error : void 0;
  if (answer.status === 404)
    log(
      `note: ${unrecorded}: api answered 404 ${code2 ?? "not_found"}; an api before public-api 1.38.0 doesn't record results that passed without proof`
    );
  else if (answer.status === 409)
    log(
      `warning: ${unrecorded}: it holds ${typeof body.limit === "number" ? body.limit : "the most"} acceptances, the most a run may (409 ${code2 ?? "too_many_acceptances"})`
    );
}
var ACCEPTANCE_TEXT_LIMIT = 1e3;
var ACCEPTANCE_FAILURES_LIMIT = 200;
function capText(text) {
  if (text.length <= ACCEPTANCE_TEXT_LIMIT) return text;
  let end = ACCEPTANCE_TEXT_LIMIT - 1;
  const last = text.charCodeAt(end - 1);
  if (last >= 55296 && last <= 56319) end--;
  return `${text.slice(0, end)}\u2026`;
}
function acceptanceOf(d, q) {
  if (d.colour !== "gray" || d.why === "not_provable") return null;
  const why = d.why;
  const first = d.excepted[0]?.exception;
  const by = why === "accepted" ? { kind: "label", login: d.acceptedBy ?? "" } : why === "exception" ? { kind: "exception", path: d.policyPath ?? POLICY_FILE, line: first?.line ?? null } : null;
  const failures = [...d.failures, ...d.excepted.map((x) => x.failure)].slice(0, ACCEPTANCE_FAILURES_LIMIT).map((f) => ({ ...f, text: capText(f.text) }));
  const body = {
    why,
    by,
    pullRequest: q.pullRequest ?? null,
    baselineRunId: q.baselineRunId ?? null,
    failures
  };
  const keyed = [
    q.runId,
    why,
    q.pullRequest?.headSha ?? null,
    by,
    failures.map((f) => ({ target: f.target, kind: f.kind }))
  ];
  const idempotencyKey = createHash2("sha256").update(JSON.stringify(keyed), "utf8").digest("hex");
  return { body, idempotencyKey };
}

// ../../node_modules/.pnpm/openapi-fetch@0.17.0/node_modules/openapi-fetch/dist/index.mjs
var PATH_PARAM_RE = /\{[^{}]+\}/g;
var supportsRequestInitExt = () => {
  return typeof process === "object" && Number.parseInt(process?.versions?.node?.substring(0, 2)) >= 18 && process.versions.undici;
};
function randomID() {
  return Math.random().toString(36).slice(2, 11);
}
function createClient(clientOptions) {
  let {
    baseUrl = "",
    Request: CustomRequest = globalThis.Request,
    fetch: baseFetch = globalThis.fetch,
    querySerializer: globalQuerySerializer,
    bodySerializer: globalBodySerializer,
    pathSerializer: globalPathSerializer,
    headers: baseHeaders,
    requestInitExt = void 0,
    ...baseOptions
  } = { ...clientOptions };
  requestInitExt = supportsRequestInitExt() ? requestInitExt : void 0;
  baseUrl = removeTrailingSlash(baseUrl);
  const globalMiddlewares = [];
  async function coreFetch(schemaPath, fetchOptions) {
    const {
      baseUrl: localBaseUrl,
      fetch = baseFetch,
      Request = CustomRequest,
      headers,
      params = {},
      parseAs = "json",
      querySerializer: requestQuerySerializer,
      bodySerializer = globalBodySerializer ?? defaultBodySerializer,
      pathSerializer: requestPathSerializer,
      body,
      middleware: requestMiddlewares = [],
      ...init
    } = fetchOptions || {};
    let finalBaseUrl = baseUrl;
    if (localBaseUrl) {
      finalBaseUrl = removeTrailingSlash(localBaseUrl) ?? baseUrl;
    }
    let querySerializer = typeof globalQuerySerializer === "function" ? globalQuerySerializer : createQuerySerializer(globalQuerySerializer);
    if (requestQuerySerializer) {
      querySerializer = typeof requestQuerySerializer === "function" ? requestQuerySerializer : createQuerySerializer({
        ...typeof globalQuerySerializer === "object" ? globalQuerySerializer : {},
        ...requestQuerySerializer
      });
    }
    const pathSerializer = requestPathSerializer || globalPathSerializer || defaultPathSerializer;
    const serializedBody = body === void 0 ? void 0 : bodySerializer(
      body,
      // Note: we declare mergeHeaders() both here and below because it’s a bit of a chicken-or-egg situation:
      // bodySerializer() needs all headers so we aren’t dropping ones set by the user, however,
      // the result of this ALSO sets the lowest-priority content-type header. So we re-merge below,
      // setting the content-type at the very beginning to be overwritten.
      // Lastly, based on the way headers work, it’s not a simple “present-or-not” check becauase null intentionally un-sets headers.
      mergeHeaders(baseHeaders, headers, params.header)
    );
    const finalHeaders = mergeHeaders(
      // with no body, we should not to set Content-Type
      serializedBody === void 0 || // if serialized body is FormData; browser will correctly set Content-Type & boundary expression
      serializedBody instanceof FormData ? {} : {
        "Content-Type": "application/json"
      },
      baseHeaders,
      headers,
      params.header
    );
    const finalMiddlewares = [...globalMiddlewares, ...requestMiddlewares];
    const requestInit = {
      redirect: "follow",
      ...baseOptions,
      ...init,
      body: serializedBody,
      headers: finalHeaders
    };
    let id;
    let options;
    let request = new Request(
      createFinalURL(schemaPath, { baseUrl: finalBaseUrl, params, querySerializer, pathSerializer }),
      requestInit
    );
    let response;
    for (const key in init) {
      if (!(key in request)) {
        request[key] = init[key];
      }
    }
    if (finalMiddlewares.length) {
      id = randomID();
      options = Object.freeze({
        baseUrl: finalBaseUrl,
        fetch,
        parseAs,
        querySerializer,
        bodySerializer,
        pathSerializer
      });
      for (const m of finalMiddlewares) {
        if (m && typeof m === "object" && typeof m.onRequest === "function") {
          const result = await m.onRequest({
            request,
            schemaPath,
            params,
            options,
            id
          });
          if (result) {
            if (result instanceof Request) {
              request = result;
            } else if (result instanceof Response) {
              response = result;
              break;
            } else {
              throw new Error("onRequest: must return new Request() or Response() when modifying the request");
            }
          }
        }
      }
    }
    if (!response) {
      try {
        response = await fetch(request, requestInitExt);
      } catch (error2) {
        let errorAfterMiddleware = error2;
        if (finalMiddlewares.length) {
          for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
            const m = finalMiddlewares[i];
            if (m && typeof m === "object" && typeof m.onError === "function") {
              const result = await m.onError({
                request,
                error: errorAfterMiddleware,
                schemaPath,
                params,
                options,
                id
              });
              if (result) {
                if (result instanceof Response) {
                  errorAfterMiddleware = void 0;
                  response = result;
                  break;
                }
                if (result instanceof Error) {
                  errorAfterMiddleware = result;
                  continue;
                }
                throw new Error("onError: must return new Response() or instance of Error");
              }
            }
          }
        }
        if (errorAfterMiddleware) {
          throw errorAfterMiddleware;
        }
      }
      if (finalMiddlewares.length) {
        for (let i = finalMiddlewares.length - 1; i >= 0; i--) {
          const m = finalMiddlewares[i];
          if (m && typeof m === "object" && typeof m.onResponse === "function") {
            const result = await m.onResponse({
              request,
              response,
              schemaPath,
              params,
              options,
              id
            });
            if (result) {
              if (!(result instanceof Response)) {
                throw new Error("onResponse: must return new Response() when modifying the response");
              }
              response = result;
            }
          }
        }
      }
    }
    const contentLength = response.headers.get("Content-Length");
    if (response.status === 204 || request.method === "HEAD" || contentLength === "0" && !response.headers.get("Transfer-Encoding")?.includes("chunked")) {
      return response.ok ? { data: void 0, response } : { error: void 0, response };
    }
    if (response.ok) {
      const getResponseData = async () => {
        if (parseAs === "stream") {
          return response.body;
        }
        if (parseAs === "json" && !contentLength) {
          const raw = await response.text();
          return raw ? JSON.parse(raw) : void 0;
        }
        return await response[parseAs]();
      };
      return { data: await getResponseData(), response };
    }
    let error = await response.text();
    try {
      error = JSON.parse(error);
    } catch {
    }
    return { error, response };
  }
  return {
    request(method, url, init) {
      return coreFetch(url, { ...init, method: method.toUpperCase() });
    },
    /** Call a GET endpoint */
    GET(url, init) {
      return coreFetch(url, { ...init, method: "GET" });
    },
    /** Call a PUT endpoint */
    PUT(url, init) {
      return coreFetch(url, { ...init, method: "PUT" });
    },
    /** Call a POST endpoint */
    POST(url, init) {
      return coreFetch(url, { ...init, method: "POST" });
    },
    /** Call a DELETE endpoint */
    DELETE(url, init) {
      return coreFetch(url, { ...init, method: "DELETE" });
    },
    /** Call a OPTIONS endpoint */
    OPTIONS(url, init) {
      return coreFetch(url, { ...init, method: "OPTIONS" });
    },
    /** Call a HEAD endpoint */
    HEAD(url, init) {
      return coreFetch(url, { ...init, method: "HEAD" });
    },
    /** Call a PATCH endpoint */
    PATCH(url, init) {
      return coreFetch(url, { ...init, method: "PATCH" });
    },
    /** Call a TRACE endpoint */
    TRACE(url, init) {
      return coreFetch(url, { ...init, method: "TRACE" });
    },
    /** Register middleware */
    use(...middleware) {
      for (const m of middleware) {
        if (!m) {
          continue;
        }
        if (typeof m !== "object" || !("onRequest" in m || "onResponse" in m || "onError" in m)) {
          throw new Error("Middleware must be an object with one of `onRequest()`, `onResponse() or `onError()`");
        }
        globalMiddlewares.push(m);
      }
    },
    /** Unregister middleware */
    eject(...middleware) {
      for (const m of middleware) {
        const i = globalMiddlewares.indexOf(m);
        if (i !== -1) {
          globalMiddlewares.splice(i, 1);
        }
      }
    }
  };
}
function serializePrimitiveParam(name, value, options) {
  if (value === void 0 || value === null) {
    return "";
  }
  if (typeof value === "object") {
    throw new Error(
      "Deeply-nested arrays/objects aren\u2019t supported. Provide your own `querySerializer()` to handle these."
    );
  }
  return `${name}=${options?.allowReserved === true ? value : encodeURIComponent(value)}`;
}
function serializeObjectParam(name, value, options) {
  if (!value || typeof value !== "object") {
    return "";
  }
  const values = [];
  const joiner = {
    simple: ",",
    label: ".",
    matrix: ";"
  }[options.style] || "&";
  if (options.style !== "deepObject" && options.explode === false) {
    for (const k in value) {
      values.push(k, options.allowReserved === true ? value[k] : encodeURIComponent(value[k]));
    }
    const final2 = values.join(",");
    switch (options.style) {
      case "form": {
        return `${name}=${final2}`;
      }
      case "label": {
        return `.${final2}`;
      }
      case "matrix": {
        return `;${name}=${final2}`;
      }
      default: {
        return final2;
      }
    }
  }
  for (const k in value) {
    const finalName = options.style === "deepObject" ? `${name}[${k}]` : k;
    values.push(serializePrimitiveParam(finalName, value[k], options));
  }
  const final = values.join(joiner);
  return options.style === "label" || options.style === "matrix" ? `${joiner}${final}` : final;
}
function serializeArrayParam(name, value, options) {
  if (!Array.isArray(value)) {
    return "";
  }
  if (options.explode === false) {
    const joiner2 = { form: ",", spaceDelimited: "%20", pipeDelimited: "|" }[options.style] || ",";
    const final = (options.allowReserved === true ? value : value.map((v) => encodeURIComponent(v))).join(joiner2);
    switch (options.style) {
      case "simple": {
        return final;
      }
      case "label": {
        return `.${final}`;
      }
      case "matrix": {
        return `;${name}=${final}`;
      }
      // case "spaceDelimited":
      // case "pipeDelimited":
      default: {
        return `${name}=${final}`;
      }
    }
  }
  const joiner = { simple: ",", label: ".", matrix: ";" }[options.style] || "&";
  const values = [];
  for (const v of value) {
    if (options.style === "simple" || options.style === "label") {
      values.push(options.allowReserved === true ? v : encodeURIComponent(v));
    } else {
      values.push(serializePrimitiveParam(name, v, options));
    }
  }
  return options.style === "label" || options.style === "matrix" ? `${joiner}${values.join(joiner)}` : values.join(joiner);
}
function createQuerySerializer(options) {
  return function querySerializer(queryParams) {
    const search = [];
    if (queryParams && typeof queryParams === "object") {
      for (const name in queryParams) {
        const value = queryParams[name];
        if (value === void 0 || value === null) {
          continue;
        }
        if (Array.isArray(value)) {
          if (value.length === 0) {
            continue;
          }
          search.push(
            serializeArrayParam(name, value, {
              style: "form",
              explode: true,
              ...options?.array,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        if (typeof value === "object") {
          search.push(
            serializeObjectParam(name, value, {
              style: "deepObject",
              explode: true,
              ...options?.object,
              allowReserved: options?.allowReserved || false
            })
          );
          continue;
        }
        search.push(serializePrimitiveParam(name, value, options));
      }
    }
    return search.join("&");
  };
}
function defaultPathSerializer(pathname, pathParams) {
  let nextURL = pathname;
  for (const match of pathname.match(PATH_PARAM_RE) ?? []) {
    let name = match.substring(1, match.length - 1);
    let explode = false;
    let style = "simple";
    if (name.endsWith("*")) {
      explode = true;
      name = name.substring(0, name.length - 1);
    }
    if (name.startsWith(".")) {
      style = "label";
      name = name.substring(1);
    } else if (name.startsWith(";")) {
      style = "matrix";
      name = name.substring(1);
    }
    if (!pathParams || pathParams[name] === void 0 || pathParams[name] === null) {
      continue;
    }
    const value = pathParams[name];
    if (Array.isArray(value)) {
      nextURL = nextURL.replace(match, serializeArrayParam(name, value, { style, explode }));
      continue;
    }
    if (typeof value === "object") {
      nextURL = nextURL.replace(match, serializeObjectParam(name, value, { style, explode }));
      continue;
    }
    if (style === "matrix") {
      nextURL = nextURL.replace(match, `;${serializePrimitiveParam(name, value)}`);
      continue;
    }
    nextURL = nextURL.replace(match, style === "label" ? `.${encodeURIComponent(value)}` : encodeURIComponent(value));
  }
  return nextURL;
}
function defaultBodySerializer(body, headers) {
  if (body instanceof FormData) {
    return body;
  }
  if (headers) {
    const contentType = headers.get instanceof Function ? headers.get("Content-Type") ?? headers.get("content-type") : headers["Content-Type"] ?? headers["content-type"];
    if (contentType === "application/x-www-form-urlencoded") {
      return new URLSearchParams(body).toString();
    }
  }
  return JSON.stringify(body);
}
function createFinalURL(pathname, options) {
  let finalURL = `${options.baseUrl}${pathname}`;
  if (options.params?.path) {
    finalURL = options.pathSerializer(finalURL, options.params.path);
  }
  let search = options.querySerializer(options.params.query ?? {});
  if (search.startsWith("?")) {
    search = search.substring(1);
  }
  if (search) {
    finalURL += `?${search}`;
  }
  return finalURL;
}
function mergeHeaders(...allHeaders) {
  const finalHeaders = new Headers();
  for (const h of allHeaders) {
    if (!h || typeof h !== "object") {
      continue;
    }
    const iterator = h instanceof Headers ? h.entries() : Object.entries(h);
    for (const [k, v] of iterator) {
      if (v === null) {
        finalHeaders.delete(k);
      } else if (Array.isArray(v)) {
        for (const v2 of v) {
          finalHeaders.append(k, v2);
        }
      } else if (v !== void 0) {
        finalHeaders.set(k, v);
      }
    }
  }
  return finalHeaders;
}
function removeTrailingSlash(url) {
  if (url.endsWith("/")) {
    return url.substring(0, url.length - 1);
  }
  return url;
}

// ../../packages/public-client/src/index.ts
function createPublicClient(options = {}) {
  const { token, ...rest } = options;
  return createClient({
    baseUrl: "https://api.formyl.ai",
    ...rest,
    headers: { ...token ? { authorization: `Bearer ${token}` } : {}, ...rest.headers }
  });
}

// ../../packages/eval-core/src/terminal.ts
var UNSAFE = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu;
var hex4 = (unit) => unit.toString(16).padStart(4, "0");
function terminalText(text) {
  return text.replace(UNSAFE, (c) => {
    const cp = c.codePointAt(0) ?? 0;
    return cp > 65535 ? `\\u{${cp.toString(16)}}` : `\\u${hex4(cp)}`;
  });
}
function terminalLines(text) {
  return text.split("\n").map(terminalText).join("\n");
}

// ../../packages/eval-core/src/words.ts
var signed = (n) => n === null || n === void 0 ? "\u2013" : `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${fmt(Math.abs(n))}`;
function fmt(n) {
  if (n === 0) return "0";
  if (Math.abs(n) >= 1e3) return n.toFixed(0);
  return String(Number(n.toPrecision(3)));
}
var interval = (v) => v.low === null ? "\u2013" : `[${signed(v.low)}, ${signed(v.high)}]`;
var describeVerdict = (v, level = 0.95) => `mean change ${signed(v.mean)}, ${intervalLevelText(level)} interval ${interval(v)} over ${v.n} cases, sign test p ${fmt(v.signTest.p)}`;
var levelText = (level) => `${(level * 100).toFixed(1)}%`;
var intervalLevelText = (level = 0.95) => level === 0.95 ? "95%" : levelText(level);
var significanceText = (level = 0.95) => level === 0.95 ? `${SIGNIFICANCE * 100}%` : `${((1 - level) * 100).toFixed(1)}%`;
function worseEarly(name, v, at2, points, beyond, unit = points ? " points" : "") {
  const num = (x) => {
    const t = digitsOf(x * (points ? 100 : 1), points, points ? 1 : 3);
    return Number(t) === 0 ? t : `${x > 0 ? "+" : "\u2212"}${t}`;
  };
  const left = at2.budget - at2.n;
  const between = v.low === null || v.high === null ? "" : ` Between ${num(v.low)} and ${num(v.high)}`;
  return `${name}: worse, stopped early at ${at2.n} of ${at2.budget} cases.${between}${unit} on a ${levelText(at2.level)} interval${beyond === null ? "" : `, beyond your limit of ${beyond}`}. The other ${left} ${left === 1 ? "case" : "cases"} weren't run.`;
}
function directionWords(m) {
  const lower = m.direction === "lower_is_better";
  if (m.directionSource === void 0) return lower ? " (lower is better)" : "";
  const words = lower ? " (lower is better)" : " (higher is better)";
  return m.directionSource === "name" ? `${words} (guessed)` : words;
}
var metricKind = (m) => m.informational === true ? "informational" : m.directionSource === "unset" ? "unset" : "judged";
var shellWord = (word) => /^[A-Za-z0-9_./:@%+,-][A-Za-z0-9_./:@%+=,-]*$/.test(word) ? word : `'${word.replaceAll("'", "'\\''")}'`;
function setMetricCommand(project) {
  const p = project === void 0 ? "<project>" : shellWord(project);
  return project?.startsWith("-") === true ? `formyl projects set-metric --direction higher|lower|informational -- ${p} <name>` : `formyl projects set-metric ${p} <name> --direction higher|lower|informational`;
}
function verdictWord(v) {
  if (!v) return "not compared";
  if (v.kind === "within_noise") return "within noise";
  if (v.kind === "too_few") return `too few (<${MIN_CASES})`;
  return v.kind;
}
function trialsOf(comparison, candidate) {
  const c = candidate ?? comparison.candidates[0];
  return { baseline: comparison.baseline.trials, candidate: c?.run.trials ?? comparison.baseline.trials };
}
function trialsText(t) {
  const a = (n) => `${n} trial${n === 1 ? "" : "s"} a case`;
  return t.baseline === t.candidate ? a(t.baseline) : `${a(t.baseline)} in the baseline, ${t.candidate} in this run`;
}
function noiseCheck(v) {
  if (v?.kind !== "within_noise") return null;
  const interval2 = v.noiseBecause?.includes("interval") === true;
  const sign = v.noiseBecause?.includes("sign_test") === true;
  return interval2 && sign ? "both checks" : interval2 ? "interval" : sign ? "sign test" : null;
}
function describeNoise(v, trials, level = 0.95) {
  const check = noiseCheck(v);
  if (check === null) return describeVerdict(v, level);
  const { positive, negative, zero, p } = v.signTest;
  const tail = trials === void 0 ? "" : `, ${trialsText(trials)}`;
  if (positive === 0 && negative === 0) return `no case changed; ${v.n} cases${tail}`;
  const counts = `${positive} rose, ${negative} fell${zero > 0 ? `, ${zero} same` : ""}, p ${fmt(p)}`;
  const range = `the ${intervalLevelText(level)} interval ${interval(v)}`;
  const why = check === "interval" ? `${range} includes zero, though the sign test finds a shift (${counts})` : check === "sign test" ? `${range} excludes zero, but the sign test doesn't agree (${counts})` : `${range} includes zero, and the sign test finds no clear shift (${counts})`;
  return `${why}; mean change ${signed(v.mean)} over ${v.n} cases${tail}`;
}
function verdictCell(v) {
  const check = noiseCheck(v);
  return check === null ? verdictWord(v) : `${verdictWord(v)} (${check})`;
}
var NOISE_FOOTNOTE = "Within noise names the check that held it back: the interval (it includes zero), the sign test (it doesn't agree), or both.";
function digitsOf(x, points, digits) {
  const a = Math.abs(x);
  if (points) return a.toFixed(digits);
  if (a === 0) return "0";
  if (a >= 10 ** digits) return a.toFixed(0);
  return String(Number(a.toPrecision(digits)));
}
var orderMattered = (e) => e !== null && e !== void 0 && (e.low > 0 || e.high < 0);
function orderMatteredSentence(e, { points, unit }) {
  const start = points ? 1 : 3;
  const text = (x, digits) => points ? digitsOf(x * 100, true, digits) : digitsOf(x, false, digits);
  const end = (x) => {
    let digits = start;
    while (digits < start + 8 && x !== 0 && Number(text(x, digits)) === 0) digits++;
    return text(x, digits);
  };
  const [from, to] = [Math.abs(e.low), Math.abs(e.high)].sort((a, b) => a - b);
  const u = points ? " points" : unit ? ` ${unit}` : "";
  return `The order mattered: the candidate measured ${end(Math.abs(e.mean))}${u} ${e.mean < 0 ? "less" : "more"} when it ran second (${end(from)} to ${end(to)}). The result over both orders is what's used.`;
}
var UNPAIRED_NOTE = "The order wasn't controlled: the runs were made separately.";
function orderLines(c) {
  const metric = (m) => orderMattered(m.orderEffect) ? [`${m.metric}: ${orderMatteredSentence(m.orderEffect, { points: false, unit: m.unit ?? null })}`] : [];
  return [
    ...c.metrics.filter((m) => metricKind(m) !== "informational").flatMap(metric),
    ...c.scorers.flatMap(
      (s) => orderMattered(s.orderEffect) ? [`${s.scorer.name}: ${orderMatteredSentence(s.orderEffect, { points: s.valueType === "boolean" })}`] : []
    ),
    ...c.metrics.filter((m) => metricKind(m) === "informational").flatMap(metric)
  ];
}
var TOTALS_HEADING = "Totals across cases, not verdicts (a case counts in proportion to its denominator):";
var grouped = (digits) => /^\d+$/.test(digits) ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : digits;
var minus = (n, text) => n < 0 ? `\u2212${text}` : text;
function totalText(n) {
  if (n === 0) return "0";
  const a = Math.abs(n);
  const text = Number(a.toPrecision(3)) >= 1e3 ? grouped(a.toFixed(0)) : a.toPrecision(3);
  return minus(n, text);
}
var percentText = (x) => `${x > 0 ? "+" : x < 0 ? "\u2212" : ""}${Math.abs(x * 100).toFixed(1)}%`;
var shareText = (x) => x === null ? "\u2013" : `${(x * 100).toFixed(1)}%`;
function pooledChange(p) {
  if (p.change.value !== null) return percentText(p.change.value);
  return p.difference && p.difference.value !== null ? signed(p.difference.value) : "\u2013";
}
function pooledInterval(p) {
  if (p.reason === "too_few") return `too few cases for an interval (<${MIN_CASES})`;
  if (p.reason !== null && p.reason !== void 0) return "\u2013";
  const ends = p.change.value === null ? p.difference : p.change;
  if (!ends || ends.low === null || ends.high === null) return "\u2013";
  return p.change.value === null ? `[${signed(ends.low)}, ${signed(ends.high)}]` : `[${percentText(ends.low)}, ${percentText(ends.high)}]`;
}
function noTotalReason(p) {
  const t = terminalText;
  if (p.reason === "no_cases") return "no case has both parts in both runs";
  if (p.reason === "no_denominator") {
    const where2 = p.baseline?.total === null && p.candidate?.total === null ? "both runs" : p.candidate?.total === null ? "this run" : "the baseline";
    return `no total (${t(p.denominator)} sums to 0 in ${where2})`;
  }
  if (p.baseline === null || p.candidate === null) return `not computed (${t(p.reason ?? "unknown")})`;
  return null;
}
function totalLine(m) {
  const p = m.pooled;
  if (!p) return null;
  const t = terminalText;
  const head = `  ${t(m.metric)} = ${t(p.numerator)} / ${t(p.denominator)}:`;
  const why = noTotalReason(p);
  if (why !== null) return `${head} ${why}`;
  if (p.baseline === null || p.candidate === null) return null;
  const total = (s) => s.total === null ? "\u2013" : totalText(s.total);
  const change = pooledChange(p);
  const interval2 = pooledInterval(p);
  const left = p.leftOut > 0 ? `, ${p.leftOut} trial${p.leftOut === 1 ? "" : "s"} left out` : "";
  return `${head} ${total(p.baseline)} \u2192 ${total(p.candidate)}${m.unit ? ` ${t(m.unit)}` : ""}, ${change} ${p.reason === "too_few" ? `(${interval2})` : interval2}, ${p.cases} case${p.cases === 1 ? "" : "s"}${left}`;
}
function fewCasesNote(p) {
  if (p.cases < MIN_CASES || p.effectiveCases === null || p.effectiveCases >= MIN_CASES) return null;
  return `Most of the ${terminalText(p.denominator)} is in a few cases (about ${Math.round(p.effectiveCases)} cases' worth), so this total and its interval rest on them.`;
}
var casesOf = (n) => `${n} case${n === 1 ? "" : "s"}`;
function notComparableReason(reason, candidate, baseline) {
  const t = terminalText;
  if (reason === "other_version") {
    const counts = candidate.caseCount === baseline.caseCount ? `v${candidate.version}, not v${baseline.version} (${casesOf(candidate.caseCount)} each)` : `v${candidate.version} with ${casesOf(candidate.caseCount)}, not v${baseline.version} with ${baseline.caseCount === 1 ? casesOf(1) : baseline.caseCount}`;
    return `another version of ${t(candidate.name)}: ${counts}`;
  }
  if (reason === "other_dataset") return `another dataset: ${t(candidate.name)}, not ${t(baseline.name)}`;
  if (reason === "other_project") return "a run of another project";
  if (reason === "failed") return "the run failed";
  return `formyl can't compare it with the baseline (${t(reason)})`;
}
function notComparableLine(candidateName, baselineName, reasonText) {
  return `${terminalText(candidateName)} can't be compared with ${terminalText(baselineName)}: ${reasonText}`;
}
function describeNotComparable(what, body) {
  const b = body;
  if (b?.error !== "dataset_versions_differ" || !Array.isArray(b.runs)) return null;
  const readable = (r) => {
    const x = r;
    return typeof x?.name === "string" && typeof x.dataset?.name === "string" && typeof x.dataset.version === "number" && typeof x.dataset.caseCount === "number" && Array.isArray(x.reasons);
  };
  if (!b.runs.every(readable)) return null;
  const [base, ...others] = b.runs;
  if (!base) return null;
  const lines = others.filter((r) => r.reasons.length > 0).map(
    (r) => notComparableLine(
      r.name,
      base.name,
      r.reasons.map((x) => notComparableReason(String(x), r.dataset, base.dataset)).join("; ")
    )
  );
  if (lines.length === 0) return null;
  return `${what}: ${lines.join("; ")} (422 dataset_versions_differ)`;
}
function cut40(s) {
  const chars = Array.from(s);
  return chars.length > 40 ? `${chars.slice(0, 40).join("")}\u2026` : s;
}
function settingsChanges(diffs, style, esc = (s) => s) {
  const value = (v) => v === null ? "not set" : esc(cut40(String(v)));
  return diffs.filter((d) => d.warns === true).map((d) => {
    const change = `${value(d.baseline)} \u2192 ${value(d.candidate)}`;
    return style === "arrow" ? `${esc(cut40(d.key))} ${change}` : `${esc(cut40(d.key))} (${change})`;
  });
}
function settingsLine(c, esc = (s) => s) {
  if (!c.baselineRecorded && !c.candidateRecorded) return null;
  if (!c.baselineRecorded || !c.candidateRecorded)
    return `Settings: ${c.baselineRecorded ? "this run" : "the baseline"} didn't record them, so formyl can't say whether they differ.`;
  const changes = settingsChanges(c.diffs ?? [], "arrow", esc);
  return changes.length === 0 ? null : `Settings differ from the baseline and could skew this comparison: ${changes.join(", ")}`;
}
function comparisonSettingsLine(comparison, c, esc) {
  if (comparison.baseline.environment === void 0 && c.run.environment === void 0 && c.environmentDiffers === void 0)
    return null;
  return settingsLine(
    {
      baselineRecorded: (comparison.baseline.environment ?? null) !== null,
      candidateRecorded: (c.run.environment ?? null) !== null,
      diffs: c.environmentDiffers ?? null
    },
    esc
  );
}

// ../../packages/eval-core/src/api.ts
var RETRY_STATUSES = /* @__PURE__ */ new Set([429, 500, 502, 503, 504]);
var TRIES = 6;
var MAX_WAIT_MS = 6e4;
var ApiError = class extends FormylError {
  status;
  body;
  /** The wait the answer's Retry-After asked for, when it had one (a 429 or a 503 `busy`, say). */
  retryAfterMs;
  constructor(message2, status, body, retryAfterMs2) {
    super(message2);
    this.status = status;
    this.body = body;
    this.retryAfterMs = retryAfterMs2;
  }
  get code() {
    const error = this.body?.error;
    return typeof error === "string" ? error : void 0;
  }
};
var ComparisonRefused = class extends ApiError {
};
var NOT_SENT = /* @__PURE__ */ new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"]);
function unreachable(message2, timedOut, sent) {
  const e = new FormylError(message2);
  e.unreachable = { timedOut, sent };
  return e;
}
var MIN_TRY_MS = 1e3;
function neverSent(error) {
  const cause = error.cause;
  const codes = [cause?.code, ...(cause?.errors ?? []).map((e) => e.code)].filter((c) => c !== void 0);
  return codes.length > 0 && codes.every((c) => NOT_SENT.has(String(c)));
}
function retryAfterMs(response) {
  const value = response.headers.get("retry-after");
  if (!value || !/^\d+$/.test(value.trim())) return void 0;
  return Math.min(Number(value) * 1e3, MAX_WAIT_MS);
}
function describeRefusal(what, status, body, unauthorized) {
  if (status === 422) {
    const words = describeNotComparable(what, body);
    if (words !== null) return words;
  }
  const code2 = body?.error;
  const text = typeof body === "string" ? body : JSON.stringify(body ?? null);
  const detail = text.length > 1e3 ? `${text.slice(0, 1e3)}\u2026` : text;
  if (status === 401 && unauthorized) return `${what}: ${unauthorized} (401 ${code2 ?? "unauthorized"})`;
  if (status === 401)
    return `${what}: FORMYL_API_KEY was refused (401 ${code2 ?? "unauthorized"}). Check the key, and that FORMYL_API_URL is the API it was made for.`;
  if (status === 403 && code2 === "forbidden_scope")
    return `${what}: the API key lacks a scope this needs (403 forbidden_scope). formyl eval, formyl upload and evaluate() need a key with the read and write scopes.`;
  if (status === 403 && code2 === "forbidden_project")
    return `${what}: the API key is limited to another project (403 forbidden_project).`;
  return `${what}: ${status} ${detail}`;
}
function createApi(options) {
  const apiTries = options.retry?.tries ?? TRIES;
  const maxWait = options.retry?.maxWaitMs ?? MAX_WAIT_MS;
  const apiTryTimeout = options.retry?.tryTimeoutMs;
  const apiBudget = options.retry?.budgetMs;
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const sleep2 = options.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const client = createPublicClient({
    baseUrl,
    token: options.apiKey,
    ...options.headers ? { headers: options.headers } : {},
    // Bound late, so a replacement of globalThis.fetch is used.
    fetch: options.fetch ?? ((input2) => globalThis.fetch(input2))
  });
  const sentUrls = /* @__PURE__ */ new WeakMap();
  client.use({
    onResponse({ request, response }) {
      sentUrls.set(response, response.url || request.url);
    }
  });
  const sentQuery = (response) => {
    const query = {};
    const url = sentUrls.get(response);
    if (url === void 0) return query;
    for (const [key, value] of new URL(url).searchParams) query[key] = [...query[key] ?? [], value];
    return query;
  };
  const pause = (ms, signal) => new Promise((resolve3) => {
    if (signal?.aborted) return resolve3();
    let timer;
    const done = () => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve3();
    };
    signal?.addEventListener("abort", done, { once: true });
    if (options.sleep) void options.sleep(ms).then(done);
    else timer = setTimeout(done, ms);
  });
  async function send(what, call, opts) {
    const tries = opts.tries ?? apiTries;
    const tryTimeout = opts.tryTimeoutMs ?? apiTryTimeout;
    const budget = opts.budgetMs ?? apiBudget;
    const stopped = () => {
      if (opts.signal?.aborted) throw new Interrupted(`${what}: interrupted`);
    };
    const started = Date.now();
    const left = () => budget === void 0 ? Number.POSITIVE_INFINITY : budget - (Date.now() - started);
    const again = (attempt, wait) => opts.retry && attempt < tries && (budget === void 0 || left() - wait >= MIN_TRY_MS);
    for (let attempt = 1; ; attempt++) {
      stopped();
      let sent;
      const tryMs = Math.min(tryTimeout ?? Number.POSITIVE_INFINITY, left());
      const deadline = Number.isFinite(tryMs) ? AbortSignal.timeout(Math.max(tryMs, 0)) : void 0;
      const signal = deadline && opts.signal ? AbortSignal.any([opts.signal, deadline]) : deadline ?? opts.signal;
      try {
        sent = await call(signal);
      } catch (error) {
        stopped();
        const cause = error.cause?.message;
        const timedOut = deadline?.aborted === true;
        const reason = timedOut ? `no answer within ${Math.round(tryMs)} ms` : [error.message, cause].filter(Boolean).join(": ");
        const wait2 = Math.min(1e3 * 2 ** (attempt - 1), maxWait);
        if (!timedOut && again(attempt, wait2)) {
          await pause(wait2, opts.signal);
          continue;
        }
        throw unreachable(
          `${what}: couldn't reach ${baseUrl} (${reason})`,
          deadline?.aborted === true,
          !(deadline?.aborted !== true && neverSent(error))
        );
      }
      const { response } = sent;
      const body = response.ok ? sent.data : sent.error;
      if (response.ok || opts.pass?.includes(response.status)) return { status: response.status, body, response };
      const asked = retryAfterMs(response);
      const wait = asked ?? Math.min(1e3 * 2 ** (attempt - 1), maxWait);
      if (RETRY_STATUSES.has(response.status) && (asked ?? 0) <= maxWait && again(attempt, wait)) {
        await pause(wait, opts.signal);
        continue;
      }
      const code2 = body?.error;
      const advice = options.refusal?.(response.status, typeof code2 === "string" ? code2 : void 0);
      throw new ApiError(
        advice === void 0 ? describeRefusal(what, response.status, body, options.unauthorized) : `${what}: ${advice}`,
        response.status,
        body,
        asked
      );
    }
  }
  const read = async (what, call) => (await send(what, call, { retry: true })).body;
  return {
    baseUrl,
    client,
    send,
    sentQuery,
    sleep: sleep2,
    pause,
    /**
     * The workspace's public ID (getMe), which the console's links carry (`?w=<publicId>`) to open in that workspace;
     * null when it can't be read. Asked once, for at most 10 s, never again: a link is printed without it rather than
     * wait or fail.
     */
    workspacePublicId: async () => {
      try {
        const signal = AbortSignal.timeout(1e4);
        const r = await send("reading the workspace", () => client.GET("/v1/me", { signal }), { retry: false });
        const id = r.body?.workspace?.publicId;
        return typeof id === "string" && id !== "" ? id : null;
      } catch {
        return null;
      }
    },
    listDatasets: (project) => read(
      "listing the datasets",
      () => client.GET("/v1/datasets", { params: { query: { project } } })
    ),
    listCases: (datasetId, version, cursor) => read(
      "reading the cases",
      () => client.GET("/v1/datasets/{datasetId}/versions/{version}/cases", {
        params: { path: { datasetId, version }, query: { limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    /** With `archived`, archived scorers are listed too (public-api 1.14.0; an older api lists them all anyway). */
    listScorers: (project, name, cursor, archived = false) => read(
      "listing the scorers",
      () => client.GET("/v1/scorers", {
        params: {
          query: {
            project,
            limit: 1e3,
            ...name ? { name } : {},
            ...archived ? { archived: true } : {},
            ...cursor ? { cursor } : {}
          }
        }
      })
    ),
    /** Never sent twice: a second createRun after a lost answer would make a second run. */
    createRun: async (body) => (await send("making the run", () => client.POST("/v1/runs", { body }), { retry: false })).body,
    getRun: (runId) => read(
      "reading the run",
      () => client.GET("/v1/runs/{runId}", { params: { path: { runId } } })
    ),
    listRuns: (query) => read(
      "listing the runs",
      () => client.GET("/v1/runs", { params: { query: { limit: 50, ...query } } })
    ),
    listOutputs: (runId, cursor) => read(
      "reading the run's outputs",
      () => client.GET("/v1/runs/{runId}/outputs", {
        params: { path: { runId }, query: { limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    listScores: (runId, scorer, cursor) => read(
      "reading the run's scores",
      () => client.GET("/v1/runs/{runId}/scores", {
        params: { path: { runId }, query: { scorer, limit: 1e3, ...cursor ? { cursor } : {} } }
      })
    ),
    /** Reserving again answers the same IDs, so it is safe to repeat. */
    createOutputs: (runId, outputs) => read(
      "reserving outputs",
      () => client.POST("/v1/runs/{runId}/outputs", { params: { path: { runId } }, body: { outputs } })
    ),
    /** Sent again with the same body and key after a lost answer: an output is completed once. */
    completeOutputs: (runId, outputs, key) => read(
      "completing outputs",
      () => client.PUT("/v1/runs/{runId}/outputs", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body: { outputs }
      })
    ),
    /** Sent again with the same body and key after a lost answer: a score is recorded once. */
    uploadScores: (runId, scores, key) => read(
      "uploading scores",
      () => client.POST("/v1/runs/{runId}/scores", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body: { scores }
      })
    ),
    /**
     * Records a result that passed without being proven (public-api 1.38.0). Sent again with the same body and key
     * after a lost answer: api answers the record it made, and records nothing new. A 404 (an api from before 1.38.0,
     * or no such run) and a 409 `too_many_acceptances` are answered, not thrown: recordAcceptance says them.
     */
    createAcceptance: (runId, body, key, signal) => send(
      "recording the result on the run",
      (signal2) => client.POST("/v1/runs/{runId}/acceptances", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body,
        ...signal2 ? { signal: signal2 } : {}
      }),
      { retry: true, pass: [404, 409], ...signal ? { signal } : {} }
    ),
    /**
     * Records a check's decision on the run (public-api 1.64.0). Sent again with the same body and key after a lost
     * answer: api answers the record it made (200), and records nothing new. A 404 (recording off, `decisions_off`; an
     * api from before 1.64.0, or no such run, `not_found`; or something that isn't formyl) is answered, not thrown:
     * writeRecord says what it was. `q` is send's per-call tries and deadlines, and the signal that stops it.
     */
    createDecision: (runId, body, key, q = {}) => send(
      "recording the decision on the run",
      (signal) => client.POST("/v1/runs/{runId}/decisions", {
        params: { path: { runId }, header: { "Idempotency-Key": key } },
        body,
        ...signal ? { signal } : {}
      }),
      { retry: true, pass: [404], ...q }
    ),
    /**
     * The run's decision records, newest first, as summaries (public-api 1.64.0); follow `nextCursor`. `signal` stops
     * it (Interrupted).
     */
    listDecisions: async (runId, cursor, limit = 100, signal) => (await send(
      "reading the run's decisions",
      (tried) => client.GET("/v1/runs/{runId}/decisions", {
        params: { path: { runId }, query: { limit, ...cursor ? { cursor } : {} } },
        ...tried ? { signal: tried } : {}
      }),
      { retry: true, ...signal ? { signal } : {} }
    )).body,
    /** One decision record, whole (public-api 1.64.0). `signal` stops it (Interrupted). */
    getDecision: async (decisionId, signal) => (await send(
      "reading the decision",
      (tried) => client.GET("/v1/decisions/{decisionId}", {
        params: { path: { decisionId } },
        ...tried ? { signal: tried } : {}
      }),
      { retry: true, ...signal ? { signal } : {} }
    )).body,
    /** The same status again changes nothing, so it is safe to repeat. */
    finishRun: (runId, status) => read(
      "finishing the run",
      () => client.POST("/v1/runs/{runId}/finish", { params: { path: { runId } }, body: { status } })
    )
  };
}
async function* paged(page, items) {
  let cursor = null;
  do {
    const answer = await page(cursor);
    for (const item of items(answer)) yield item;
    cursor = answer.nextCursor;
  } while (cursor);
}

// ../../packages/eval-core/src/gate.ts
var isNamed = (s, named2) => named2.includes(s.scorer.name) || named2.some((n) => n.toLowerCase() === s.scorer.id.toLowerCase());
function gate(c, named2, opts = {}) {
  const reasons = [];
  const notes = [];
  const failures = [];
  const worseLine = (name, v, points, today) => {
    const seq = opts.sequential;
    if (!seq) return today(describeVerdict(v));
    if (seq.last) return today(describeVerdict(v, seq.level));
    return worseEarly(name, v, seq, points, opts.beyondLimit?.(name, v) ?? null);
  };
  const fail = (reason, failure) => {
    reasons.push(reason);
    failures.push(failure);
  };
  const uncompared = (name, why, kind2, canonical = name) => {
    const allowed = typeof opts.allowUncompared === "function" ? opts.allowUncompared(name) : opts.allowUncompared ?? false;
    if (allowed) notes.push(`${why} (passed: ${opts.allowUncomparedName ?? "--allow-uncompared"})`);
    else
      fail(`${why}: the gate can't judge it`, {
        target: kind2 === "no_error_rate" ? null : { scorer: canonical },
        kind: kind2
      });
  };
  for (const name of named2) {
    const scorers = c.scorers.filter((s) => isNamed(s, [name]));
    const both = scorers.find((s) => s.presentIn === "both");
    const lacking = opts.missing?.find(
      (m) => m.scorer.name === name || m.scorer.id.toLowerCase() === name.toLowerCase()
    );
    const canonical = (both ?? scorers[0])?.scorer.name ?? lacking?.scorer.name ?? name;
    if (lacking && lacking.missing > 0)
      uncompared(
        name,
        `${name}: ${lacking.missing} of this run's ${lacking.ok} ok outputs have no score from it`,
        "missing",
        canonical
      );
    if (!both) {
      const where2 = new Set(scorers.map((s) => s.presentIn));
      uncompared(
        name,
        where2.has("candidate") ? `${name} is not compared: the baseline has no scorer of this definition (a changed scorer is a new scorer)` : where2.has("baseline") ? `${name} is not compared: this run has no scorer of this definition` : `${name} is not compared: neither run has it`,
        "not_judged",
        canonical
      );
      continue;
    }
    const v = both.verdict;
    if (!v) {
      if (both.valueType === "label") notes.push(`${name} is a label scorer: compared by counts, with no verdict`);
      else uncompared(name, `${name} has no verdict`, "not_judged", canonical);
    } else if (v.kind === "worse")
      fail(
        worseLine(both.scorer.name, v, both.valueType === "boolean", (d) => `${both.scorer.name} is worse: ${d}`),
        {
          target: { scorer: both.scorer.name },
          kind: "worse"
        }
      );
    else if (v.kind === "too_few") {
      if (c.cases.matched >= MIN_CASES)
        uncompared(
          name,
          `${both.scorer.name}: too few cases to tell (${v.n} compared of ${c.cases.matched} matched; the rest lack usable scores in a run: ${both.missing} missing, ${both.errored} errored, both runs together)`,
          "missing",
          canonical
        );
      else
        notes.push(`${both.scorer.name}: too few cases to tell (${c.cases.matched} matched, fewer than ${MIN_CASES})`);
    } else if (v.kind === "within_noise")
      notes.push(`${both.scorer.name} is within noise: ${describeNoise(v, opts.trials, opts.sequential?.level)}`);
  }
  const errors = c.metrics.find((m) => m.builtIn && m.metric === "agent_error_rate");
  if (!errors?.verdict) uncompared("agent_error_rate", "agent_error_rate is not in the comparison", "no_error_rate");
  else if (errors.verdict.kind === "worse")
    fail(
      worseLine(
        "agent_error_rate",
        errors.verdict,
        false,
        (d) => `agent_error_rate is worse (the agent failed more often): ${d}`
      ),
      {
        target: { metric: "agent_error_rate" },
        kind: "worse"
      }
    );
  return { failed: reasons.length > 0, reasons, notes, failures };
}

// ../../packages/eval-core/src/decide.ts
var POLICY_CHANGED = `This changes ${POLICY_FILE}'s limits; they apply after merge.`;
var OLD_API_NOTE = "This api doesn't answer limit bounds yet, so limits were judged on the 95% interval, as before.";
var LIMITS_NOT_TESTED = "Limits not tested: there's no baseline of this dataset version yet. This pull request can merge; the check is gray, not green.";
var matches = (s, name) => s.scorer.name === name || s.scorer.id.toLowerCase() === name.toLowerCase();
var nameOf = targetName;
var informational = (m) => m?.informational === true;
var unsetDirection = (m) => !informational(m) && m?.directionSource === "unset";
function setDirection(metric, project) {
  const words = `${project === void 0 ? "<project>" : shellWord(project)} ${shellWord(metric)}`;
  const dash = metric.startsWith("-") || project?.startsWith("-") === true;
  return dash ? `direction not set: set it with formyl projects set-metric --direction higher|lower -- ${words}` : `direction not set: set it with formyl projects set-metric ${words} --direction higher|lower`;
}
var count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
function limitedNames(policy) {
  const scorers = [];
  const metrics = [];
  const shares = [];
  for (const l of policy?.limits ?? []) {
    const share = shareOf(l);
    if ("scorer" in l) scorers.push(l.scorer);
    else if (share) shares.push({ metric: l.metric, ...share });
    else metrics.push(l.metric);
  }
  return { scorers, metrics, shares };
}
var shareIn = (c, t) => {
  const s = shareOf(t);
  if (!s || !("metric" in t)) return void 0;
  return c.shares?.find((x) => x.metric === t.metric && x.side === s.side && x.threshold === s.threshold);
};
function judged(target, limit, direction, points, v, unset = false, gain = null) {
  const base = { target, limit, direction, points, unset, gain, outside: [], outOfScale: false };
  const none = { bound: null, mean: null, n: 0, farBound: null, intervalBound: null, intervalFarBound: null };
  if (v === void 0) return { ...base, proven: false, why: "missing", judgedOn: "not_computed", ...none };
  if (v === null) return { ...base, proven: false, why: "no_verdict", judgedOn: "not_computed", ...none };
  const higher = direction === "higher_is_better";
  const intervalBound = higher ? v.low : v.high;
  const intervalFarBound = gain === null ? null : higher ? v.high : v.low;
  const because = v.limitBoundBecause ?? null;
  const judgedOn = !("limitBound" in v) ? "interval" : v.limitBound ? "limit_bound" : because === null || because === "values_out_of_range" ? "no_range" : because === "too_many_values" ? "too_many_values" : "not_computed";
  const outOfScale = judgedOn === "no_range" && because === "values_out_of_range";
  const lb = judgedOn === "limit_bound" ? v.limitBound : null;
  const bound = lb ? higher ? lb.low : lb.high : intervalBound;
  const farBound = gain === null ? null : lb ? higher ? lb.high : lb.low : intervalFarBound;
  const seen = { bound, mean: v.mean, n: v.n, farBound, intervalBound, intervalFarBound, judgedOn, outOfScale };
  if (v.kind === "too_few" || v.n < MIN_CASES) return { ...base, proven: false, why: "too_few", ...seen };
  if (judgedOn === "not_computed" || bound === null || gain !== null && farBound === null)
    return { ...base, proven: false, why: "no_verdict", ...seen };
  const lossIn = higher ? bound > -limit : bound < limit;
  const gainIn = gain === null || (higher ? farBound < gain : farBound > -gain);
  const lowIn = higher ? lossIn : gainIn;
  const highIn = higher ? gainIn : lossIn;
  const outside = [...lowIn ? [] : ["low"], ...highIn ? [] : ["high"]];
  const inside = lossIn && gainIn;
  const proven = inside && !grayAtBest(judgedOn);
  return { ...base, proven, why: inside ? "within" : "outside", ...seen, outside };
}
var grayAtBest = (j) => j === "no_range" || j === "too_many_values";
var passesGray = (l) => grayAtBest(l.judgedOn) && l.why === "within";
function sizeLimited(l) {
  if (l.judgedOn !== "limit_bound" || l.proven || l.why !== "outside" || l.n < MIN_CASES) return false;
  if (l.intervalBound === null) return false;
  const higher = l.direction === "higher_is_better";
  const lossIn = higher ? l.intervalBound > -l.limit : l.intervalBound < l.limit;
  if (l.gain === null) return lossIn;
  if (l.intervalFarBound === null) return false;
  return lossIn && (higher ? l.intervalFarBound < l.gain : l.intervalFarBound > -l.gain);
}
var couldMiss = (n) => `${count(n, "case")} could miss a failure on 1 case in ${missableOneIn(n)}.`;
function noRangeEnding(l, kind2) {
  const name = nameOf(l.target);
  if (l.judgedOn === "too_many_values")
    return `${name} has too many distinct scores to bound in time, so its ${kind2} can't be proven on this run.` + (l.why === "within" ? ` ${couldMiss(l.n)}` : "");
  if (l.outOfScale)
    return `Some of ${name}'s stored scores are outside its scale, so its ${kind2} can't be proven.` + (l.why === "within" ? ` ${couldMiss(l.n)}` : "");
  const scale = "scorer" in l.target ? ` Give ${name} a scale to prove it (a scorer with a scale starts a new history).` : "";
  return `A mean with no ceiling can't be proven: ${couldMiss(l.n)}${scale}`;
}
function judgeLimits(c, limits) {
  return limits.map((l) => {
    const limit = "maxLoss" in l ? l.maxLoss : l.maxIncrease;
    const share = shareOf(l);
    if (share && "metric" in l) {
      const target = { metric: l.metric, [share.side]: share.threshold };
      const gain2 = "maxIncrease" in l ? l.maxDecrease ?? null : null;
      const errored = c.agentErrors.baseline + c.agentErrors.candidate;
      const s = shareIn(c, target);
      const r = judged(
        target,
        limit,
        "lower_is_better",
        true,
        s?.presentIn === "both" ? s.verdict : void 0,
        false,
        gain2
      );
      return { ...r, ...c.shares === void 0 ? { why: "no_shares" } : {}, share: { ...share, errored } };
    }
    if ("scorer" in l) {
      const scorers = c.scorers.filter((s2) => matches(s2, l.scorer));
      const both = scorers.find((s2) => s2.presentIn === "both");
      const s = both ?? scorers[0];
      const target = { scorer: s?.scorer.name ?? l.scorer };
      const gain2 = "maxLoss" in l ? l.maxGain ?? null : null;
      const v2 = both ? both.verdict : void 0;
      return judged(target, limit, "higher_is_better", s?.valueType === "boolean", v2, false, gain2);
    }
    const m = c.metrics.find((x) => x.metric === l.metric);
    const byBound = "maxIncrease" in l ? "lower_is_better" : "higher_is_better";
    const direction = m && !informational(m) && !unsetDirection(m) ? m.direction : byBound;
    const unset = m?.presentIn === "both" && unsetDirection(m);
    const v = m?.presentIn === "both" ? unset ? null : m.verdict : void 0;
    const gain = "maxLoss" in l ? l.maxGain ?? null : l.maxDecrease ?? null;
    return judged({ metric: l.metric }, limit, direction, false, v, unset, gain);
  });
}
var withSign = (x, text) => Number(text) === 0 ? text : `${x > 0 ? "+" : "\u2212"}${text}`;
function boundText(bound, edge, points) {
  const scale = points ? 100 : 1;
  const start = points ? 1 : 3;
  let digits = start;
  while (digits < start + 8 && bound !== edge && withSign(bound, digitsOf(bound * scale, points, digits)) === withSign(edge, digitsOf(edge * scale, points, digits)))
    digits++;
  return withSign(bound, digitsOf(bound * scale, points, digits));
}
function limitWord(limits, each = false) {
  const ranges = limits.filter((l) => l.gain !== null).length;
  const word = (kind2, n) => each || n === 1 ? kind2 : `${kind2}s`;
  const parts = [word("limit", limits.length - ranges), word("range", ranges)];
  return ranges === 0 ? parts[0] : ranges === limits.length ? parts[1] : parts.join(" and ");
}
var limitKey = (t) => {
  if ("scorer" in t) return `scorer:${t.scorer}`;
  const share = shareOf(t);
  return share ? `share:${JSON.stringify([t.metric, share.side, share.threshold])}` : `metric:${t.metric}`;
};
function wantsEstimate(l) {
  if (l.proven || l.why !== "outside" || l.bound === null || l.mean === null) return false;
  if (l.gain !== null) {
    const { low, high } = rangeEdges(l);
    return l.mean > low && l.mean < high;
  }
  return l.direction === "higher_is_better" ? l.mean > -l.limit : l.mean < l.limit;
}
var asksEstimate = (l) => wantsEstimate(l) && l.judgedOn !== "too_many_values";
var estimateFits = (l, e) => usableEstimate(e) && (e.assumed.gain ?? null) === l.gain;
function rangeEdges(l) {
  const gain = l.gain;
  return l.direction === "higher_is_better" ? { low: -l.limit, high: gain } : { low: -gain, high: l.limit };
}
function datasetTrials(e) {
  const n = e.casesNeeded;
  if (n.toAdd.high === 0) return e.assumed.trials;
  const more = (e.repeats?.available ? e.repeats.options : []).filter((o) => o.trials > e.assumed.trials && o.cases.high <= n.datasetCases).sort((a, b) => a.trials - b.trials)[0];
  return more ? more.trials : null;
}
var needsBothRuns = (e) => usableEstimate(e) && e.assumed.arms === "candidate" && datasetTrials(e) === null;
var isNumber = (x) => typeof x === "number" && Number.isFinite(x);
var isMapOf = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
var isRange = (x) => isMapOf(x) && isNumber(x.low) && isNumber(x.high);
function usableEstimate(e) {
  if (!isMapOf(e) || e.status !== "ok") return false;
  const { pilot, assumed, casesNeeded: n, repeats, cost } = e;
  if (!isMapOf(pilot) || typeof pilot.rough !== "boolean" || !Array.isArray(pilot.roughBecause)) return false;
  if (!isMapOf(assumed) || assumed.arms !== "both" && assumed.arms !== "candidate") return false;
  if (!isNumber(assumed.trials)) return false;
  if (!isMapOf(n) || !isRange(n) || !isNumber(n.datasetCases) || !isRange(n.toAdd)) return false;
  if (repeats !== null) {
    if (!isMapOf(repeats) || typeof repeats.available !== "boolean" || !Array.isArray(repeats.options)) return false;
    for (const o of repeats.options) if (!isMapOf(o) || !isNumber(o.trials) || !isRange(o.cases)) return false;
  }
  if (cost !== null) {
    if (!isMapOf(cost)) return false;
    if (cost.totalMicros !== null && !isRange(cost.totalMicros)) return false;
    const per = cost.perOutput;
    if (per !== null && !(isMapOf(per) && isRange(per.judgeMicros) && (per.agentMicros === null || isRange(per.agentMicros))))
      return false;
    const left = cost.unpriced;
    if (!isMapOf(left) || !isRange(left.judgeCalls) || !(left.agentRuns === null || isRange(left.agentRuns)))
      return false;
    if (!(cost.missingTraces === null || isRange(cost.missingTraces))) return false;
  }
  return true;
}
var countRange = (low, high) => low === high ? String(low) : `${low} to ${high}`;
function money(low, high) {
  const a = fmt(low / 1e6);
  const b = fmt(high / 1e6);
  return a === b ? `$${a}` : `$${a} to $${b}`;
}
function costClause(e, total) {
  const per = e.cost?.perOutput ?? null;
  if (total === null || per === null) return "";
  const judgesOnly = per.agentMicros === null;
  if (judgesOnly && total.high === 0) return "";
  const runs = e.assumed.arms === "candidate" ? "for the candidate run" : "for both runs";
  return `, about ${money(total.low, total.high)}${judgesOnly ? " in judge cost" : ""} ${runs}`;
}
var listed = (parts) => parts.length <= 1 ? parts[0] ?? "" : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
function unpricedNote(e, scale) {
  const cost = e.cost;
  const judgesOnly = cost.perOutput?.agentMicros === null;
  const about = (c, what) => {
    if (c === null) return null;
    const s = scale(c);
    return s.high > 0 ? `about ${countRange(s.low, s.high)} ${what}` : null;
  };
  const left = [
    about(judgesOnly ? null : cost.unpriced.agentRuns, "agent runs with an unpriced model call"),
    about(cost.unpriced.judgeCalls, "unpriced judge calls"),
    about(cost.missingTraces, "agent runs with no trace")
  ].filter((x) => x !== null);
  return left.length > 0 ? ` Not in the cost: ${listed(left)}.` : "";
}
var ONE_CASE_DOMINATES = "One case drives most of the variation, so plan for the high end.";
var ENOUGH_CASES = "The dataset already has enough cases; this run's difference is what keeps the limit unproven.";
var ENOUGH_CASES_RANGE = "The dataset already has enough cases; this run's difference is what keeps the range unproven.";
function estimateEnding(e, kind2, gray = false) {
  const n = e.casesNeeded;
  const rough = e.pilot.rough ? " (rough)" : "";
  const tail = e.pilot.roughBecause.includes("one_case_dominates") ? ` ${ONE_CASE_DOMINATES}` : "";
  if (!gray && e.provable === false) return null;
  if (n.toAdd.high === 0) return kind2 === "range" ? ENOUGH_CASES_RANGE : ENOUGH_CASES;
  const trials = datasetTrials(e);
  if (gray && trials !== null)
    return `The dataset's ${n.datasetCases} cases would likely keep it within your ${kind2} at ${count(trials, "trial")} a case${rough}, passing gray.${tail}`;
  if (trials !== null) {
    const per = e.cost?.perOutput ?? null;
    const perLow = per ? (per.agentMicros?.low ?? 0) + per.judgeMicros.low : 0;
    const perHigh = per ? (per.agentMicros?.high ?? 0) + per.judgeMicros.high : 0;
    const total = per ? { low: n.datasetCases * trials * perLow, high: n.datasetCases * trials * perHigh } : null;
    const cost2 = costClause(e, total);
    const planned = n.high * e.assumed.trials;
    const toRun = (c) => {
      const one = planned === 0 ? 0 : Math.round(c.high * n.datasetCases * trials / planned);
      return { low: one, high: one };
    };
    return `The dataset's ${n.datasetCases} cases would likely prove this at ${count(trials, "trial")} a case${rough}${cost2}.${cost2 ? unpricedNote(e, toRun) : ""}${tail}`;
  }
  if (e.assumed.arms === "candidate") return null;
  if (gray)
    return `About ${countRange(n.low, n.high)} cases${rough} would likely keep it within your ${kind2}, passing gray.${tail}`;
  const cost = costClause(e, e.cost?.totalMicros ?? null);
  const left = cost ? unpricedNote(e, (c) => c) : "";
  return `About ${countRange(n.low, n.high)} cases${rough} would likely prove this${cost}.${left}${tail}`;
}
function renderLimit(l, project, estimate, seq) {
  const line = l.gain !== null ? renderRange(l, project, estimate, seq) : limitLine(l, project, estimate, seq);
  const ranOut = seq?.last && seq.ranOut && !l.proven ? " The dataset has no more cases; add cases to go on." : "";
  const bounded = l.why === "within" || l.why === "outside";
  const errored = l.share && l.share.errored > 0 && bounded ? ` ${nameOf(l.target)} counts only trials that finished; ${count(l.share.errored, "trial")} errored (see agent_error_rate).` : "";
  return `${line}${ranOut}${errored}`;
}
var unitOf = (l) => l.share ? ` points more cases ${l.share.side} ${String(l.share.threshold)}` : l.points ? " points" : "";
var unjudged = (l) => l.why === "no_shares" ? "this api doesn't compare shares past a threshold yet." : null;
function lookWords(l, seq, estimateText) {
  const on = seq && l.judgedOn === "limit_bound" ? seq : void 0;
  const today = ` (estimate ${estimateText}, ${count(l.n, "case")}).`;
  const early = on !== void 0 && !on.last;
  return {
    early,
    last: on?.last === true,
    head: !on ? "" : early ? `, stopped early at ${on.n} of ${on.budget} cases` : "",
    unprovenHead: !on ? "" : early ? `, stopped early at ${on.n} of ${on.budget} cases` : ` after all ${on.budget} cases of the budget`,
    close: (proven, main) => {
      if (!on) return today;
      const pct = levelText(on.level);
      if (early) return `, on the limit bound at ${pct}, stricter because it stopped early.`;
      if (proven || !main) return ` (estimate ${estimateText}, ${count(l.n, "case")}), on the limit bound at ${pct}.`;
      return ` (estimate ${estimateText}), on the limit bound at ${pct}, adjusted for the ${on.look} earlier looks.`;
    },
    /** At the last look, the estimate's cases to add past the budget, each end at least 1; null without a usable one. */
    toAdd: (estimate) => {
      if (!on?.last || !estimateFits(l, estimate) || !estimate.casesNeeded) return null;
      const low = Math.max(1, estimate.casesNeeded.low - on.budget);
      const high = Math.max(1, estimate.casesNeeded.high - on.budget);
      return `Adding about ${countRange(low, high)} ${high === 1 ? "case" : "cases"} would likely prove this.`;
    }
  };
}
function limitLine(l, project, estimate, seq) {
  const name = nameOf(l.target);
  const none = unjudged(l);
  if (none) return `${name}: limit not proven, ${none}`;
  if (l.why === "missing") return `${name}: limit not proven, not in both runs.`;
  if (l.unset) return `${name}: limit not proven, ${setDirection(name, project)}`;
  if (l.why === "too_few") return `${name}: limit not proven, too few cases (${l.n} of the ${MIN_CASES} needed).`;
  if (l.why === "no_verdict" && l.judgedOn === "not_computed" && l.n > 0)
    return `${name}: limit not proven, api gave no limit bound to judge it by.`;
  if (l.why === "no_verdict" || l.bound === null) return `${name}: limit not proven, no verdict to judge it by.`;
  const higher = l.direction === "higher_is_better";
  const edge = higher ? -l.limit : l.limit;
  const scale = l.points ? 100 : 1;
  const limitText = withSign(edge, fmt(l.limit * scale));
  const estimateText = l.mean === null ? "\u2013" : withSign(l.mean, digitsOf(l.mean * scale, l.points, l.points ? 1 : 3));
  const w = lookWords(l, seq, estimateText);
  const atWith = (close) => `At worst ${boundText(l.bound, edge, l.points)}${unitOf(l)} against a limit of ${limitText}${close}`;
  const at2 = atWith(w.close(l.proven, false));
  if (l.proven) return `${name}: within your limit${w.head}. ${at2}`;
  if (passesGray(l))
    return `${name}: within your limit on these ${count(l.n, "case")}, not proven. ${at2} ${noRangeEnding(l, "limit")}`;
  const scaleNote = l.outOfScale || l.judgedOn === "too_many_values" ? ` ${noRangeEnding(l, "limit")}` : "";
  if (!wantsEstimate(l))
    return `${name}: limit not proven${w.unprovenHead}. ${at2} The estimate itself is on or outside the limit.${scaleNote}`;
  if (l.judgedOn === "too_many_values") return `${name}: limit not proven. ${at2}${scaleNote}`;
  const miss = sizeLimited(l) && !w.early ? ` ${couldMiss(l.n)}` : "";
  const ending = w.early ? "" : ` ${(w.last ? w.toAdd(estimate) : estimateFits(l, estimate) && estimateEnding(estimate, "limit", l.judgedOn === "no_range")) || "More cases would narrow this."}`;
  return `${name}: limit not proven${w.unprovenHead}. ${atWith(w.close(false, true))}${miss}${ending}${scaleNote}`;
}
function renderRange(l, project, estimate, seq) {
  const name = nameOf(l.target);
  const none = unjudged(l);
  if (none) return `${name}: range not proven, ${none}`;
  if (l.why === "missing") return `${name}: range not proven, not in both runs.`;
  if (l.unset) return `${name}: range not proven, ${setDirection(name, project)}`;
  if (l.why === "too_few") return `${name}: range not proven, too few cases (${l.n} of the ${MIN_CASES} needed).`;
  if (l.why === "no_verdict" && l.judgedOn === "not_computed" && l.n > 0)
    return `${name}: range not proven, api gave no limit bound to judge it by.`;
  if (l.why === "no_verdict" || l.bound === null || l.farBound === null)
    return `${name}: range not proven, no verdict to judge it by.`;
  const edges = rangeEdges(l);
  const higher = l.direction === "higher_is_better";
  const [low, high] = higher ? [l.bound, l.farBound] : [l.farBound, l.bound];
  const scale = l.points ? 100 : 1;
  const pts = unitOf(l);
  const edgeText = (edge) => withSign(edge, fmt(Math.abs(edge) * scale));
  const lowText = boundText(low, edges.low, l.points);
  const highText = boundText(high, edges.high, l.points);
  const estimateText = l.mean === null ? "\u2013" : withSign(l.mean, digitsOf(l.mean * scale, l.points, l.points ? 1 : 3));
  const w = lookWords(l, seq, estimateText);
  const tailWith = (close) => `against a range of ${edgeText(edges.low)} to ${edgeText(edges.high)}${close}`;
  const tail = tailWith(w.close(l.proven, false));
  const between = `Between ${lowText} and ${highText}${pts}`;
  if (l.proven) return `${name}: within your range${w.head}. ${between} ${tail}`;
  if (passesGray(l))
    return `${name}: within your range on these ${count(l.n, "case")}, not proven. ${between} ${tail} ${noRangeEnding(l, "range")}`;
  const scaleNote = l.outOfScale || l.judgedOn === "too_many_values" ? ` ${noRangeEnding(l, "range")}` : "";
  const inside = wantsEstimate(l);
  const lowOut = low <= edges.low;
  const highOut = high >= edges.high;
  const shown2 = inside && lowOut !== highOut ? lowOut ? `Down to ${lowText}${pts}` : `Up to ${highText}${pts}` : between;
  if (inside && l.judgedOn === "too_many_values") return `${name}: range not proven. ${shown2} ${tail}${scaleNote}`;
  if (inside) {
    const miss = sizeLimited(l) && !w.early ? ` ${couldMiss(l.n)}` : "";
    const ending = w.early ? "" : ` ${(w.last ? w.toAdd(estimate) : estimateFits(l, estimate) && estimateEnding(estimate, "range", l.judgedOn === "no_range")) || "More cases would narrow this."}`;
    return `${name}: range not proven${w.unprovenHead}. ${shown2} ${tailWith(w.close(false, true))}${miss}${ending}${scaleNote}`;
  }
  const mean = l.mean;
  const way = mean >= edges.high ? "upward" : "downward";
  const where2 = mean === edges.high || mean === edges.low ? "on the range's end" : "outside the range";
  return `${name}: range not proven${w.unprovenHead}. ${shown2} ${tail} It changed by more than the range allows, ${way}; the estimate itself is ${where2}.${scaleNote}`;
}
function renderLimits(limits, {
  project,
  estimates = {},
  sequential
} = {}) {
  return limits.map((l) => {
    const key = limitKey(l.target);
    return renderLimit(l, project, Object.hasOwn(estimates, key) ? estimates[key] : void 0, sequential);
  });
}
var ranged = (l) => "maxGain" in l || "maxDecrease" in l;
var takesLoss = (range) => range ? "max_loss and max_gain, the most it may lose and gain" : "max_loss, the most it may lose";
var takesIncrease = (range) => range ? "max_increase and max_decrease, the most it may rise and fall" : "max_increase, the most it may rise";
function policyProblem(c, policy, today) {
  if (c) {
    const limitedScorer = [];
    for (const [i, l] of policy.limits.entries()) {
      const at2 = (key, problem) => new PolicyError(policy.path, l.line, `limits[${i}].${key}: ${problem}`);
      if ("scorer" in l) {
        const scorers = c.scorers.filter((s2) => matches(s2, l.scorer));
        const s = scorers.find((x) => x.presentIn === "both") ?? scorers[0];
        if (!s) return at2("scorer", `neither run has a scorer "${l.scorer}"`);
        const earlier = limitedScorer.findIndex((x) => x?.scorer.id === s.scorer.id);
        limitedScorer.push(s);
        if (earlier !== -1)
          return new PolicyError(
            policy.path,
            l.line,
            `limits[${i}] is a second limit on scorer "${s.scorer.name}", after limits[${earlier}]`
          );
        if (s.valueType === "label")
          return at2("scorer", `${s.scorer.name} is a label scorer, which has no interval to judge a limit by`);
        if ("maxIncrease" in l) return at2("max_increase", `a scorer takes ${takesLoss(ranged(l))}`);
        continue;
      }
      limitedScorer.push(void 0);
      const m = c.metrics.find((x) => x.metric === l.metric);
      if (!m && l.metric !== "agent_error_rate") return at2("metric", `neither run has a metric "${l.metric}"`);
      const share = shareOf(l);
      if (share) {
        if (!m || informational(m) || unsetDirection(m)) continue;
        const bad = m.direction === "higher_is_better" ? "under" : "over";
        if (share.side !== bad)
          return at2(
            share.side,
            `${l.metric} is ${m.direction === "higher_is_better" ? "higher" : "lower"} is better, so its bad side is ${bad}`
          );
        continue;
      }
      if (informational(m)) return at2("metric", `${l.metric} is informational in this project: it can\u2019t have a limit`);
      if (unsetDirection(m)) continue;
      const direction = m?.direction ?? "lower_is_better";
      if (direction === "lower_is_better" && "maxLoss" in l)
        return at2("max_loss", `${l.metric} is lower is better, so it takes ${takesIncrease(ranged(l))}`);
      if (direction === "higher_is_better" && "maxIncrease" in l)
        return at2("max_increase", `${l.metric} is higher is better, so it takes ${takesLoss(ranged(l))}`);
    }
  }
  return exceptionProblem(policy, today);
}
function exceptionProblem(policy, today) {
  for (const [i, e] of policy.exceptions.entries())
    if (exceptionState(e, today) === "too_long")
      return new PolicyError(
        policy.path,
        e.line,
        `exceptions[${i}].expires: ${e.expires} is more than ${EXCEPTION_MAX_DAYS} days after ${today}; an exception lasts at most ${EXCEPTION_MAX_DAYS} days`
      );
  return null;
}
var errorOf = (e) => ({ message: e.message, path: e.path, line: e.line });
var ALLOW_WORDS = {
  not_proven: "limit not proven",
  worse: "worse",
  missing: "missing scores"
};
var describeException = (e, path) => `${nameOf(e)}, ${ALLOW_WORDS[e.allow]} (${path}${e.line === null ? "" : ` line ${e.line}`})`;
var exceptionTarget = (e) => {
  if ("scorer" in e) return { scorer: e.scorer };
  const share = shareOf(e);
  return share ? { metric: e.metric, [share.side]: share.threshold } : { metric: e.metric };
};
var sameMetricTarget = (a, b) => {
  if (!("metric" in a) || !("metric" in b) || a.metric !== b.metric) return false;
  const [x, y] = [shareOf(a), shareOf(b)];
  return x === null || y === null ? x === y : x.side === y.side && x.threshold === y.threshold;
};
var ALLOWS2 = {
  not_proven: ["not_proven"],
  worse: ["worse"],
  missing: ["missing", "not_judged"]
};
function covers(c, e, f, limited) {
  if (!f.target) return false;
  const kinds = e.allow === "not_proven" && limited(f.target) ? [...ALLOWS2.not_proven, ...ALLOWS2.missing] : ALLOWS2[e.allow];
  if (!kinds.includes(f.kind)) return false;
  if ("metric" in e) return sameMetricTarget(exceptionTarget(e), f.target);
  if (!("scorer" in f.target)) return false;
  const name = f.target.scorer;
  return name === e.scorer || c.scorers.some((s) => s.scorer.name === name && matches(s, e.scorer));
}
var unsentFailure = (n) => ({
  target: null,
  kind: "unsent",
  text: `${count(n, "value")} the command wrote could not be sent`
});
var expiredFailure = (e, path) => ({
  target: exceptionTarget(e),
  kind: "expired",
  text: `Expired exception: ${describeException(e, path)}, expired on ${e.expires}; renew it or remove it`
});
var notAccepted = (by, path) => `Not accepted by @${by}: an error in ${path} can't be accepted; fix the file.`;
function colourOf(failures, excepted, q) {
  if (failures.length > 0) {
    if (q.warn) return { colour: "gray", why: "warn_mode", acceptedBy: null };
    if (q.acceptedBy) return { colour: "gray", why: "accepted", acceptedBy: q.acceptedBy };
    return { colour: "red", why: "failed", acceptedBy: null };
  }
  if (excepted > 0) return { colour: "gray", why: "exception", acceptedBy: null };
  if ((q.passedGray ?? 0) > 0) return { colour: "gray", why: "not_provable", acceptedBy: null };
  return { colour: q.green === "no_baseline" ? "gray" : "green", why: q.green, acceptedBy: null };
}
var warnLine = (path) => `Warn mode: ${path} sets mode: warn, so what failed is a warning and the check is gray, not green.`;
function decide(c, q) {
  const unsent = q.unsent ?? 0;
  const allow = q.allowUncompared ?? false;
  const gateOpts = {
    ...q.missing ? { missing: q.missing } : {},
    ...q.allowUncomparedName ? { allowUncomparedName: q.allowUncomparedName } : {},
    ...q.trials ? { trials: q.trials } : {}
  };
  const changed = q.policyChanged ? [POLICY_CHANGED] : [];
  const problem = q.policy instanceof PolicyError ? q.policy : q.policy && policyProblem(c, q.policy, q.today);
  if (problem) {
    const g2 = gate(c, q.named, { ...gateOpts, allowUncompared: allow });
    return {
      colour: "red",
      why: "policy_error",
      gate: g2,
      limits: [],
      failures: [
        ...g2.failures.map((f, i) => ({ ...f, text: g2.reasons[i] ?? "" })),
        ...unsent > 0 ? [unsentFailure(unsent)] : []
      ],
      excepted: [],
      expired: [],
      unused: [],
      acceptedBy: null,
      error: errorOf(problem),
      policyPath: problem.path,
      notes: [...q.acceptedBy ? [notAccepted(q.acceptedBy, problem.path)] : [], ...changed]
    };
  }
  const policy = q.policy instanceof PolicyError ? null : q.policy;
  const path = policy?.path ?? POLICY_FILE;
  const limited = limitedNames(policy);
  const same = (a, b) => a === b || c.scorers.some((s) => matches(s, a) && matches(s, b));
  const named2 = [...q.named];
  for (const l of limited.scorers) if (!named2.some((n) => same(n, l))) named2.push(l);
  const isLimited = (name) => name === "agent_error_rate" ? limited.metrics.includes("agent_error_rate") : limited.scorers.some((l) => same(l, name));
  const limits = judgeLimits(c, policy?.limits ?? []);
  const beyondTarget = (t, v) => {
    const l = limits.find(
      (x) => "scorer" in x.target ? "scorer" in t && same(x.target.scorer, t.scorer) : sameMetricTarget(x.target, t)
    );
    if (!l || v.low === null || v.high === null) return null;
    const higher = l.direction === "higher_is_better";
    if (higher ? v.high >= -l.limit : v.low <= l.limit) return null;
    return withSign(higher ? -l.limit : l.limit, fmt(l.limit * (l.points ? 100 : 1)));
  };
  const beyondLimit = (name, v) => beyondTarget(c.scorers.some((s) => matches(s, name)) ? { scorer: name } : { metric: name }, v);
  const g = gate(c, named2, {
    ...gateOpts,
    allowUncompared: (name) => allow && !isLimited(name),
    ...q.sequential ? { sequential: q.sequential, beyondLimit } : {}
  });
  const isLimitedTarget = (t) => {
    if ("scorer" in t) return limited.scorers.some((l) => same(l, t.scorer));
    const share = shareOf(t);
    if (!share) return limited.metrics.includes(t.metric);
    return limited.shares.some((s) => s.metric === t.metric && s.side === share.side && s.threshold === share.threshold);
  };
  const raw = g.failures.map((f, i) => ({ ...f, text: g.reasons[i] ?? "" }));
  for (const name of limited.metrics) {
    const v = c.metrics.find((m) => m.metric === name && m.presentIn === "both")?.verdict;
    if (name !== "agent_error_rate" && v?.kind === "worse") {
      const seq = q.sequential;
      const text = !seq ? `${name} is worse: ${describeVerdict(v)}` : seq.last ? `${name} is worse: ${describeVerdict(v, seq.level)}` : worseEarly(name, v, seq, false, beyondLimit(name, v));
      raw.push({ target: { metric: name }, kind: "worse", text });
    }
  }
  for (const s of limited.shares) {
    const target = { metric: s.metric, [s.side]: s.threshold };
    const found = shareIn(c, target);
    const v = found?.presentIn === "both" ? found.verdict : null;
    if (v?.kind !== "worse") continue;
    const name = nameOf(target);
    const seq = q.sequential;
    const text = !seq ? `${name} is worse: ${describeVerdict(v)}` : seq.last ? `${name} is worse: ${describeVerdict(v, seq.level)}` : worseEarly(name, v, seq, true, beyondTarget(target, v), ` points more cases ${s.side} ${String(s.threshold)}`);
    raw.push({ target, kind: "worse", text });
  }
  for (const l of limits)
    if (!l.proven && !passesGray(l))
      raw.push({ target: l.target, kind: "not_proven", text: renderLimit(l, q.project, void 0, q.sequential) });
  const exceptions = policy?.exceptions ?? [];
  const expired = exceptions.filter((e) => exceptionState(e, q.today) === "expired");
  const inForce = exceptions.filter((e) => exceptionState(e, q.today) === "in_force");
  const excepted = [];
  const failures = [];
  for (const f of raw) {
    const e = inForce.find((x) => covers(c, x, f, isLimitedTarget));
    if (e) excepted.push({ exception: e, failure: f });
    else failures.push(f);
  }
  for (const e of expired) failures.push(expiredFailure(e, path));
  if (unsent > 0) failures.push(unsentFailure(unsent));
  const used = inForce.filter((e) => excepted.some((x) => x.exception === e));
  const unused = inForce.filter((e) => !used.includes(e));
  const decided = colourOf(failures, excepted.length, {
    warn: policy?.mode === "warn",
    acceptedBy: q.acceptedBy ?? null,
    green: "passed",
    passedGray: limits.filter(passesGray).length
  });
  const notes = [
    ...decided.why === "accepted" ? [`Accepted by @${decided.acceptedBy}, not proven.`] : [],
    ...used.map((e) => `Passed by an exception: ${describeException(e, path)}, until ${e.expires}: ${e.reason}`),
    ...unused.map(
      (e) => `Unused exception: ${describeException(e, path)} matched nothing; remove it if it's no longer needed.`
    ),
    ...decided.why === "warn_mode" ? [warnLine(path)] : [],
    ...limits.some((l) => l.judgedOn === "interval") ? [OLD_API_NOTE] : [],
    ...changed
  ];
  const policyPath = policy?.path ?? null;
  return { ...decided, gate: g, limits, failures, excepted, expired, unused, error: null, policyPath, notes };
}
function decideNoBaseline(q) {
  const unsent = q.unsent ?? 0;
  const g = { failed: false, reasons: [], notes: [], failures: [] };
  const changed = q.policyChanged ? [POLICY_CHANGED] : [];
  const required2 = q.requireBaseline ? [{ target: null, kind: "no_baseline", text: `${q.none}, and a baseline is required` }] : [];
  const problem = q.policy instanceof PolicyError ? q.policy : q.policy && policyProblem(null, q.policy, q.today);
  if (problem)
    return {
      colour: "red",
      why: "policy_error",
      gate: g,
      limits: [],
      failures: [...required2, ...unsent > 0 ? [unsentFailure(unsent)] : []],
      excepted: [],
      expired: [],
      unused: [],
      acceptedBy: null,
      error: errorOf(problem),
      policyPath: problem.path,
      notes: [...q.acceptedBy ? [notAccepted(q.acceptedBy, problem.path)] : [], ...changed]
    };
  const policy = q.policy instanceof PolicyError ? null : q.policy;
  const path = policy?.path ?? POLICY_FILE;
  const expired = (policy?.exceptions ?? []).filter((e) => exceptionState(e, q.today) === "expired");
  const failures = [
    ...required2,
    ...expired.map((e) => expiredFailure(e, path)),
    ...unsent > 0 ? [unsentFailure(unsent)] : []
  ];
  const decided = colourOf(failures, 0, {
    warn: policy?.mode === "warn",
    acceptedBy: q.acceptedBy ?? null,
    green: "no_baseline"
  });
  const notes = [
    ...decided.why === "accepted" ? [`Accepted by @${decided.acceptedBy}, not proven.`] : [],
    ...decided.why === "warn_mode" ? [warnLine(path)] : [],
    ...decided.colour === "gray" && (policy?.limits.length ?? 0) > 0 ? [LIMITS_NOT_TESTED] : [],
    ...changed
  ];
  const policyPath = policy?.path ?? null;
  return {
    ...decided,
    gate: g,
    limits: [],
    failures,
    excepted: [],
    expired,
    unused: [],
    error: null,
    policyPath,
    notes
  };
}
function planNarrowing(q) {
  const scorers = q.can.includes("scorer") && q.named.length > 0 ? q.named : null;
  const metricsNone = q.can.includes("metrics=none") && q.keepMetrics.length === 0;
  const refusal = scorers === null && q.can.includes("metrics=none") && q.keepMetrics.length > 0 ? `the comparison is over api's limit, and leaving out the outputs' metrics would drop ${q.keepMetrics.join(", ")}, which ${POLICY_FILE} limits` : null;
  return { scorers, metricsNone, refusal };
}

// ../../packages/eval-core/src/choose.ts
var policyHashText = (text) => (text.startsWith("\uFEFF") ? text.slice(1) : text).replaceAll("\r\n", "\n");

// ../../packages/eval-core/src/engine.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { mkdir, open, readFile as readFile2, rm } from "node:fs/promises";
import * as os from "node:os";
import { dirname, join } from "node:path";

// ../../packages/eval-core/src/environment.ts
import { createHash as createHash3 } from "node:crypto";

// ../../packages/eval-core/src/values.ts
var OUTPUT_LIMIT_BYTES = 262144;
var REASON_LIMIT_BYTES = 16384;
var LABEL_LIMIT_CHARS = 200;
function holdsNonFinite(value) {
  const stack = [value];
  while (stack.length > 0) {
    const v = stack.pop();
    if (typeof v === "number") {
      if (!Number.isFinite(v)) return true;
    } else if (Array.isArray(v)) stack.push(...v);
    else if (v !== null && typeof v === "object") stack.push(...Object.values(v));
  }
  return false;
}
var LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
var MAX_DEPTH = 1e3;
function textProblem(text) {
  if (text.includes("\0")) return "a NUL character (U+0000)";
  if (LONE_SURROGATE.test(text)) return "a lone surrogate (half of a UTF-16 pair)";
  return null;
}
function unstorable(value) {
  const stack = [[value, 0]];
  while (stack.length > 0) {
    const [v, depth] = stack.pop();
    if (typeof v === "string") {
      const p = textProblem(v);
      if (p) return p;
      continue;
    }
    if (v === null || typeof v !== "object") continue;
    if (depth >= MAX_DEPTH) return `nesting deeper than ${MAX_DEPTH} levels`;
    if (Array.isArray(v)) {
      for (const x of v) stack.push([x, depth + 1]);
      continue;
    }
    for (const [k, x] of Object.entries(v)) {
      const p = textProblem(k);
      if (p) return `${p} in a key`;
      if (k === "__proto__") return 'a "__proto__" key';
      if (k === "constructor" && x !== null && typeof x === "object" && "prototype" in x)
        return 'a "constructor" key holding "prototype"';
      stack.push([x, depth + 1]);
    }
  }
  return null;
}
function outcomeOf(stdout) {
  const text = stdout.replace(/\r?\n$/, "");
  if (text === "") return null;
  try {
    const value = JSON.parse(text);
    return holdsNonFinite(value) ? text : value;
  } catch {
    return text;
  }
}
function outputBytes(o) {
  const outcome2 = o.outcome === null || o.outcome === void 0 ? 0 : Buffer.byteLength(JSON.stringify(o.outcome));
  return outcome2 + Buffer.byteLength(o.error ?? "") + Buffer.byteLength(JSON.stringify(o.metrics ?? {}));
}
var isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function checkMetrics(value) {
  if (!isObject(value)) return { problems: ["must hold a JSON object of numbers; left out"] };
  const metrics = {};
  const problems = [];
  for (const [name, v] of Object.entries(value)) {
    const bad = textProblem(name) ?? (name === "__proto__" ? 'the name "__proto__"' : null);
    if (bad) problems.push(`metric ${JSON.stringify(name)} has ${bad}, which formyl can't store; left out`);
    else if (typeof v === "number" && Number.isFinite(v)) metrics[name] = v;
    else problems.push(`metric ${name} is not a finite number; left out`);
  }
  return { metrics, problems };
}
function checkScore(entry, scorers) {
  const name = typeof entry.scorer === "string" ? entry.scorer : JSON.stringify(entry.scorer ?? null);
  const scorer = scorers.find((s) => s.id === entry.scorer || s.name === entry.scorer);
  const fail = (why) => ({ problem: `score for ${name}: ${why}; left out` });
  if (!scorer) return fail("the run has no upload scorer of that name or ID");
  if (scorer.kind !== "upload")
    return fail(`${scorer.name} is a ${scorer.kind} scorer, which takes no uploads (only upload scorers do)`);
  const v = entry.value;
  const shown2 = typeof v === "number" ? String(v) : JSON.stringify(v ?? null);
  if (scorer.valueType === "number" && !(typeof v === "number" && Number.isFinite(v)))
    return fail(`a number scorer takes a finite number, not ${shown2}`);
  if (scorer.valueType === "boolean" && typeof v !== "boolean")
    return fail(`a boolean scorer takes true or false, not ${shown2}`);
  if (scorer.valueType === "label" && !(typeof v === "string" && v.length > 0 && [...v].length <= LABEL_LIMIT_CHARS))
    return fail(`a label scorer takes a string of 1 to ${LABEL_LIMIT_CHARS} characters, not ${shown2.slice(0, 60)}`);
  if (typeof v === "string" && textProblem(v))
    return fail(`the label holds ${textProblem(v)}, which formyl can't store`);
  const reason = entry.reason ?? null;
  if (reason !== null && (typeof reason !== "string" || Buffer.byteLength(reason) > REASON_LIMIT_BYTES))
    return fail(`reason must be a string of at most ${REASON_LIMIT_BYTES / 1024} KiB`);
  if (reason !== null && textProblem(reason))
    return fail(`the reason holds ${textProblem(reason)}, which formyl can't store`);
  return { score: { scorer: scorer.name, value: v, reason } };
}
function checkScores(value, scorers) {
  const list2 = Array.isArray(value) ? value : isObject(value) && !("scorer" in value) ? Object.entries(value).map(([scorer, v]) => ({ scorer, value: v })) : void 0;
  if (!list2) return { problems: [] };
  const scores = [];
  const problems = [];
  for (const entry of list2) {
    if (!isObject(entry)) {
      problems.push(`a score must be an object { scorer, value, reason? }, not ${JSON.stringify(entry)}; left out`);
      continue;
    }
    const checked = checkScore(entry, scorers);
    if ("problem" in checked) problems.push(checked.problem);
    else if (scores.some((s) => s.scorer === checked.score.scorer))
      problems.push(`score for ${checked.score.scorer} given twice; the first kept`);
    else scores.push(checked.score);
  }
  return { scores, problems };
}
var METADATA_LIMIT_BYTES = 65536;
function checkRunMetadata(value, what) {
  if (!isObject(value)) throw new UsageError(`${what} must be an object`);
  let nonFinite = false;
  let text;
  try {
    text = JSON.stringify(value, (_key, v) => {
      if (typeof v === "number" && !Number.isFinite(v)) nonFinite = true;
      return v;
    });
  } catch (e) {
    throw new UsageError(`${what} can't be sent as JSON (${String(e.message).split("\n")[0]})`);
  }
  if (nonFinite) throw new UsageError(`${what} holds a number that isn't finite, which JSON can't hold`);
  const sent = JSON.parse(text);
  const bad = unstorable(sent);
  if (bad) throw new UsageError(`${what} holds ${bad}, which formyl can't store`);
  const bytes = Buffer.byteLength(text);
  if (bytes > METADATA_LIMIT_BYTES)
    throw new UsageError(`${what} is ${bytes} bytes, over api's ${METADATA_LIMIT_BYTES / 1024} KiB`);
  return sent;
}

// ../../packages/eval-core/src/environment.ts
var FORMYL_ENVIRONMENT_KEY = "formyl.environment";
var FORMYL_KEYS = [
  "client",
  "clientVersion",
  "os",
  "arch",
  "cpus",
  "runtime",
  "runtimeVersion",
  "concurrency",
  "trials",
  "uncommitted",
  "machine"
];
var NAME_RULE = /^[a-z][a-z0-9_.-]{0,63}$/;
var MAX_KEYS = 50;
var VALUE_LIMIT_CHARS = 200;
var ENV_PREFIX = "FORMYL_ENV_";
var CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
var isObject2 = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function nameProblem(name) {
  if (FORMYL_KEYS.includes(name)) return `is one of formyl's own keys; name it something else, such as \`${name}_name\``;
  if (!NAME_RULE.test(name)) return "must match ^[a-z][a-z0-9_.-]{0,63}$ (lowercase, at most 64 characters)";
  return null;
}
function stringProblem(v) {
  if (CONTROL.test(v)) return "holds a control character";
  const problem = textProblem(v);
  return problem ? `holds ${problem}, which formyl can't store` : null;
}
function checkTeamEnvironment(value, what, variablesIncluded = false) {
  if (!isObject2(value)) throw new UsageError(`${what} must be an object`);
  const entries = Object.entries(value);
  if (entries.length > MAX_KEYS)
    throw new UsageError(
      `${what} holds ${entries.length} keys${variablesIncluded ? " (FORMYL_ENV_* variables included)" : ""}, at most ${MAX_KEYS}`
    );
  const team = {};
  for (const [key, v] of entries) {
    const bad = nameProblem(key);
    if (bad) throw new UsageError(`${what} key \`${key}\` ${bad}`);
    const mustBe = `${what} value for \`${key}\` must be a string of 1 to ${VALUE_LIMIT_CHARS} characters or a finite number`;
    if (typeof v === "number") {
      if (!Number.isFinite(v)) throw new UsageError(mustBe);
    } else if (typeof v === "string") {
      if (v === "" || [...v].length > VALUE_LIMIT_CHARS) throw new UsageError(mustBe);
      const problem = stringProblem(v);
      if (problem) throw new UsageError(`${what} value for \`${key}\` ${problem}`);
    } else throw new UsageError(mustBe);
    team[key] = v;
  }
  return team;
}
function teamEnvironmentFromEnv(env) {
  const team = {};
  for (const [variable, v] of Object.entries(env)) {
    if (!variable.startsWith(ENV_PREFIX) || v === void 0 || v === "") continue;
    const key = variable.slice(ENV_PREFIX.length).toLowerCase();
    const bad = nameProblem(key);
    if (bad) throw new UsageError(`${variable}: key \`${key}\` ${bad}`);
    if ([...v].length > VALUE_LIMIT_CHARS)
      throw new UsageError(`${variable}: value must be at most ${VALUE_LIMIT_CHARS} characters`);
    const problem = stringProblem(v);
    if (problem) throw new UsageError(`${variable}: value ${problem}`);
    team[key] = v;
  }
  return team;
}
function hostHash(hostname2) {
  return createHash3("sha256").update(hostname2).digest("hex");
}
function withEnvironment(metadata, record) {
  if (metadata && Object.hasOwn(metadata, FORMYL_ENVIRONMENT_KEY))
    throw new UsageError(`metadata key \`${FORMYL_ENVIRONMENT_KEY}\` is formyl's own`);
  return checkRunMetadata({ ...metadata, [FORMYL_ENVIRONMENT_KEY]: record }, "metadata");
}
function storedEnvironment(metadata) {
  if (!isObject2(metadata)) return null;
  const r = metadata[FORMYL_ENVIRONMENT_KEY];
  if (!isObject2(r) || r.v !== 1 || !isObject2(r.team)) return null;
  const formyl = r.formyl === void 0 ? {} : r.formyl;
  if (!isObject2(formyl)) return null;
  const scalar = (v) => typeof v === "string" || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v);
  if (!Object.values(formyl).every(scalar)) return null;
  if (!Object.values(r.team).every((v) => typeof v === "string" || typeof v === "number" && Number.isFinite(v)))
    return null;
  const team = {};
  for (const [k, v] of Object.entries(r.team)) if (nameProblem(k) === null) team[k] = v;
  return { v: 1, formyl, team };
}
function environmentChanges(stored, now) {
  if (stored === null) return null;
  const out = [];
  const add = (a, b, key) => {
    const x = Object.hasOwn(a, key) ? a[key] : void 0;
    const y = Object.hasOwn(b, key) ? b[key] : void 0;
    if (x === void 0 ? y === void 0 : y !== void 0 && String(x) === String(y)) return;
    out.push({ key, was: x ?? null, now: y ?? null });
  };
  const was = stored.formyl ?? {};
  const current = now.formyl ?? {};
  if (Object.keys(was).length > 0 && Object.keys(current).length > 0) {
    for (const key of FORMYL_KEYS) if (key !== "machine") add(was, current, key);
  }
  for (const key of [.../* @__PURE__ */ new Set([...Object.keys(stored.team), ...Object.keys(now.team)])].sort())
    add(stored.team, now.team, key);
  return out;
}
function resumeEnvironmentWarning(runName2, changes, role) {
  const value = (v) => v === null ? "(none)" : String(v);
  const what = changes.map((c) => `${c.key} ${value(c.was)} \u2192 ${value(c.now)}`).join(", ");
  const run = role ? `the ${role} run ${runName2}` : `run ${runName2}`;
  return `warning: resuming ${run} in a different environment from the one it was made in: ${what}`;
}

// ../../packages/eval-core/src/git.ts
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
function git(cwd, args, env) {
  return new Promise((done) => {
    execFile(
      "git",
      args,
      { cwd, timeout: 5e3, ...env ? { env: { ...process.env, ...env } } : {} },
      (error, stdout) => done(error ? null : stdout.trim())
    );
  });
}
async function gitInfo(cwd, env) {
  const commit = await git(cwd, ["rev-parse", "HEAD"]) || null;
  const branch = await git(cwd, ["symbolic-ref", "--short", "-q", "HEAD"]) || env.GITHUB_HEAD_REF || (env.GITHUB_REF_TYPE === "branch" ? env.GITHUB_REF_NAME : void 0) || null;
  return { commit, branch };
}
async function gitUncommitted(cwd) {
  const status = await git(cwd, ["status", "--porcelain", "--untracked-files=no"], { GIT_OPTIONAL_LOCKS: "0" });
  if (status === null) return null;
  return status !== "";
}
async function defaultBranch(cwd, env, flag) {
  if (flag) return { branch: flag, from: "--baseline-branch" };
  const remote = await git(cwd, ["symbolic-ref", "--short", "-q", "refs/remotes/origin/HEAD"]);
  if (remote?.startsWith("origin/")) return { branch: remote.slice("origin/".length), from: "origin/HEAD" };
  if (env.GITHUB_EVENT_PATH) {
    try {
      const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, "utf8"));
      const branch = event.repository?.default_branch;
      if (typeof branch === "string" && branch) return { branch, from: "the GitHub event's repository.default_branch" };
    } catch {
    }
  }
  return { branch: "main", from: "the default, main" };
}

// ../../packages/eval-core/src/pair.ts
import { randomBytes, randomUUID } from "node:crypto";
var RUN_PAIR_KEY = "formyl.pairing";
var RUN_PAIR_RULE = "alternate-v1";
function pairRunAloneMessage(runId, record, hint) {
  return `run ${runId} is the ${record.role} of pair ${record.id}, and one run of a pair isn't resumed alone: ` + (hint ? `resume the pair with ${hint}` : "resume the pair, with the baseline's command as well as the candidate's");
}
function splitCasesLine(n) {
  return n === 1 ? "1 case had one version run before the interruption and the other after it, so its latency may not compare fairly." : `${n} cases had one version run before the interruption and the other after it, so their latency may not compare fairly.`;
}
var notAPairMessage = (runId) => `run ${runId} isn't one of a pair, so it can't be resumed as one: resume it on its own, without the baseline's command`;
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var SEED = /^[0-9a-f]{32}$/;
function newRunPair() {
  return { id: randomUUID(), seed: randomBytes(16).toString("hex") };
}
function withRunPair(metadata, record) {
  refuseRunPairKey(metadata);
  return checkRunMetadata({ ...metadata, [RUN_PAIR_KEY]: record }, "metadata");
}
function refuseRunPairKey(metadata) {
  if (metadata && Object.hasOwn(metadata, RUN_PAIR_KEY))
    throw new UsageError(`metadata key \`${RUN_PAIR_KEY}\` is formyl's own`);
}
function runPairOf(metadata) {
  if (metadata === null || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const r = metadata[RUN_PAIR_KEY];
  if (r === null || typeof r !== "object" || Array.isArray(r)) return null;
  const { id, role, rule, seed } = r;
  if (typeof id !== "string" || !UUID.test(id)) return null;
  if (role !== "baseline" && role !== "candidate") return null;
  if (rule !== RUN_PAIR_RULE) return null;
  if (typeof seed !== "string" || !SEED.test(seed)) return null;
  return { id, role, rule, seed };
}
async function findRunPair(api, project, detail, record) {
  const other = record.role === "baseline" ? "candidate" : "baseline";
  const what = `run ${detail.id} is the ${record.role} of pair ${record.id}`;
  const version = `${detail.dataset.name}@${detail.dataset.version}`;
  let found = null;
  for (const status of ["running", "finished"]) {
    for await (const r of paged(
      (cursor) => api.listRuns({
        project,
        dataset: detail.dataset.id,
        version: detail.dataset.version,
        status,
        limit: 200,
        ...cursor ? { cursor } : {}
      }),
      (a) => a.runs
    )) {
      const theirs = runPairOf(r.metadata);
      if (r.id !== detail.id && theirs?.id === record.id && theirs.role === other) {
        found = { id: r.id, record: theirs };
        break;
      }
    }
    if (found) break;
  }
  if (!found)
    throw new UsageError(
      `${what}, and its ${other} run isn't among ${version}'s running or finished runs (a failed or deleted run can't be resumed): start a new pair`
    );
  if (found.record.seed !== record.seed)
    throw new UsageError(`${what}, and its ${other} run ${found.id} has another seed: start a new pair`);
  const partner = await api.getRun(found.id);
  if (partner.trials !== detail.trials)
    throw new UsageError(
      `${what}, and its ${other} run ${partner.id} has ${partner.trials} trials a case, not ${detail.trials}: start a new pair`
    );
  return record.role === "baseline" ? { baseline: detail, candidate: partner } : { baseline: partner, candidate: detail };
}

// ../../packages/eval-core/src/sequential-record.ts
var SEQUENTIAL_KEY = "formyl.sequential";
function sequentialRecord(budget, cases, seed) {
  const cut3 = Math.min(budget, cases);
  if (cut3 < MIN_BUDGET) return null;
  const { looks, levels } = sequentialPlan(cut3);
  return { v: 1, rule: SEQUENTIAL_RULE, budget: cut3, looks, levels, seed };
}
function refuseSequentialKey(metadata) {
  if (metadata && Object.hasOwn(metadata, SEQUENTIAL_KEY))
    throw new UsageError(`metadata key \`${SEQUENTIAL_KEY}\` is formyl's own`);
}
function withSequential(metadata, record) {
  refuseSequentialKey(metadata);
  return checkRunMetadata({ ...metadata, [SEQUENTIAL_KEY]: record }, "metadata");
}
var isWhole = (x) => typeof x === "number" && Number.isInteger(x);
function sequentialOf(run) {
  const m = run.metadata;
  if (m === null || typeof m !== "object" || Array.isArray(m)) return null;
  const r = m[SEQUENTIAL_KEY];
  if (r === null || typeof r !== "object" || Array.isArray(r)) return null;
  const { v, rule, budget, looks, levels, seed } = r;
  if (v !== 1 || rule !== SEQUENTIAL_RULE || !isWhole(budget) || budget < MIN_BUDGET) return null;
  if (!Array.isArray(looks) || looks.length !== LOOKS || !looks.every(isWhole)) return null;
  if (!looks.every((n, i) => i === 0 || n > looks[i - 1]) || looks[LOOKS - 1] !== budget) return null;
  if (!Array.isArray(levels) || levels.length !== LOOKS) return null;
  if (!levels.every((l) => typeof l === "number" && l > 0 && l < 1)) return null;
  if (typeof seed !== "string" || seed === "") return null;
  return { v: 1, rule: SEQUENTIAL_RULE, budget, looks: [...looks], levels: [...levels], seed };
}

// ../../packages/eval-core/src/engine.ts
var DEFAULT_BATCH = { outputs: 50, bytes: 4 * 1024 * 1024, ms: 2e3 };
var RESERVE_LIMIT = 2e3;
var SCORES_LIMIT = 1e4;
var ERROR_LIMIT_CHARS = 8192;
function cutText(text, max) {
  if (text.length <= max) return text;
  const cut3 = text.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(cut3) ? cut3.slice(0, -1) : cut3;
}
function completedOutput(job, o, what) {
  let { outcome: outcome2, error } = o;
  const { metrics } = o;
  const bad = outcome2 === null ? null : unstorable(outcome2);
  if (bad) {
    outcome2 = null;
    error = `${what} holds ${bad}, which formyl can't store; not kept${error ? `
${error}` : ""}`;
  }
  const base = {
    caseKey: job.caseKey,
    trial: job.trial,
    startedAt: o.startedAt.toISOString(),
    finishedAt: o.finishedAt.toISOString(),
    ...metrics ? { metrics } : {}
  };
  if (outputBytes({ outcome: outcome2, error, ...metrics ? { metrics } : {} }) > OUTPUT_LIMIT_BYTES) {
    outcome2 = null;
    error = `the outcome, its error and metrics are over ${OUTPUT_LIMIT_BYTES / 1024} KiB, api's limit for an output; not kept`;
  }
  return error === null ? { ...base, status: "ok", outcome: outcome2 } : { ...base, status: "error", outcome: outcome2, error: cutText(error, ERROR_LIMIT_CHARS) };
}
function storableText(text, what) {
  const bad = textProblem(text);
  return bad ? `(${what} not kept: it holds ${bad}, which formyl can't store)` : text;
}
var pairKey = (caseKey, trial) => `${caseKey}\0${trial}`;
async function findDataset(api, project, wanted) {
  const { datasets } = await api.listDatasets(project);
  const dataset = datasets.find((d) => d.name === wanted.name || d.id === wanted.name);
  if (!dataset) throw new UsageError(`project ${project} has no dataset named ${JSON.stringify(wanted.name)}`);
  const number = wanted.version ?? Math.max(0, ...dataset.versions.map((v) => v.number));
  const version = dataset.versions.find((v) => v.number === number);
  if (!version) throw new UsageError(`dataset ${dataset.name} has no version ${number}`);
  return { id: dataset.id, name: dataset.name, version: version.number, caseCount: version.caseCount };
}
var UUID2 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var JUDGE_TRIALS = { min: 1, max: 5, default: 1 };
function judgeTrialsOf(config) {
  const t = config !== null && typeof config === "object" && !Array.isArray(config) ? config.trials : void 0;
  return typeof t === "number" && Number.isInteger(t) && t >= JUDGE_TRIALS.min && t <= JUDGE_TRIALS.max ? t : JUDGE_TRIALS.default;
}
var runScorerOf = (s) => ({
  id: s.id,
  name: s.name,
  kind: s.kind,
  valueType: s.valueType,
  ...s.kind === "judge" ? { judgeTrials: judgeTrialsOf(s.config) } : {}
});
var pairwiseScorerMessage = (scorers) => `${scorers.map((s) => s.name).join(", ")}: a pairwise scorer, which judges two finished runs side by side, never one run, so a run can't be scored by it. Once this run and its baseline are finished, pair them: ` + scorers.map((s) => `formyl pairings create --baseline <runId> --candidate <runId> --scorer ${s.id}`).join("; ");
var archivedScorerMessage = (project, name, id) => `project ${project}'s scorer ${JSON.stringify(name)} is archived, so new runs can't use it. An owner can unarchive it on the console's Scorers page, or with: formyl scorers unarchive ${id}`;
async function resolveScorers(api, project, wanted) {
  const found = [];
  let all;
  const listed3 = (name, archived) => collect(
    paged(
      (c) => api.listScorers(project, name, c, archived),
      (a) => a.scorers
    )
  );
  for (const want of wanted) {
    let scorer;
    if (UUID2.test(want)) {
      all ??= await listed3(void 0, true);
      scorer = all.find((s) => s.id.toLowerCase() === want.toLowerCase());
    } else {
      scorer = (await listed3(want, false)).filter((s) => !s.archivedAt).at(-1);
      if (!scorer) scorer = (await listed3(want, true)).at(-1);
    }
    if (!scorer)
      throw new UsageError(
        `project ${project} has no scorer ${JSON.stringify(want)}. Make one for the scores your command writes with: formyl scorers create --project ${project} --name ${want} --kind upload --value-type number`
      );
    if (scorer.archivedAt) throw new UsageError(archivedScorerMessage(project, scorer.name, scorer.id));
    if (!found.some((s) => s.id === scorer.id)) found.push(runScorerOf(scorer));
  }
  return found;
}
async function collect(items) {
  const all = [];
  for await (const item of items) all.push(item);
  return all;
}
function defaultRunName(git3, now) {
  if (git3.commit) return `${git3.branch ?? "detached"}@${git3.commit.slice(0, 7)}`;
  return `eval ${now.toISOString().slice(0, 19).replace("T", " ")}`;
}
var runUrl = (consoleUrl, project, runId, workspace) => `${consoleUrl.replace(/\/+$/, "")}/w/${encodeURIComponent(project)}/runs/${runId}` + (workspace ? `?w=${encodeURIComponent(workspace)}` : "");
var comparisonUrl = (consoleUrl, project, baselineId, candidateIds, narrowedTo = {}, workspace) => `${consoleUrl.replace(/\/+$/, "")}/w/${encodeURIComponent(project)}/compare?baseline=${encodeURIComponent(baselineId)}&candidates=${candidateIds.map(encodeURIComponent).join(",")}` + (narrowedTo.metricsNone ? "&metrics=none" : "") + (narrowedTo.scorers ?? []).map((s) => `&scorer=${encodeURIComponent(s)}`).join("") + (workspace ? `&w=${encodeURIComponent(workspace)}` : "");
var journalPath = (cwd, runId) => join(cwd, ".formyl", "runs", `${runId}.scores.jsonl`);
function createBatcher(api, runId, limits, onFailure, journal) {
  let pending = [];
  let bytes = 0;
  let timer;
  let chain = Promise.resolve();
  let failure;
  let journaling = journal !== void 0;
  const keep = async (scores) => {
    if (!journal || !journaling || scores.length === 0) return;
    try {
      await mkdir(dirname(journal.path), { recursive: true });
      const file = await open(journal.path, "a+");
      try {
        const { size } = await file.stat();
        if (size > 0) {
          const last = Buffer.alloc(1);
          await file.read(last, 0, 1, size - 1);
          if (last[0] !== 10) await file.write("\n");
        }
        for (const x of scores) await file.write(`${JSON.stringify(x)}
`);
      } finally {
        await file.close();
      }
    } catch (e) {
      const code2 = e.code;
      if (code2 !== "EROFS" && code2 !== "EACCES" && code2 !== "EPERM") throw e;
      journaling = false;
      journal.warn(
        `can't write the score journal ${journal.path} (${code2}): going on without it, so scores lost before their upload are not sent by --resume (the gate still fails on missing scores)`
      );
    }
  };
  const send = async (items) => {
    const scores = items.flatMap(
      (i) => i.scores.map((s) => ({
        caseKey: i.output.caseKey,
        trial: i.output.trial,
        scorer: s.scorer,
        value: s.value,
        ...s.reason === null ? {} : { reason: s.reason }
      }))
    );
    await keep(scores);
    await api.completeOutputs(
      runId,
      items.map((i) => i.output),
      randomUUID2()
    );
    for (let i = 0; i < scores.length; i += SCORES_LIMIT)
      await api.uploadScores(runId, scores.slice(i, i + SCORES_LIMIT), randomUUID2());
  };
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = void 0;
    const items = pending;
    pending = [];
    bytes = 0;
    if (items.length > 0 && !failure)
      chain = chain.then(() => failure ? void 0 : send(items)).catch((e) => {
        failure ??= e;
        onFailure(e);
      });
    return chain;
  };
  return {
    add(item) {
      pending.push(item);
      bytes += outputBytes(item.output);
      if (pending.length >= limits.outputs || bytes >= limits.bytes) void flush();
      else timer ??= setTimeout(() => void flush(), limits.ms);
    },
    /** Sends what is pending and waits for every batch; throws the first batch that failed. */
    async drain() {
      await flush();
      if (failure) throw failure;
    }
  };
}
async function reserveOutputs(api, runId, pairs) {
  const { outputs } = await api.createOutputs(
    runId,
    pairs.map((p) => ({ caseKey: p.caseKey, trial: p.trial }))
  );
  return pairs.map((_, j) => {
    const ref = outputs[j];
    if (!ref) throw new FormylError("reserving outputs: the answer is missing outputs");
    return ref.id;
  });
}
function createTally(log, todo, before, batcher, label = "") {
  const counts = { ran: 0, ok: 0, errors: 0, before };
  const problems = [];
  let shownErrors = 0;
  let lastProgress = Date.now();
  return {
    counts,
    add(job, done) {
      for (const text of done.problems) problems.push({ caseKey: job.caseKey, trial: job.trial, text });
      const { output } = done;
      counts.ran++;
      if (output.status === "ok") counts.ok++;
      else {
        counts.errors++;
        if (shownErrors++ < 5) log(`${label}${job.caseKey}/${job.trial}: ${(output.error ?? "").split("\n")[0]}`);
        else if (shownErrors === 6) log(`${label}(more errors are not shown here; the run has them all)`);
      }
      if (Date.now() - lastProgress > 5e3 || counts.ran === todo) {
        lastProgress = Date.now();
        log(`${label}${counts.ran} of ${todo} outputs run (${counts.errors} errors)`);
      }
      batcher.add({ output, scores: done.scores });
    },
    /** The problems, by case key and trial, each named `<caseKey>/<trial>: `. */
    problems() {
      problems.sort((a, b) => a.caseKey === b.caseKey ? a.trial - b.trial : a.caseKey < b.caseKey ? -1 : 1);
      return problems.map((p) => `${p.caseKey}/${p.trial}: ${p.text}`);
    }
  };
}
async function missingScores(api, runId, scorers) {
  if (scorers.length === 0) return [];
  const ok = /* @__PURE__ */ new Set();
  for await (const o of paged(
    (c) => api.listOutputs(runId, c),
    (a) => a.outputs
  ))
    if (o.status === "ok") ok.add(o.id);
  const counts = [];
  for (const scorer of scorers) {
    const scored = /* @__PURE__ */ new Set();
    for await (const x of paged(
      (c) => api.listScores(runId, scorer.id, c),
      (a) => a.scores
    ))
      if (ok.has(x.outputId)) scored.add(x.outputId);
    counts.push({ scorer, ok: ok.size, missing: ok.size - scored.size });
  }
  return counts;
}
async function resendJournal(api, runId, path, completed, scorers) {
  let text;
  try {
    text = await readFile2(path, "utf8");
  } catch {
    return 0;
  }
  const have = /* @__PURE__ */ new Set();
  for (const scorer of scorers.filter((x) => x.kind === "upload"))
    for await (const x of paged(
      (c) => api.listScores(runId, scorer.id, c),
      (a) => a.scores
    ))
      have.add(`${x.caseKey}\0${x.trial}\0${scorer.name}`);
  const latest = /* @__PURE__ */ new Map();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let x;
    try {
      x = JSON.parse(line);
    } catch {
      continue;
    }
    latest.set(`${x.caseKey}\0${x.trial}\0${x.scorer}`, x);
  }
  const send = [...latest.entries()].filter(
    ([key, x]) => completed.has(pairKey(x.caseKey, x.trial)) && !have.has(key) && scorers.some((s) => s.kind === "upload" && s.name === x.scorer)
  ).map(([, x]) => x);
  for (let i = 0; i < send.length; i += SCORES_LIMIT)
    await api.uploadScores(runId, send.slice(i, i + SCORES_LIMIT), randomUUID2());
  return send.length;
}
var isNamed2 = (s, named2) => named2.includes(s.name) || named2.some((n) => n.toLowerCase() === s.id.toLowerCase());
function refusePairwise(scorers, named2) {
  const pairwise = scorers.filter((s) => s.valueType === "preference" && isNamed2(s, named2));
  if (pairwise.length > 0) throw new UsageError(pairwiseScorerMessage(pairwise));
}
async function newRunParts(api, project, wanted, named2, checkScorers) {
  const dataset = await findDataset(api, project, wanted);
  if (dataset.caseCount === 0)
    throw new UsageError(`${dataset.name}@${dataset.version} has no cases: add some before running it`);
  const scorers = await resolveScorers(api, project, named2);
  refusePairwise(scorers, named2);
  checkScorers?.(scorers);
  return { dataset, scorers };
}
async function environmentRecord(input2, deps) {
  const fromEnv = teamEnvironmentFromEnv(deps.env);
  const team = checkTeamEnvironment(
    { ...fromEnv, ...input2.environment },
    "environment",
    Object.keys(fromEnv).length > 0
  );
  const bun = process.versions.bun;
  const cpus2 = typeof os.availableParallelism === "function" ? os.availableParallelism() : os.cpus().length;
  const uncommitted = await gitUncommitted(deps.cwd);
  const formyl = {
    client: deps.client.name,
    clientVersion: deps.client.version,
    os: process.platform,
    arch: process.arch,
    ...cpus2 > 0 ? { cpus: cpus2 } : {},
    runtime: bun ? "bun" : "node",
    runtimeVersion: bun ?? process.versions.node,
    concurrency: input2.concurrency,
    trials: input2.trials ?? 1,
    ...uncommitted === null ? {} : { uncommitted },
    machine: hostHash((deps.hostname ?? os.hostname)())
  };
  return { v: 1, formyl, team };
}
async function resumedScorers(api, project, detail, named2, checkScorers) {
  const projectScorers = await collect(
    paged(
      (c) => api.listScorers(project, void 0, c, true),
      (a) => a.scorers
    )
  );
  const scorers = projectScorers.filter((s) => detail.scorers.includes(s.id)).map(runScorerOf);
  const others = named2.filter((n) => !scorers.some((s) => isNamed2(s, [n])));
  refusePairwise(
    others.flatMap((n) => {
      const s = projectScorers.filter((x) => isNamed2(x, [n])).at(-1);
      return s ? [runScorerOf(s)] : [];
    }),
    others
  );
  checkScorers?.(scorers);
  return scorers;
}
function refuseOtherDataset(wanted, detail) {
  if (wanted && (wanted.name !== detail.dataset.name && wanted.name !== detail.dataset.id || wanted.version !== void 0 && wanted.version !== detail.dataset.version))
    throw new UsageError(
      `run ${detail.id} is of ${detail.dataset.name}@${detail.dataset.version}, not ${wanted.name}${wanted.version ? `@${wanted.version}` : ""}`
    );
}
async function warnResumedEnvironment(input2, deps, runs) {
  const stored = runs.flatMap(({ run, role }) => {
    const record = storedEnvironment(run.metadata);
    return record === null ? [] : [{ run, role, record }];
  });
  const [first] = stored;
  if (first === void 0) return;
  let now;
  try {
    now = await environmentRecord({ ...input2, trials: first.run.trials }, deps);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    deps.log(`warning: the environment isn't compared with the run's: ${e.message}`);
    return;
  }
  for (const { run, role, record } of stored) {
    const changes = environmentChanges(record, now) ?? [];
    if (changes.length > 0) deps.log(resumeEnvironmentWarning(run.name, changes, role));
  }
}
async function completedPairs(api, runId) {
  const done = /* @__PURE__ */ new Set();
  for await (const o of paged(
    (c) => api.listOutputs(runId, c),
    (a) => a.outputs
  ))
    if (o.status !== null) done.add(pairKey(o.caseKey, o.trial));
  return done;
}
async function runEvaluation(input2, deps) {
  const { api, log } = deps;
  const { project } = input2;
  let run;
  let dataset;
  let scorers;
  let before = 0;
  const completed = /* @__PURE__ */ new Set();
  if (input2.resume) {
    const detail = await api.getRun(input2.resume);
    const runPair = runPairOf(detail.metadata);
    if (runPair) throw new UsageError(pairRunAloneMessage(detail.id, runPair, deps.pairResumeHint?.(detail.id)));
    refuseOtherDataset(input2.dataset, detail);
    if (detail.status === "finished" && !input2.continuing)
      log(`run ${detail.name} is finished; running the outputs it is missing, if any`);
    run = detail;
    dataset = await findDataset(api, project, { name: detail.dataset.id, version: detail.dataset.version });
    scorers = await resumedScorers(api, project, detail, input2.scorers, deps.checkScorers);
    for (const k of await completedPairs(api, detail.id)) completed.add(k);
    before = completed.size;
    if (before < dataset.caseCount * detail.trials && !input2.continuing)
      await warnResumedEnvironment(input2, deps, [{ run: detail }]);
  } else {
    if (!input2.dataset) throw new UsageError("--dataset is required (or --resume <runId>)");
    ({ dataset, scorers } = await newRunParts(api, project, input2.dataset, input2.scorers, deps.checkScorers));
    refuseRunPairKey(input2.metadata);
    const own = input2.sequentialRecord ? withSequential(input2.metadata, input2.sequentialRecord) : input2.metadata;
    if (!input2.sequentialRecord) refuseSequentialKey(input2.metadata);
    const metadata = withEnvironment(own, await environmentRecord(input2, deps));
    run = await api.createRun({
      project,
      dataset: dataset.id,
      version: dataset.version,
      name: input2.name ?? defaultRunName(deps.git, /* @__PURE__ */ new Date()),
      trials: input2.trials ?? 1,
      scorers: scorers.map((s) => s.id),
      metadata,
      ...input2.promptVersion ? { promptVersion: input2.promptVersion } : {},
      git: deps.git,
      source: deps.source
    });
  }
  const workspace = deps.workspace === void 0 ? await api.workspacePublicId() : deps.workspace;
  const url = runUrl(deps.consoleUrl, project, run.id, workspace);
  const total = (input2.only ? Math.min(input2.only.size, dataset.caseCount) : dataset.caseCount) * run.trials;
  if (!input2.continuing) {
    log(`run ${run.name} (${run.id}) of ${dataset.name}@${dataset.version}: ${url}`);
    if (before > 0) log(`resuming: ${before} of ${total} outputs were completed before`);
  }
  const withUrl = async (p) => {
    try {
      return await p;
    } catch (e) {
      if (e instanceof FormylError) {
        e.runUrl ??= url;
        e.runId ??= run.id;
      }
      throw e;
    }
  };
  if (input2.resume) {
    const resent = await withUrl(resendJournal(api, run.id, journalPath(deps.cwd, run.id), completed, scorers));
    if (resent > 0) log(`sent ${resent} scores again that were kept before their upload was cut off`);
  }
  const controller2 = new AbortController();
  const stopAll = () => controller2.abort();
  deps.signal?.addEventListener("abort", stopAll, { once: true });
  let fatal;
  const journal = journalPath(deps.cwd, run.id);
  const batcher = createBatcher(
    api,
    run.id,
    deps.batch ?? DEFAULT_BATCH,
    (e) => {
      fatal ??= e;
      controller2.abort();
    },
    { path: journal, warn: log }
  );
  deps.onStart?.();
  async function* jobs() {
    for (let cursor = null, first = true; first || cursor; first = false) {
      const page = await api.listCases(dataset.id, dataset.version, cursor);
      cursor = page.nextCursor;
      const pairs = page.cases.filter((c) => !input2.only || input2.only.has(c.key)).flatMap(
        (c) => Array.from({ length: run.trials }, (_, i) => ({
          caseKey: c.key,
          trial: i + 1,
          input: c.input,
          expected: c.expected ?? null,
          metadata: c.metadata ?? {}
        })).filter((p) => !completed.has(pairKey(p.caseKey, p.trial)))
      );
      for (let i = 0; i < pairs.length; i += RESERVE_LIMIT) {
        const chunk = pairs.slice(i, i + RESERVE_LIMIT);
        const ids = await reserveOutputs(api, run.id, chunk);
        for (const [j, p] of chunk.entries()) yield { ...p, outputId: ids[j] };
      }
    }
  }
  const tally = createTally(log, total - before, before, batcher);
  const { counts } = tally;
  const execute = async (job) => {
    const done = await deps.execute(job, { run, scorers, signal: controller2.signal });
    if (done) tally.add(job, done);
  };
  const iterator = jobs();
  const worker = async () => {
    while (!controller2.signal.aborted && !fatal) {
      let next;
      try {
        next = await iterator.next();
      } catch (e) {
        fatal ??= e;
        return;
      }
      if (next.done) return;
      await execute(next.value);
    }
  };
  await Promise.all(Array.from({ length: input2.concurrency }, worker));
  deps.signal?.removeEventListener("abort", stopAll);
  const interrupted = deps.signal?.aborted === true;
  const resume = deps.resumeHint(run.id);
  try {
    await batcher.drain();
  } catch (e) {
    fatal ??= e;
  }
  if (fatal) {
    const e = new FormylError(
      `${fatal.message}
The run stays running with the outputs it has (${url}). To finish it: ${resume}`
    );
    e.runUrl = url;
    e.runId = run.id;
    throw e;
  }
  const result = { url, workspace, dataset, scorers, counts, problems: tally.problems(), interrupted };
  if (interrupted) {
    log(`interrupted: the run stays running with the outputs it has. To finish it: ${resume}`);
    return { ...result, run };
  }
  if (input2.keepOpen) return { ...result, run };
  await deps.beforeFinish?.();
  const finished = await withUrl(api.finishRun(run.id, "finished"));
  await rm(journal, { force: true });
  if (input2.resume) {
    const named2 = scorers.filter((s) => s.kind === "upload" && isNamed2(s, input2.scorers));
    for (const c of await withUrl(missingScores(api, run.id, named2)))
      if (c.missing > 0) log(`${c.scorer.name}: ${c.missing} of the run's ${c.ok} ok outputs have no score`);
  }
  return { ...result, run: finished };
}

// ../../packages/eval-core/src/policy.ts
import { execFile as execFile2 } from "node:child_process";
import { lstat, open as open2, realpath } from "node:fs/promises";
import { isAbsolute, join as join2, relative, resolve, sep } from "node:path";
var NOT_A_REPOSITORY = /^fatal: not a git repository \(or any (?:of the parent directories|parent up to mount point)/;
function gitRoot(cwd, env) {
  return new Promise((done, failed) => {
    execFile2(
      "git",
      ["rev-parse", "--show-toplevel"],
      { cwd, env: { ...env, LC_ALL: "C" }, timeout: 5e3 },
      (error, stdout, stderr) => {
        const out = stdout.endsWith("\n") ? stdout.slice(0, -1) : stdout;
        if (!error && out !== "") return done(out);
        if (error?.code === 128 && NOT_A_REPOSITORY.test(stderr)) return done(null);
        const why = stderr.split("\n")[0] || (error?.killed ? "timed out" : String(error?.code ?? "no answer"));
        failed(new PolicyError(POLICY_FILE, null, `can't find the repository's root (git: ${why})`));
      }
    );
  });
}
async function policyBytes(cwd, env) {
  const start = resolve(cwd);
  const top = await gitRoot(start, env) ?? start;
  const root = await realpath(top).catch(() => top);
  const file = join2(root, POLICY_FILE);
  const refuse = (problem) => {
    throw new PolicyError(POLICY_FILE, null, problem);
  };
  const code2 = (e) => e.code ?? e.message;
  try {
    await lstat(file);
  } catch (e) {
    if (code2(e) === "ENOENT" || code2(e) === "ENOTDIR") return null;
    refuse(`can't be read (${code2(e)})`);
  }
  const real = await realpath(file).catch((e) => refuse(`can't be read (${code2(e)})`));
  const inside = relative(root, real);
  if (inside === "" || inside === ".." || inside.startsWith(`..${sep}`) || isAbsolute(inside))
    refuse("links outside the repository; the policy file must be in it");
  const handle = await open2(real, "r").catch((e) => refuse(`can't be read (${code2(e)})`));
  try {
    const info = await handle.stat();
    if (!info.isFile()) refuse("isn't a regular file");
    if (info.size > MAX_BYTES) refuse(TOO_LARGE);
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) refuse(TOO_LARGE);
    return { path: POLICY_FILE, bytes: new Uint8Array(buffer.subarray(0, length)) };
  } finally {
    await handle.close();
  }
}
function policyText(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new PolicyError(POLICY_FILE, null, "isn't UTF-8 text");
  }
}
async function readPolicyFile(cwd, env) {
  let file;
  try {
    file = await policyBytes(cwd, env);
  } catch (e) {
    if (e instanceof PolicyError) return { policy: e, file: null };
    throw e;
  }
  if (file === null) return { policy: null, file: null };
  try {
    return { policy: parsePolicy(policyText(file.bytes), file.path), file };
  } catch (e) {
    if (e instanceof PolicyError) return { policy: e, file };
    throw e;
  }
}

// ../../packages/eval-core/src/compare.ts
async function findBranchBaseline(api, q) {
  const { runs } = await api.listRuns({
    project: q.project,
    dataset: q.datasetId,
    version: q.version,
    branch: q.branch,
    status: "finished"
  });
  return runs.find((r) => r.id !== q.exclude) ?? null;
}
var SCORES_POLL_MS = 5e3;
var SCORED_BY_FORMYL = /* @__PURE__ */ new Set(["check", "judge"]);
function scoringShortfall(scorer, ok, scores) {
  if (scorer.kind === "judge") {
    const trials = scorer.judgeTrials ?? 1;
    const scored2 = /* @__PURE__ */ new Set();
    for (const s of scores) {
      const t = s.judgeTrial ?? 0;
      if (Number.isInteger(t) && t >= 0 && t < trials) scored2.add(`${s.outputId}\0${t}`);
    }
    return scored2.size >= ok * trials ? null : `${scorer.name} ${scored2.size} of ${ok * trials} judge trials`;
  }
  const scored = new Set(scores.map((s) => s.outputId)).size;
  return scored >= ok ? null : `${scorer.name} ${scored} of ${ok}`;
}
var scoresWaitingMessage = (short) => `waiting for formyl to score the run (${short.join(", ")})`;
var scoresTimeoutMessage = (timeoutMs, short, option = "--scores-timeout", subject = "this run") => `formyl's scores of ${subject} are not all in after ${timeoutMs / 1e3} s (${short.join(", ")}): not comparing without them. Compare later with formyl comparisons get, or raise ${option}.`;
async function waitForScores(api, q, log) {
  const waited = q.scorers.filter((s) => SCORED_BY_FORMYL.has(s.kind));
  if (waited.length === 0) return;
  const stopped = () => {
    if (q.signal?.aborted) throw new Interrupted("waiting for formyl's scores: interrupted");
  };
  const run = await api.getRun(q.runId);
  const ok = run.outputs.completed - run.outputs.errors;
  const deadline = Date.now() + q.timeoutMs;
  for (let logged = false; ; ) {
    stopped();
    const short = [];
    for (const s of waited) {
      const scores = [];
      for await (const score2 of paged(
        (c) => api.listScores(q.runId, s.id, c),
        (a) => a.scores
      ))
        scores.push(score2);
      const shortfall = scoringShortfall(s, ok, scores);
      if (shortfall) short.push(shortfall);
    }
    if (short.length === 0) return;
    if (Date.now() >= deadline) throw new ScoresLate(scoresTimeoutMessage(q.timeoutMs, short, q.timeoutName, q.subject));
    if (!logged) log(scoresWaitingMessage(short));
    logged = true;
    await api.pause(SCORES_POLL_MS, q.signal);
  }
}
var NO_METRICS = "without the outputs' metrics (agent_error_rate stays)";
var onlyScorers = (names, limited = []) => names.some((n) => limited.includes(n)) ? `only the scorers named with --scorer or limited in ${POLICY_FILE} (${names.join(", ")})` : `only the scorers named with --scorer (${names.join(", ")})`;
async function fetchComparison(api, q, log) {
  const only = (names) => onlyScorers(names, q.limited ?? []);
  const shares = q.shares ?? [];
  const sideOf = (side) => shares.filter((x) => x.side === side).map((x) => `${x.metric}:${String(x.threshold)}`);
  const [over, under] = [sideOf("over"), sideOf("under")];
  const keepMetrics = [.../* @__PURE__ */ new Set([...q.keepMetrics ?? [], ...shares.map((x) => x.metric)])];
  const query = {
    baseline: q.baseline,
    candidate: typeof q.candidate === "string" ? [q.candidate] : [...q.candidate],
    ...q.level !== void 0 && q.level !== 0.95 ? { level: String(q.level) } : {},
    ...over.length > 0 ? { over } : {},
    ...under.length > 0 ? { under } : {}
  };
  let narrowed = [];
  let unknownDropped = false;
  for (; ; ) {
    const r = await api.send(
      "comparing with the baseline",
      () => api.client.GET("/v1/comparisons", { params: { query }, parseAs: "text" }),
      { retry: true, pass: [422], ...q.signal ? { signal: q.signal } : {} }
    ).catch((e) => {
      if (e instanceof ApiError) throw new ComparisonRefused(e.message, e.status, e.body, e.retryAfterMs);
      throw e;
    });
    if (r.status === 200) {
      const text = r.body;
      return {
        comparison: JSON.parse(text),
        read: { text, signature: r.response.headers.get("formyl-signature"), request: api.sentQuery(r.response) },
        narrowed,
        narrowedTo: {
          ...query.scorer ? { scorers: query.scorer } : {},
          ...query.metrics === "none" ? { metricsNone: true } : {}
        }
      };
    }
    const body = r.body ?? {};
    const can = body.narrowWith ?? [];
    const tooBig = body.error === "comparison_too_large" || body.error === "too_many_metrics";
    const unknown = (Array.isArray(body.scorers) ? body.scorers : []).map(String);
    if (body.error === "unknown_scorer" && query.scorer && unknown.length > 0 && !unknownDropped) {
      unknownDropped = true;
      const asked = query.scorer;
      const kept = asked.filter((n) => !unknown.includes(n));
      narrowed = narrowed.filter((x) => x !== only(asked));
      if (kept.length > 0) {
        query.scorer = kept;
        narrowed.unshift(only(kept));
      } else delete query.scorer;
      if (narrowed.length > 0) {
        log(`neither run has ${unknown.join(", ")}; asking again ${narrowed.join(", ")}`);
        continue;
      }
    }
    if (tooBig && narrowed.length === 0) {
      const plan = planNarrowing({ named: q.named, keepMetrics, can });
      if (plan.scorers) {
        query.scorer = plan.scorers;
        narrowed.push(only(plan.scorers));
      }
      if (plan.metricsNone) {
        query.metrics = "none";
        narrowed.push(NO_METRICS);
      }
      if (narrowed.length > 0) {
        log(`the comparison is over api's limit (${body.error}); asking again ${narrowed.join(", ")}`);
        continue;
      }
      if (plan.refusal)
        throw new ComparisonRefused(`comparing with the baseline: ${terminalText(plan.refusal)}`, 422, body);
    }
    const what = narrowed.length > 0 ? "comparing with the baseline, narrowed" : "comparing with the baseline";
    throw new ComparisonRefused(describeNotComparable(what, r.body) ?? describeRefusal(what, 422, r.body), 422, r.body);
  }
}
var ESTIMATE_TIMEOUT_MS = 1e4;
var ESTIMATE_BUDGET_MS = 3e4;
async function askEstimate(api, query, timeoutMs, signal) {
  const what = "estimating the cases a limit needs";
  const timeout = new AbortController();
  let timer;
  let unlisten = () => {
  };
  const late = new Promise((resolve3, reject) => {
    timer = setTimeout(() => {
      timeout.abort();
      resolve3(null);
    }, timeoutMs);
    if (!signal) return;
    const stopped = () => reject(new Interrupted(`${what}: interrupted`));
    if (signal.aborted) return stopped();
    signal.addEventListener("abort", stopped, { once: true });
    unlisten = () => signal.removeEventListener("abort", stopped);
  });
  const stop = signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal;
  const asked = api.send(what, (s) => api.client.GET("/v1/comparisons/estimate", { params: { query }, ...s ? { signal: s } : {} }), {
    retry: false,
    signal: stop
  }).then((r) => usableEstimate(r.body) ? r.body : null);
  try {
    return await Promise.race([asked, late]);
  } catch (e) {
    if (signal?.aborted) throw e instanceof Interrupted ? e : new Interrupted(`${what}: interrupted`);
    return null;
  } finally {
    clearTimeout(timer);
    unlisten();
    asked.catch(() => {
    });
  }
}
async function fetchLimitEstimates(api, q) {
  const timeoutMs = q.timeoutMs ?? ESTIMATE_TIMEOUT_MS;
  const deadline = performance.now() + (q.budgetMs ?? ESTIMATE_BUDGET_MS);
  const allowed = () => {
    const left = deadline - performance.now();
    return left > 0 ? Math.min(timeoutMs, left) : null;
  };
  const estimates = {};
  for (const l of q.limits.filter(asksEstimate)) {
    const first = allowed();
    if (first === null) break;
    const target = "scorer" in l.target ? {
      scorer: q.comparison.scorers.find((s) => s.presentIn === "both" && s.scorer.name === nameOfTarget(l))?.scorer.id ?? nameOfTarget(l)
    } : l.share ? { metric: l.target.metric, [l.share.side]: String(l.share.threshold) } : { metric: l.target.metric };
    const query = {
      baseline: q.baseline,
      candidate: q.candidate,
      ...target,
      limit: l.limit,
      ...l.gain === null ? {} : { gain: l.gain },
      effect: 0,
      power: 0.8
    };
    const fits = (e) => e && estimateFits(l, e) ? e : null;
    const alone = fits(await askEstimate(api, { ...query, arms: "candidate" }, first, q.signal));
    let estimate = alone;
    if (alone && needsBothRuns(alone)) {
      const second = allowed();
      estimate = second === null ? null : fits(await askEstimate(api, { ...query, arms: "both" }, second, q.signal));
    }
    if (estimate) estimates[limitKey(l.target)] = estimate;
  }
  return estimates;
}
var nameOfTarget = (l) => "scorer" in l.target ? l.target.scorer : l.target.metric;
function readRun(r) {
  const x = r;
  const d = x?.dataset;
  if (typeof x?.id !== "string" || typeof x.name !== "string" || !d) return null;
  if (typeof d.id !== "string" || typeof d.name !== "string" || typeof d.version !== "number") return null;
  return { id: x.id, name: x.name, dataset: { id: d.id, name: d.name, version: d.version } };
}
async function findNearby(api, q) {
  const nearby = { otherVersion: null, newest: null, running: null };
  const apart = async (part) => {
    try {
      await part();
    } catch (e) {
      if (!(e instanceof FormylError) || e instanceof Interrupted || e instanceof UsageError) throw e;
    }
  };
  const isCount = (n) => typeof n === "number" && Number.isInteger(n);
  await apart(async () => {
    const onBranch = await api.listRuns({
      project: q.project,
      dataset: q.dataset.id,
      branch: q.branch,
      status: "finished",
      limit: 2
    });
    const other = onBranch.runs.map(readRun).find(
      (r) => r !== null && r.id !== q.exclude && r.dataset.id === q.dataset.id && r.dataset.version !== q.dataset.version
    );
    if (!other) return;
    const { datasets } = await api.listDatasets(q.project);
    const found = datasets.find((d) => d.id === q.dataset.id);
    const theirs = found?.versions.find((v) => v.number === other.dataset.version);
    const ours = found?.versions.find((v) => v.number === q.dataset.version);
    if (found && theirs && ours && isCount(theirs.caseCount) && isCount(ours.caseCount)) {
      nearby.otherVersion = {
        runName: other.name,
        name: other.dataset.name,
        version: other.dataset.version,
        caseCount: theirs.caseCount
      };
      nearby.running = { id: found.id, name: found.name, version: ours.number, caseCount: ours.caseCount };
    }
  });
  await apart(async () => {
    const ofThis = await api.listRuns({
      project: q.project,
      dataset: q.dataset.id,
      version: q.dataset.version,
      status: "finished",
      limit: 2
    });
    const newest = ofThis.runs.map(readRun).find(
      (r) => r !== null && r.id !== q.exclude && r.dataset.id === q.dataset.id && r.dataset.version === q.dataset.version
    );
    if (newest) nearby.newest = { id: newest.id, name: newest.name };
  });
  return nearby;
}
function otherVersionSentence(o, running) {
  const t = terminalText;
  const counts = o.caseCount === running.caseCount ? `with ${casesOf(o.caseCount)} too` : `with ${casesOf(o.caseCount)}, not ${running.caseCount === 1 ? casesOf(1) : running.caseCount}`;
  return `Its newest finished run there, ${t(o.runName)}, is of ${t(o.name)}@${o.version} ${counts}, and runs of different versions can't be compared.`;
}
function actionNoBaselineAdvice(running, branch) {
  const t = terminalText;
  return `Run the eval on pushes to ${t(branch)} to make a baseline of ${t(running.name)}@${running.version}, or use baseline: rerun.`;
}
function judgedScorers(named2, limited, scorers) {
  const sameScorer = (a, b) => a === b || scorers.some((s) => isNamed2(s, [a]) && isNamed2(s, [b]));
  const judged2 = [...named2];
  for (const name of limited) if (!judged2.some((n) => sameScorer(n, name))) judged2.push(name);
  return { judged: judged2, namedWithoutLimit: named2.filter((n) => !limited.some((l) => sameScorer(n, l))) };
}
function narrowingOf(request, limited) {
  const scorers = request.scorer ?? [];
  const metricsNone = (request.metrics ?? []).includes("none");
  return {
    narrowed: [...scorers.length > 0 ? [onlyScorers(scorers, limited)] : [], ...metricsNone ? [NO_METRICS] : []],
    narrowedTo: { ...scorers.length > 0 ? { scorers } : {}, ...metricsNone ? { metricsNone: true } : {} }
  };
}
var todayUtc = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
async function compareWithBaseline(api, q, log) {
  let info;
  if (q.baseline.kind === "run") {
    if (q.baseline.id === q.runId) throw new UsageError("--baseline names this run itself");
    info = { id: q.baseline.id };
  } else if (q.baseline.pinned) {
    info = q.baseline.pinned;
  } else {
    const { branch, from } = await defaultBranch(q.cwd, q.env, q.baselineBranch);
    const found = await findBranchBaseline(api, {
      project: q.project,
      datasetId: q.dataset.id,
      version: q.dataset.version,
      branch,
      exclude: q.runId
    });
    if (!found)
      return {
        found: false,
        none: `no baseline: ${q.dataset.name}@${q.dataset.version} has no finished run on ${branch} (the default branch, from ${from})`,
        nearby: await findNearby(api, { project: q.project, dataset: q.dataset, branch, exclude: q.runId })
      };
    info = { id: found.id, branch, from };
  }
  const signal = q.signal;
  await waitForScores(
    api,
    {
      runId: q.runId,
      scorers: q.scorers,
      timeoutMs: q.scoresTimeoutMs,
      ...q.scoresTimeoutName ? { timeoutName: q.scoresTimeoutName } : {},
      ...signal ? { signal } : {}
    },
    log
  );
  if (q.waitAlso)
    await waitForScores(
      api,
      {
        runId: q.waitAlso.runId,
        scorers: q.waitAlso.scorers,
        timeoutMs: q.scoresTimeoutMs,
        subject: `the baseline run ${q.waitAlso.runId}`,
        ...q.scoresTimeoutName ? { timeoutName: q.scoresTimeoutName } : {},
        ...signal ? { signal } : {}
      },
      log
    );
  const policy = q.policy ?? null;
  const limited = limitedNames(policy instanceof PolicyError ? null : policy);
  const { judged: judged2, namedWithoutLimit } = judgedScorers(q.named, limited.scorers, q.scorers);
  const onRun2 = q.scorers.filter((s) => isNamed2(s, judged2));
  const missing = await missingScores(api, q.runId, onRun2);
  const fetched = await fetchComparison(
    api,
    {
      baseline: info.id,
      candidate: q.runId,
      named: judged2,
      keepMetrics: limited.metrics.filter((m) => m !== "agent_error_rate"),
      limited: limited.scorers,
      shares: limited.shares,
      ...q.level !== void 0 ? { level: q.level } : {},
      ...signal ? { signal } : {}
    },
    log
  );
  const candidate = fetched.comparison.candidates[0];
  if (!candidate) throw new ComparisonFailed("comparing with the baseline: the answer has no candidate");
  const decision = decide(candidate, {
    named: q.named,
    policy,
    missing,
    today: q.today ?? todayUtc(),
    ...q.unsent ? { unsent: q.unsent } : {},
    ...q.allowUncompared ? { allowUncompared: true } : {},
    ...q.allowUncomparedName ? { allowUncomparedName: q.allowUncomparedName } : {},
    project: q.project,
    trials: trialsOf(fetched.comparison),
    ...q.sequential ? { sequential: q.sequential } : {}
  });
  const asked = q.sequential && !q.sequential.last ? [] : decision.limits.filter(asksEstimate);
  if (asked.length > 0) log(`estimating how many cases would prove each ${limitWord(asked, true)}`);
  const estimates = q.sequential && !q.sequential.last ? {} : await fetchLimitEstimates(api, {
    baseline: info.id,
    candidate: q.runId,
    comparison: candidate,
    limits: decision.limits,
    ...signal ? { signal } : {}
  });
  return {
    found: true,
    baseline: info,
    comparison: fetched.comparison,
    narrowed: fetched.narrowed,
    url: comparisonUrl(q.consoleUrl, q.project, info.id, [q.runId], fetched.narrowedTo, q.workspace),
    missing,
    gate: decision.gate,
    decision,
    judged: judged2,
    limited: limited.scorers,
    namedWithoutLimit,
    estimates,
    read: fetched.read
  };
}

// ../../packages/eval-core/src/outcome.ts
var OUTCOME_LABELS = {
  regression: "Regression",
  not_judged: "Not judged",
  limit_not_proven: "Limit not proven",
  limits_passed: "Limits passed, not proven",
  low_coverage: "Low coverage",
  limits_proven: "Limits proven",
  inconclusive: "Inconclusive",
  improved: "Improved",
  no_baseline: "No baseline",
  skipped: "Skipped"
};
var CLI_NAMES = {
  named: "named with --scorer",
  allowUncompared: "--allow-uncompared",
  requireBaseline: "--require-baseline"
};
var USABLE_PAIRS = "a usable pair is a matched case with a usable score in both runs";
var count2 = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
var list = (names) => names.length <= 1 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
var isAre = (names) => names.length === 1 ? "is" : "are";
var WORD = {
  worse: "worse",
  not_judged: "not judged",
  too_few: "too few cases to tell",
  within_noise: "within noise",
  counts: "compared by counts, no verdict (a label scorer)",
  better: "better"
};
var matches2 = (s, name) => s.scorer.name === name || s.scorer.id.toLowerCase() === name.toLowerCase();
var wordOf = (v) => v.kind === "within_noise" ? verdictCell(v) : WORD[stateOf(v)];
function stateOf(v) {
  return v.kind === "too_few" ? "too_few" : v.kind;
}
function scorerItem(c, name, missing, trials) {
  const matched = c.cases.matched;
  const scorers = c.scorers.filter((s) => matches2(s, name));
  const both = scorers.find((s) => s.presentIn === "both");
  const lacking = missing.find((m) => m.scorer.name === name || m.scorer.id.toLowerCase() === name.toLowerCase());
  const why = [];
  const extra = [];
  if (lacking && lacking.missing > 0) {
    why.push(`${lacking.missing} of this run's ${lacking.ok} ok outputs have no score from it`);
    extra.push(`${lacking.missing} of this run's ${lacking.ok} ok outputs unscored`);
  }
  if (!both) {
    const where2 = new Set(scorers.map((s) => s.presentIn));
    why.push(
      where2.has("candidate") ? "the baseline has no scorer of this definition (a changed scorer is a new scorer)" : where2.has("baseline") ? "this run has no scorer of this definition" : "neither run has it"
    );
    return { name, state: "not_judged", why, line: `${name}: not compared: ${why.join("; ")}` };
  }
  const v = both.verdict;
  let state;
  if (v) state = stateOf(v);
  else if (both.valueType === "label") state = "counts";
  else {
    why.push("it has no verdict");
    state = "not_judged";
  }
  if (why.length > 0 && state !== "worse") state = "not_judged";
  const word = v ? wordOf(v) : both.valueType === "label" ? WORD.counts : "no verdict";
  const parts = [count2(matched, "matched case")];
  if (v) parts.push(count2(v.n, "usable pair"));
  if (v && trials) parts.push(trialsText(trials));
  if (both.missing || both.errored) {
    const lost = [both.missing ? `${both.missing} missing` : "", both.errored ? `${both.errored} errored` : ""];
    extra.push(
      `${lost.filter(Boolean).join(" and ")} ${both.missing + both.errored === 1 ? "trial score" : "trial scores"}, both runs together`
    );
  }
  return {
    name: both.scorer.name,
    state,
    why,
    line: `${both.scorer.name}: ${word}; ${[...parts, ...extra].join(", ")}`,
    ...v ? { pairs: v.n } : {}
  };
}
function metricItem(c, name, trials) {
  const builtIn = name === "agent_error_rate";
  const ms = c.metrics.filter((x) => x.metric === name && x.builtIn === builtIn);
  const m = builtIn ? ms[0] : ms.find((x) => x.presentIn === "both");
  if (!m?.verdict) {
    const why = [
      builtIn ? "it is not in the comparison" : m ? m.directionSource === "unset" && m.informational !== true ? "its direction is not set" : "it has no verdict" : ms.some((x) => x.presentIn === "candidate") ? "only this run has it" : ms.some((x) => x.presentIn === "baseline") ? "only the baseline has it" : "neither run has it"
    ];
    return { name, state: "not_judged", why, line: `${name}: not compared: ${why[0]}` };
  }
  const v = m.verdict;
  return {
    name,
    state: stateOf(v),
    why: [],
    line: `${name}: ${wordOf(v)}; ${count2(c.cases.matched, "matched case")}, ${count2(v.n, "usable pair")}` + (trials ? `, ${trialsText(trials)}` : ""),
    pairs: v.n
  };
}
function shareItem(c, t) {
  const name = targetName(t);
  const share = shareOf(t);
  const s = share && "metric" in t ? c.shares?.find((x) => x.metric === t.metric && x.side === share.side && x.threshold === share.threshold) : void 0;
  const v = s?.presentIn === "both" ? s.verdict : null;
  if (!v) return { name, state: "not_judged", why: ["it has no verdict"], line: `${name}: no verdict` };
  return {
    name,
    state: stateOf(v),
    why: [],
    line: `${name}: ${wordOf(v)}; ${count2(c.cases.matched, "matched case")}, ${count2(v.n, "usable pair")}`,
    pairs: v.n
  };
}
function decisionLines(d) {
  return [
    ...d.error ? [d.error.message] : [],
    ...d.failures.filter((f) => f.kind === "expired" || f.kind === "unsent").map((f) => f.text),
    ...d.notes
  ];
}
function decisionWhy(d, why, outcomeFails, instead) {
  if (d.why === "policy_error")
    return `An error in ${d.error?.path ?? POLICY_FILE} fails the check, whatever formyl compared.`;
  if (d.colour === "red" && !outcomeFails) return instead;
  return why;
}
function grayWhy(ls) {
  const ranges = ls.filter((l) => l.gain !== null).length;
  const kind2 = ranges === 0 ? "limit" : ranges === ls.length ? "range" : "limit or range";
  const many = ls.filter((l) => l.judgedOn === "too_many_values").length;
  const passes = "passes gray when its 95% interval is inside it, and fails when it isn't";
  if (many === 0) return `A ${kind2} on a score with no known range ${passes}: no number of cases proves it.`;
  if (many === ls.length) return `A ${kind2} whose bound can't be computed in time ${passes}.`;
  return `A ${kind2} on a score with no known range, or whose bound can't be computed in time, ${passes}.`;
}
function explainComparison(c, named2, decision, opts = {}) {
  const names = opts.names ?? CLI_NAMES;
  const matched = c.cases.matched;
  const gateFailed = decision.gate.failed;
  const same = (a, b) => a === b || c.scorers.some((s) => matches2(s, a) && matches2(s, b));
  const judgedNames = [];
  const limitedScorers = decision.limits.flatMap((l) => "scorer" in l.target ? [l.target.scorer] : []);
  for (const n of [...named2, ...limitedScorers]) if (!judgedNames.some((x) => same(x, n))) judgedNames.push(n);
  const isLimited = (i) => limitedScorers.some((n) => same(n, i.name));
  const scorers = judgedNames.map((n) => scorerItem(c, n, opts.missing ?? [], opts.trials));
  const errorRate = metricItem(c, "agent_error_rate", opts.trials);
  const informational2 = (n) => c.metrics.some((m) => m.metric === n && !m.builtIn && m.informational === true);
  const limitedMetrics = [
    ...new Set(
      decision.limits.flatMap((l) => "metric" in l.target && shareOf(l.target) === null ? [l.target.metric] : [])
    )
  ].filter((n) => n !== "agent_error_rate" && !informational2(n));
  const shares = decision.limits.filter((l) => shareOf(l.target) !== null).map((l) => shareItem(c, l.target));
  const metrics = [...limitedMetrics.map((n) => metricItem(c, n, opts.trials)), ...shares];
  const all = [...scorers, errorRate];
  const judged2 = scorers.length > 0 ? scorers : [errorRate];
  const having = (items, ...states) => items.filter((i) => states.includes(i.state));
  const compared = "formyl compared this run with the baseline";
  const allow = names.allowUncompared;
  const limited = decision.limits.length > 0;
  const unproven = decision.limits.filter((l) => !l.proven && !passesGray(l));
  const passedGray = decision.limits.filter(passesGray);
  let outcome2;
  let headline;
  let why;
  const worse = [...having(all, "worse"), ...having(metrics, "worse")];
  const unjudged2 = having(all, "not_judged");
  const few = having(judged2, "too_few");
  const noise = having(judged2, "within_noise");
  const counts = having(judged2, "counts");
  if (worse.length > 0) {
    outcome2 = "regression";
    const ns = worse.map((i) => i.name);
    headline = `${compared}, and ${list(ns)} ${isAre(ns)} worse, by more than noise.`;
    why = limited ? `A worse verdict for a scorer ${names.named}, for a score limited in ${POLICY_FILE}, or for agent_error_rate, fails the check.` : `A worse verdict for a scorer ${names.named}, or for agent_error_rate, fails the check.`;
  } else if (unjudged2.length > 0 && (gateFailed || unproven.length === 0)) {
    outcome2 = "not_judged";
    headline = `${compared}, but couldn't judge ${unjudged2.map((i) => `${i.name}: ${i.why.join("; ")}`).join("; ")}.`;
    why = gateFailed ? `What formyl can't judge fails the check rather than pass unseen; ${allow} passes it` + (unjudged2.some(isLimited) ? `, except for a score ${POLICY_FILE} limits.` : ".") : `The check passes only because of ${allow}: without it, what formyl can't judge fails it.`;
  } else if (unproven.length > 0) {
    outcome2 = "limit_not_proven";
    const ns = unproven.map((l) => targetName(l.target));
    headline = `${compared}, but couldn't show that ${list(ns)} stayed within your ${limitWord(unproven)}.`;
    const ranges = unproven.filter((l) => l.gain !== null).length;
    const newApi = decision.limits.some((l) => l.judgedOn !== "interval" && (l.judgedOn !== "not_computed" || l.n > 0));
    const grayOnly = unproven.every(
      (l) => (l.judgedOn === "no_range" || l.judgedOn === "too_many_values") && l.why === "outside"
    );
    const worst = "even with one more case at the worst value the score allows";
    why = grayOnly ? grayWhy(unproven) : newApi ? ranges === 0 ? `A limit is proven only when it holds ${worst}, over at least ${MIN_CASES} cases; an unproven limit fails the check.` : ranges === unproven.length ? `A range is proven only when both its ends hold ${worst}, over at least ${MIN_CASES} cases; an unproven range fails the check.` : `A limit is proven only when it holds ${worst}, and a range only when both its ends do, over at least ${MIN_CASES} cases; an unproven limit or range fails the check.` : ranges === 0 ? `A limit is proven only when the 95% interval's worst end is inside it, over at least ${MIN_CASES} cases; an unproven limit fails the check.` : ranges === unproven.length ? `A range is proven only when both ends of the 95% interval are inside it, over at least ${MIN_CASES} cases; an unproven range fails the check.` : `A limit is proven only when the 95% interval's worst end is inside it, and a range only when both ends are, over at least ${MIN_CASES} cases; an unproven limit or range fails the check.`;
  } else if (passedGray.length > 0 && !gateFailed) {
    outcome2 = "limits_passed";
    const ns = passedGray.map((l) => targetName(l.target));
    const many = passedGray.filter((l) => l.judgedOn === "too_many_values").length;
    const has2 = ns.length === 1 ? "it has" : "they have";
    headline = `${compared}, and ${list(ns)} stayed within your ${limitWord(passedGray)}, but ` + (many === 0 ? `can't be proven: ${has2} no known range.` : many === passedGray.length ? `can't be proven on this run: ${has2} too many distinct scores to bound in time.` : "can't be proven: they have no known range, or too many distinct scores to bound in time.");
    why = grayWhy(passedGray);
  } else if (few.length > 0) {
    outcome2 = "low_coverage";
    if (matched < MIN_CASES) {
      const ns = few.map((i) => i.name);
      headline = `${compared}, but ${matched === 0 ? "no cases matched" : `only ${count2(matched, "case")} matched`}, fewer than the ${MIN_CASES} it takes to tell a change, so it couldn't tell whether ${list(ns)} changed.`;
      why = "Too few cases doesn't fail the check, and isn't proof of no change.";
    } else {
      headline = `${compared}, but ${few.map((i) => `${i.name} has a usable score in both runs for only ${i.pairs ?? 0} of the ${matched} matched cases`).join("; ")}: fewer than the ${MIN_CASES} it takes to tell a change.`;
      why = !few.some((i) => scorers.includes(i)) ? "Too few cases doesn't fail the check, and isn't proof of no change." : gateFailed ? `With ${MIN_CASES} or more matched cases, missing or errored scores hide the result, so this fails the check; ${allow} passes it.` : `The check passes only because of ${allow}: without it, what formyl can't judge fails it.`;
    }
  } else if (limited && !gateFailed) {
    outcome2 = "limits_proven";
    const ns = decision.limits.map((l) => targetName(l.target));
    const how = decision.limits.some((l) => l.judgedOn === "limit_bound") ? "proven allowing for a failure the cases didn't show" : "proven by the 95% interval";
    headline = `${compared}, and ${list(ns)} stayed within your ${limitWord(decision.limits)}, ${how}.`;
    const kinds = limitWord(decision.limits, true);
    why = `Every ${kinds} is proven, and nothing that can fail the check is worse.`;
  } else if (noise.length > 0 || counts.length > 0) {
    outcome2 = "inconclusive";
    const clauses = [];
    if (noise.length > 0) {
      const ns = noise.map((i) => i.name);
      clauses.push(`couldn't tell whether ${list(ns)} changed: the change is within noise`);
    }
    if (counts.length > 0) {
      const ns = counts.map((i) => i.name);
      clauses.push(`${list(ns)} ${ns.length === 1 ? "has" : "have"} no verdict (a label scorer, compared by counts)`);
    }
    headline = `${compared}, but ${clauses.join("; ")}.`;
    why = noise.length > 0 ? "Within noise doesn't fail the check, and isn't proof of no change." : "A label scorer's counts don't fail the check: read them below.";
  } else {
    outcome2 = "improved";
    const ns = having(judged2, "better").map((i) => i.name);
    headline = `${compared}, and ${list(ns)} ${isAre(ns)} better, by more than noise.`;
    why = "Nothing that can fail the check is worse.";
  }
  const outcomeFails = outcome2 === "regression" || outcome2 === "limit_not_proven" || gateFailed && outcome2 !== "limits_proven";
  const evidence = [...all, ...metrics].map((i) => i.line);
  if (scorers.length === 0)
    evidence.push(
      limited ? `No scorer is ${names.named}: only agent_error_rate and what ${POLICY_FILE} limits can fail the check.` : `No scorer is ${names.named}: only agent_error_rate can fail the check.`
    );
  const skewing = (c.environmentDiffers ?? []).filter((d) => d.warns).map((d) => cut40(d.key));
  if (skewing.length > 0) evidence.push(`settings differ: ${skewing.join(", ")}`);
  const gaps = [];
  const oneRun = c.cases.onlyBaseline + c.cases.onlyCandidate;
  if (oneRun > 0)
    gaps.push(
      `${count2(oneRun, "case is", "cases are")} in one run only, so not compared: ${c.cases.onlyBaseline} only in the baseline, ${c.cases.onlyCandidate} only in this run.`
    );
  const errors = c.agentErrors.baseline + c.agentErrors.candidate;
  if (errors > 0)
    gaps.push(
      `The agent failed on ${count2(c.agentErrors.baseline, "trial")} in the baseline and ${c.agentErrors.candidate} in this run: failed trials have no scores, and count in agent_error_rate.`
    );
  if (c.unfinished && !opts.sequential) gaps.push("A run is unfinished: only the cases both runs have are compared.");
  gaps.push(...orderLines(c));
  return {
    outcome: outcome2,
    label: OUTCOME_LABELS[outcome2],
    compared: true,
    colour: decision.colour,
    failed: decision.colour === "red",
    headline,
    why: decisionWhy(
      decision,
      why,
      outcomeFails,
      /passes only because/.test(why) ? `What formyl couldn't judge was passed by ${allow}; the check fails on what's said below.` : "Nothing formyl compared fails the check; it fails on what's said below."
    ),
    limits: renderLimits(decision.limits, {
      project: opts.project,
      estimates: opts.estimates,
      ...opts.sequential ? { sequential: opts.sequential } : {}
    }),
    decision: decisionLines(decision),
    evidence,
    gaps
  };
}
function explainNoBaseline(none, decision, opts = {}) {
  const names = opts.names ?? CLI_NAMES;
  const what = none.replace(/^no baseline: /, "");
  const required2 = decision.failures.some((f) => f.kind === "no_baseline");
  const why = required2 ? `A missing baseline fails the check: ${names.requireBaseline} asks for one.` : `A missing baseline doesn't fail the check, and isn't proof of no change; ${names.requireBaseline} makes it fail.`;
  return {
    outcome: "no_baseline",
    label: OUTCOME_LABELS.no_baseline,
    compared: false,
    colour: decision.colour,
    failed: decision.colour === "red",
    headline: [`${what}: nothing to compare against, so nothing was compared.`, ...opts.besides ?? []].join(" "),
    why: decisionWhy(
      decision,
      why,
      required2,
      "A missing baseline doesn't fail the check; it fails on what's said below."
    ),
    limits: [],
    decision: decisionLines(decision),
    evidence: [],
    gaps: []
  };
}
function explainSkipped(headline, why) {
  return {
    outcome: "skipped",
    label: OUTCOME_LABELS.skipped,
    compared: false,
    colour: "gray",
    failed: false,
    headline,
    why,
    limits: [],
    decision: [],
    evidence: [],
    gaps: []
  };
}
var failsCheck = (d) => d !== null && d.colour === "red" && (d.why === "policy_error" || d.failures.some((f) => f.kind !== "unsent"));

// ../../packages/eval-core/src/paired.ts
import { rm as rm2 } from "node:fs/promises";
var ROLES = ["baseline", "candidate"];
async function orderOf(deps, dataset, seed) {
  const keys = [];
  for await (const c of paged(
    (cursor) => deps.api.listCases(dataset.id, dataset.version, cursor),
    (a) => a.cases
  ))
    keys.push(c.key);
  return alternateOrder(seed, keys);
}
async function openPair(input2, deps) {
  const { api } = deps;
  const { project } = input2;
  if (!input2.dataset) throw new UsageError("--dataset is required");
  const { dataset, scorers } = await newRunParts(api, project, input2.dataset, input2.scorers, deps.checkScorers);
  const runPair = (deps.newPair ?? newRunPair)();
  const recordOf = (role) => ({
    id: runPair.id,
    role,
    rule: RUN_PAIR_RULE,
    seed: runPair.seed
  });
  const environment = await environmentRecord(input2, deps);
  const own = input2.sequentialRecord ? withSequential(input2.metadata, input2.sequentialRecord) : input2.metadata;
  if (!input2.sequentialRecord) refuseSequentialKey(input2.metadata);
  const metadata = {
    baseline: withEnvironment(withRunPair(own, recordOf("baseline")), environment),
    candidate: withEnvironment(withRunPair(own, recordOf("candidate")), environment)
  };
  const name = input2.name ?? defaultRunName(deps.git, /* @__PURE__ */ new Date());
  const trials = input2.trials ?? 1;
  const make = (role, runName2, git3) => api.createRun({
    project,
    dataset: dataset.id,
    version: dataset.version,
    name: runName2,
    trials,
    scorers: scorers.map((s) => s.id),
    metadata: metadata[role],
    ...input2.promptVersion ? { promptVersion: input2.promptVersion } : {},
    git: git3,
    source: deps.source
  });
  const baselineRun = await make(
    "baseline",
    input2.against.name ?? `${name}-baseline`,
    input2.against.git ?? { commit: deps.git.commit, branch: null }
  );
  let order;
  let candidateRun;
  try {
    order = await orderOf(deps, dataset, runPair.seed);
    candidateRun = await make("candidate", name, deps.git);
  } catch (e) {
    await api.finishRun(baselineRun.id, "failed").catch(() => void 0);
    if (e instanceof Error)
      e.message += `
The pair's baseline run ${baselineRun.id} is marked failed: start a new pair.`;
    throw e;
  }
  return {
    record: recordOf("candidate"),
    runs: { baseline: baselineRun, candidate: candidateRun },
    dataset,
    scorers: { baseline: scorers, candidate: scorers },
    order,
    trials,
    completed: { baseline: /* @__PURE__ */ new Set(), candidate: /* @__PURE__ */ new Set() }
  };
}
async function resumePair(input2, deps) {
  const { api, log } = deps;
  const { project } = input2;
  const detail = await api.getRun(input2.resume);
  const record = runPairOf(detail.metadata);
  if (!record) throw new UsageError(notAPairMessage(detail.id));
  if (detail.status === "failed")
    throw new UsageError(
      `run ${detail.id} is the ${record.role} of pair ${record.id}, and it is marked failed (a failed run can't be resumed): start a new pair`
    );
  refuseOtherDataset(input2.dataset, detail);
  const runs = await findRunPair(api, project, detail, record);
  const dataset = await findDataset(api, project, { name: detail.dataset.id, version: detail.dataset.version });
  const scorers = {
    baseline: await resumedScorers(api, project, runs.baseline, input2.scorers, deps.checkScorers),
    candidate: await resumedScorers(api, project, runs.candidate, input2.scorers, deps.checkScorers)
  };
  const completed = {
    baseline: await completedPairs(api, runs.baseline.id),
    candidate: await completedPairs(api, runs.candidate.id)
  };
  if (!input2.continuing) {
    for (const role of ROLES)
      if (runs[role].status === "finished")
        log(`${role} run ${runs[role].name} is finished; running the outputs it is missing, if any`);
    await warnResumedEnvironment(
      input2,
      deps,
      ROLES.filter((role) => completed[role].size < dataset.caseCount * detail.trials).map((role) => ({
        run: runs[role],
        role
      }))
    );
  }
  return {
    record: { ...record, role: "candidate" },
    runs,
    dataset,
    scorers,
    order: await orderOf(deps, dataset, record.seed),
    trials: detail.trials,
    completed
  };
}
async function runPairedEvaluation(input2, deps) {
  const { api, log } = deps;
  const resuming = input2.resume !== void 0;
  const open3 = resuming ? await resumePair(input2, deps) : await openPair(input2, deps);
  const { runs, dataset, scorers, order, trials, completed } = open3;
  const { project } = input2;
  const runPair = open3.record;
  const workspace = deps.workspace === void 0 ? await api.workspacePublicId() : deps.workspace;
  const urls = {
    baseline: runUrl(deps.consoleUrl, project, runs.baseline.id, workspace),
    candidate: runUrl(deps.consoleUrl, project, runs.candidate.id, workspace)
  };
  const total = (input2.only ? Math.min(input2.only.size, dataset.caseCount) : dataset.caseCount) * trials;
  const before = { baseline: completed.baseline.size, candidate: completed.candidate.size };
  if (!input2.continuing) {
    if (resuming) {
      const what = deps.commands ?? { baseline: "the baseline's command", candidate: "the candidate's command" };
      for (const role of ROLES)
        log(`resuming pair ${runPair.id}: the ${role} run ${runs[role].name} (${runs[role].id}) runs ${what[role]}`);
    }
    for (const role of ROLES)
      log(`${role} run ${runs[role].name} (${runs[role].id}) of ${dataset.name}@${dataset.version}: ${urls[role]}`);
    const ab = [...order.values()].filter((o) => o === "AB").length;
    log(`pair ${runPair.id}: ${ab} cases run the baseline first, ${order.size - ab} the candidate first`);
    if (before.baseline + before.candidate > 0)
      log(
        `resuming: ${before.baseline} of ${total} baseline outputs and ${before.candidate} of ${total} candidate outputs were completed before`
      );
  }
  const finishWith = deps.pairResumeHint?.(runs.candidate.id) ?? "resume the pair with either run's ID and both versions' commands, the baseline's and the candidate's";
  const both = `baseline ${runs.baseline.id} (${urls.baseline}) and candidate ${runs.candidate.id} (${urls.candidate}). ` + (deps.pairStopNote ?? `To finish the pair: ${finishWith}`);
  const withUrl = async (role, p) => {
    try {
      return await p;
    } catch (e) {
      if (e instanceof FormylError) {
        if (e.runId === void 0) e.runRole = role;
        e.runUrl ??= urls[role];
        e.runId ??= runs[role].id;
      }
      throw e;
    }
  };
  if (resuming)
    for (const role of ROLES) {
      const journal = journalPath(deps.cwd, runs[role].id);
      const resent = await withUrl(role, resendJournal(api, runs[role].id, journal, completed[role], scorers[role]));
      if (resent > 0) log(`${role}: sent ${resent} scores again that were kept before their upload was cut off`);
    }
  const controller2 = new AbortController();
  const stopAll = () => controller2.abort();
  deps.signal?.addEventListener("abort", stopAll, { once: true });
  let fatal;
  const journals = {
    baseline: journalPath(deps.cwd, runs.baseline.id),
    candidate: journalPath(deps.cwd, runs.candidate.id)
  };
  const batchers = Object.fromEntries(
    ROLES.map((role) => [
      role,
      createBatcher(
        api,
        runs[role].id,
        deps.batch ?? DEFAULT_BATCH,
        (e) => {
          fatal ??= e;
          controller2.abort();
        },
        { path: journals[role], warn: log }
      )
    ])
  );
  const tallies = {
    baseline: createTally(log, total - before.baseline, before.baseline, batchers.baseline, "baseline: "),
    candidate: createTally(log, total - before.candidate, before.candidate, batchers.candidate, "candidate: ")
  };
  deps.onStart?.();
  async function* pairCases() {
    async function* reserved(group) {
      const missing = (role) => group.flatMap(
        (c) => Array.from({ length: trials }, (_, i) => ({ caseKey: c.key, trial: i + 1 })).filter(
          (p) => !completed[role].has(pairKey(p.caseKey, p.trial))
        )
      );
      const ids = { baseline: /* @__PURE__ */ new Map(), candidate: /* @__PURE__ */ new Map() };
      for (const role of ROLES) {
        const pairs = missing(role);
        if (pairs.length === 0) continue;
        const reservedIds = await reserveOutputs(api, runs[role].id, pairs);
        for (const [n, p] of pairs.entries()) ids[role].set(pairKey(p.caseKey, p.trial), reservedIds[n]);
      }
      for (const c of group) {
        const jobsOf = (role) => Array.from({ length: trials }, (_, i) => {
          const outputId = ids[role].get(pairKey(c.key, i + 1));
          return outputId === void 0 ? null : { caseKey: c.key, trial: i + 1, input: c.input, expected: c.expected, metadata: c.metadata, outputId };
        });
        const jobs = { baseline: jobsOf("baseline"), candidate: jobsOf("candidate") };
        if (jobs.baseline.every((j) => j === null) && jobs.candidate.every((j) => j === null)) continue;
        const split = /* @__PURE__ */ new Set();
        for (let t = 0; t < trials; t++) if (jobs.baseline[t] === null !== (jobs.candidate[t] === null)) split.add(t);
        yield { caseKey: c.key, order: order.get(c.key), jobs, split };
      }
    }
    let seen = 0;
    for (let cursor = null, first = true; first || cursor; first = false) {
      const page = await api.listCases(dataset.id, dataset.version, cursor);
      cursor = page.nextCursor;
      let group = [];
      for (const c of page.cases) {
        if (!order.has(c.key))
          throw new FormylError(
            `case ${c.key} was added to ${dataset.name}@${dataset.version} after the pair was ordered`
          );
        seen++;
        if (input2.only && !input2.only.has(c.key)) continue;
        if ((group.length + 1) * trials > RESERVE_LIMIT) {
          yield* reserved(group);
          group = [];
        }
        group.push({ key: c.key, input: c.input, expected: c.expected ?? null, metadata: c.metadata ?? {} });
      }
      if (group.length > 0) yield* reserved(group);
    }
    if (seen !== order.size)
      throw new FormylError(`${dataset.name}@${dataset.version} lost cases after the pair was ordered`);
  }
  const stopped = () => controller2.signal.aborted || fatal !== void 0;
  const rejoined = /* @__PURE__ */ new Set();
  const runCase = async (c) => {
    const [first, second] = c.order === "AB" ? ROLES : ["candidate", "baseline"];
    for (let t = 0; t < trials; t++)
      for (const role of [first, second]) {
        const job = c.jobs[role][t];
        if (job === null || job === void 0) continue;
        if (stopped()) return;
        const done = await deps.execute(job, {
          run: runs[role],
          scorers: scorers[role],
          signal: controller2.signal,
          role
        });
        if (done) {
          tallies[role].add(job, done);
          if (c.split.has(t)) rejoined.add(c.caseKey);
        }
      }
  };
  const iterator = pairCases();
  const worker = async () => {
    while (!stopped()) {
      let next;
      try {
        next = await iterator.next();
      } catch (e) {
        fatal ??= e;
        return;
      }
      if (next.done) return;
      await runCase(next.value);
    }
  };
  await Promise.all(Array.from({ length: input2.concurrency }, worker));
  deps.signal?.removeEventListener("abort", stopAll);
  const interrupted = deps.signal?.aborted === true;
  for (const role of ROLES)
    try {
      await batchers[role].drain();
    } catch (e) {
      fatal ??= e;
    }
  if (rejoined.size > 0) log(splitCasesLine(rejoined.size));
  if (fatal) {
    const e = new FormylError(`${fatal.message}
Both runs stay running with the outputs they have: ${both}`);
    e.runUrl = urls.candidate;
    e.runId = runs.candidate.id;
    e.runRole = "candidate";
    throw e;
  }
  const resultOf = (role, run) => ({
    run,
    url: urls[role],
    workspace,
    dataset,
    scorers: scorers[role],
    counts: tallies[role].counts,
    problems: tallies[role].problems(),
    interrupted
  });
  if (interrupted) {
    log(`interrupted: both runs stay running with the outputs they have: ${both}`);
    return {
      baseline: resultOf("baseline", runs.baseline),
      candidate: resultOf("candidate", runs.candidate),
      pair: runPair.id
    };
  }
  if (input2.keepOpen)
    return {
      baseline: resultOf("baseline", runs.baseline),
      candidate: resultOf("candidate", runs.candidate),
      pair: runPair.id
    };
  await deps.beforeFinish?.();
  const finished = {
    baseline: await withUrl("baseline", api.finishRun(runs.baseline.id, "finished")),
    candidate: await withUrl("candidate", api.finishRun(runs.candidate.id, "finished"))
  };
  for (const role of ROLES) await rm2(journals[role], { force: true });
  if (resuming)
    for (const role of ROLES) {
      const named2 = scorers[role].filter((s) => s.kind === "upload" && isNamed2(s, input2.scorers));
      for (const c of await withUrl(role, missingScores(api, runs[role].id, named2)))
        if (c.missing > 0) log(`${role}: ${c.scorer.name}: ${c.missing} of the run's ${c.ok} ok outputs have no score`);
    }
  return {
    baseline: resultOf("baseline", finished.baseline),
    candidate: resultOf("candidate", finished.candidate),
    pair: runPair.id
  };
}

// ../../packages/eval-core/src/record.ts
import { createHash as createHash4 } from "node:crypto";

// ../../packages/eval-core/src/rules.ts
var RULES_HASH = true ? "6978e2f3e3e1145dd42b0d1fd21eb6694564cdb0358999323d3def38e33466e7" : null;

// ../../packages/eval-core/src/record.ts
var RECORD_FORMAT = 1;
var RECORD_REQUEST_BYTES = 4 * 1024 * 1024;
function errorStepOf(e) {
  if (e instanceof ScoresLate) return "scores";
  if (e instanceof ComparisonRefused || e instanceof ComparisonFailed) return "comparison";
  return "api";
}
var RecordUnstorable = class extends Error {
  name = "RecordUnstorable";
  reason;
  constructor(reason) {
    super(`the decision record can't be stored: ${reason}`);
    this.reason = reason;
  }
};
var sha256 = (text) => createHash4("sha256").update(text, "utf8").digest("hex");
var utf8Bytes = (text) => Buffer.byteLength(text, "utf8");
var HEX64 = /^[0-9a-f]{64}$/;
var TEXT_LIMIT = 1e3;
function cut(text) {
  if (text.length <= TEXT_LIMIT) return text;
  let end = TEXT_LIMIT - 1;
  const last = text.charCodeAt(end - 1);
  if (last >= 55296 && last <= 56319) end--;
  return `${text.slice(0, end)}\u2026`;
}
var targetJson = (t) => "scorer" in t ? { scorer: t.scorer } : {
  metric: t.metric,
  ...t.over === void 0 ? {} : { over: t.over },
  ...t.under === void 0 ? {} : { under: t.under }
};
function policyJson(p) {
  const exception = (e) => ({
    ...targetJson(e),
    allow: e.allow,
    reason: e.reason,
    expires: e.expires,
    line: e.line
  });
  return {
    version: p.version,
    mode: p.mode,
    limits: p.limits.map((l) => ({
      ...targetJson(l),
      ..."maxLoss" in l ? { maxLoss: l.maxLoss, ...l.maxGain === void 0 ? {} : { maxGain: l.maxGain } } : { maxIncrease: l.maxIncrease, ...l.maxDecrease === void 0 ? {} : { maxDecrease: l.maxDecrease } },
      line: l.line
    })),
    exceptions: p.exceptions.map(exception),
    path: p.path
  };
}
var policyErrorJson = (e) => ({ message: e.message, path: e.path, line: e.line });
function policyFileOf(q) {
  const error = q.error === void 0 ? null : cut(q.error);
  const of = { role: q.role, path: q.path, commit: q.commit };
  if (q.bytes === null) return { ...of, sha256: null, text: null, error };
  const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(q.bytes);
  const keep = q.keepText && utf8Bytes(text) <= MAX_BYTES && !text.includes("\0");
  return { ...of, sha256: sha256(policyHashText(text)), text: keep ? text : null, error };
}
function policySha256(policy) {
  if (policy === null) return null;
  return sha256(JSON.stringify(policy instanceof PolicyError ? { error: policyErrorJson(policy) } : policyJson(policy)));
}
var failuresOf = (r) => r === null ? [] : [...r.failures ?? [], ...(r.excepted ?? []).map((x) => x.failure)];
var byJson = (by) => by === null ? null : by.kind === "label" ? { kind: "label", login: by.login } : { kind: "exception", path: by.path, line: by.line };
function recordKey(candidateRunId, body) {
  const keyed = [
    candidateRunId,
    body.baselineRunId,
    body.pullRequest?.headSha ?? null,
    body.policy.sha256,
    body.colour,
    body.why,
    byJson(body.by),
    failuresOf(body.result).map((f) => ({
      target: f.target === null ? null : targetJson(f.target),
      kind: f.kind
    }))
  ];
  return sha256(JSON.stringify(keyed));
}
function byOf(d) {
  if (d.colour !== "gray") return null;
  if (d.why === "accepted") return { kind: "label", login: d.acceptedBy ?? "" };
  if (d.why === "exception")
    return { kind: "exception", path: d.policyPath ?? POLICY_FILE, line: d.excepted[0]?.exception.line ?? null };
  return null;
}
function comparisonOf(read, candidate, baseline) {
  const is = (id, run) => typeof id === "string" && run !== null && id.toLowerCase() === run.toLowerCase();
  const runs = `baseline ${baseline ?? "none"}, candidate ${candidate}`;
  if (baseline === null) throw new Error(`a decision record with no baseline can't hold a comparison (${runs})`);
  const request = "fromRecord" in read ? read.fromRecord.request : read.request;
  const named2 = request.baseline ?? [];
  const candidates = request.candidate ?? [];
  if (named2.length !== 1 || !is(named2[0], baseline) || candidates.length === 0 || !candidates.every((id) => is(id, candidate)))
    throw new Error(`the comparison's request doesn't name the record's runs (${runs})`);
  const copied = Object.fromEntries(Object.entries(request).map(([k, v]) => [k, [...v]]));
  const signatureOf = (x) => x !== null && x.length <= TEXT_LIMIT ? x : null;
  if ("fromRecord" in read) {
    if (!HEX64.test(read.fromRecord.sha256)) throw new Error("a from_record comparison's sha256 isn't SHA-256 hex");
    const signature = signatureOf(read.fromRecord.signature);
    return { text: null, sha256: read.fromRecord.sha256, request: copied, signature, leftOut: "from_record" };
  }
  let body;
  try {
    body = JSON.parse(read.text);
  } catch {
    throw new Error("the comparison's text isn't JSON");
  }
  const ids = Array.isArray(body?.candidates) ? body.candidates.map((x) => x?.run?.id) : [];
  if (!is(body?.baseline?.id, baseline) || ids.length === 0 || !ids.every((id) => is(id, candidate)))
    throw new Error(`the comparison isn't of the record's runs (${runs})`);
  return {
    text: read.text,
    sha256: sha256(read.text),
    request: copied,
    signature: signatureOf(read.signature),
    leftOut: null
  };
}
function inputsJson(i) {
  if (i.kind === "no_baseline")
    return {
      kind: i.kind,
      none: i.none,
      requireBaseline: i.requireBaseline,
      unsent: i.unsent,
      acceptedBy: i.acceptedBy,
      today: i.today,
      policyChanged: i.policyChanged
    };
  const s = i.sequential;
  return {
    kind: i.kind,
    named: [...i.named],
    allowUncompared: i.allowUncompared,
    allowUncomparedName: i.allowUncomparedName,
    missing: JSON.parse(JSON.stringify(i.missing)),
    unsent: i.unsent,
    acceptedBy: i.acceptedBy,
    today: i.today,
    policyChanged: i.policyChanged,
    project: i.project,
    trials: i.trials === null ? null : { baseline: i.trials.baseline, candidate: i.trials.candidate },
    sequential: s === null ? null : {
      at: {
        look: s.at.look,
        n: s.at.n,
        budget: s.at.budget,
        level: s.at.level,
        last: s.at.last,
        ranOut: s.at.ranOut
      },
      namedWithoutLimit: [...s.namedWithoutLimit],
      pairwiseNamed: [...s.pairwiseNamed]
    }
  };
}
function buildRecord(q) {
  const d = q.decision;
  if (d === null && q.error === void 0) throw new Error("a decision record needs a decision or an error");
  if (d !== null && q.error !== void 0) throw new Error("a decision record holds a decision or an error, not both");
  if (d !== null && q.inputs === null) throw new Error("a decision record's decision needs the inputs it was made on");
  if (d !== null && q.inputs?.kind === "compared" && q.read === null)
    throw new Error("a compared decision record needs the comparison it was decided on");
  if (d !== null && q.inputs?.kind === "no_baseline" && (q.baselineRunId !== null || q.read !== null))
    throw new Error("a decision record with no baseline names no baseline run and holds no comparison");
  if (q.policy.files.length > 2) throw new Error("a decision record holds at most 2 policy files");
  const decided = q.policy.decided;
  const step = q.error?.step ?? "api";
  const body = {
    v: RECORD_FORMAT,
    colour: d?.colour ?? "error",
    why: d?.why ?? step,
    by: d === null ? null : byOf(d),
    result: d === null ? null : JSON.parse(JSON.stringify(d)),
    error: d === null ? { step, message: cut(q.error?.message ?? "") } : null,
    comparison: q.read === null ? null : comparisonOf(q.read, q.candidateRunId, q.baselineRunId),
    policy: {
      sha256: policySha256(decided),
      parsed: decided === null || decided instanceof PolicyError ? null : policyJson(decided),
      error: decided instanceof PolicyError ? policyErrorJson(decided) : null,
      files: q.policy.files.map((f) => ({
        role: f.role,
        path: f.path,
        commit: f.commit,
        sha256: f.sha256,
        text: f.text,
        error: f.error
      }))
    },
    inputs: d === null || q.inputs === null ? null : inputsJson(q.inputs),
    pullRequest: q.pullRequest ? {
      repository: q.pullRequest.repository,
      number: q.pullRequest.number,
      headSha: q.pullRequest.headSha,
      baseSha: q.pullRequest.baseSha
    } : null,
    baselineRunId: q.baselineRunId,
    client: {
      name: q.client.name,
      version: q.client.version,
      rulesHash: q.rulesHash === void 0 ? RULES_HASH : q.rulesHash
    }
  };
  const problem = unstorableOf(body);
  if (problem !== null) throw new RecordUnstorable(problem);
  return { body, idempotencyKey: recordKey(q.candidateRunId, body) };
}
var PLACES = {
  by: "who let it pass",
  result: "the result",
  error: "the error",
  comparison: "the comparison",
  policy: "a policy value",
  inputs: "an input",
  pullRequest: "the pull request",
  baselineRunId: "the baseline",
  client: "the client"
};
var LETS_PASS = ["accepted", "exception", "no_baseline", "warn_mode"];
function unstorableOf(body) {
  for (const f of body.policy.files) {
    if (f.path.length < 1 || f.path.length > TEXT_LIMIT) return "a policy file's path is empty or over 1,000 characters";
    if (f.commit !== null && f.commit.length > 100) return "a policy file's commit is over 100 characters";
    if (f.error !== null && f.error.length > TEXT_LIMIT) return "a policy file's error is over 1,000 characters";
    if (f.text !== null && utf8Bytes(f.text) > MAX_BYTES) return "a policy file's text is over 65,536 bytes";
    if (f.text?.includes("\0")) return "a policy file's text holds a NUL character";
    if (f.sha256 !== null && !HEX64.test(f.sha256)) return "a policy file's sha256 isn't SHA-256 hex";
    if (f.text !== null && f.sha256 !== sha256(policyHashText(f.text)))
      return "a policy file's sha256 isn't that of its text";
  }
  if (body.colour === "gray" && LETS_PASS.includes(body.why))
    for (const f of failuresOf(body.result)) {
      const t = f.target;
      if (t !== null && ("scorer" in t ? t.scorer : t.metric).length > TEXT_LIMIT)
        return "a failure let pass names a target over 1,000 characters";
    }
  const bad = (v) => {
    if (typeof v === "string") return v.includes("\0") ? "nul" : v.isWellFormed() ? null : "utf16";
    if (Array.isArray(v)) {
      for (const x of v) {
        const b = bad(x);
        if (b) return b;
      }
    } else if (v !== null && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        const b = bad(k) ?? bad(x);
        if (b) return b;
      }
    return null;
  };
  const c = body.comparison;
  const whole2 = {
    ...body,
    comparison: c === null || c.text === null ? c : { ...c, text: JSON.parse(c.text) }
  };
  const first = ["policy", "inputs", "error", "comparison"];
  const parts = [...first, ...Object.keys(whole2).filter((k) => !first.includes(k))].map((k) => [
    k,
    whole2[k]
  ]);
  for (const [key, value] of parts) {
    const b = bad(value);
    if (b)
      return `${PLACES[key] ?? "the record"} holds ${b === "nul" ? "a NUL character" : "text that isn't well-formed UTF-16"}`;
  }
  return null;
}
function fitRecord(body, maxBytes = RECORD_REQUEST_BYTES) {
  const c = body.comparison;
  if (c === null || c.text === null || utf8Bytes(JSON.stringify(body)) <= maxBytes) return body;
  return { ...body, comparison: { ...c, text: null, leftOut: "too_large" } };
}
var RECORD_TRY_MS = 1e4;
var RECORD_BUDGET_MS = 2e4;
var VERIFICATIONS = /* @__PURE__ */ new Set(["verified", "unsigned", "failed"]);
var oneLine = (text) => text.replace(/\s*[\r\n]+\s*/g, " ").trim();
async function writeRecord(api, runId, made, q = {}) {
  const what = "recording the decision on the run";
  try {
    const answer = await api.createDecision(runId, made.body, made.idempotencyKey, {
      tries: 2,
      tryTimeoutMs: q.tryTimeoutMs ?? RECORD_TRY_MS,
      budgetMs: q.budgetMs ?? RECORD_BUDGET_MS,
      ...q.signal ? { signal: q.signal } : {}
    });
    if (answer.status === 404) {
      const code2 = answer.body?.error;
      if (code2 === "decisions_off" || code2 === "not_found") return { state: "off" };
      return { state: "not_recorded", reason: oneLine(describeRefusal(what, 404, answer.body)) };
    }
    const b = answer.body ?? {};
    const verification = b.verification?.state;
    if (typeof b.id !== "string" || typeof verification !== "string" || !VERIFICATIONS.has(verification))
      return { state: "not_recorded", reason: `${what}: api answered ${answer.status} without a record` };
    return {
      state: "recorded",
      id: b.id,
      verification,
      comparisonSha256: b.comparison?.sha256 ?? null,
      policySha256: b.policy?.sha256 ?? null
    };
  } catch (e) {
    const message2 = e instanceof Error ? e.message : String(e);
    return { state: "not_recorded", reason: oneLine(e instanceof FormylError ? message2 : `createDecision: ${message2}`) };
  }
}
var NOT_RECORDED_CHARS = 300;
function cutReason(text) {
  if (text.length <= NOT_RECORDED_CHARS) return text;
  let end = NOT_RECORDED_CHARS - 1;
  const last = text.charCodeAt(end - 1);
  if (last >= 55296 && last <= 56319) end--;
  return `${text.slice(0, end)}\u2026`;
}
var reasonLine = (reason) => reason.replace(/\s*[\r\n]+\s*/g, " ");
function notRecordedReason(reason) {
  return cutReason(reasonLine(reason).trim());
}
var needsAcceptance = (d, o) => d.colour === "gray" && LETS_PASS.includes(d.why) && o.state !== "recorded";
function recordedPolicy(p) {
  if (p.error) {
    const e = p.error;
    const error = new PolicyError(String(e.path ?? POLICY_FILE), typeof e.line === "number" ? e.line : null, "");
    error.message = String(e.message ?? "");
    return error;
  }
  return p.parsed ?? null;
}
function decideFromRecord(record, q = {}) {
  const i = record.inputs;
  if (i === null) throw new Error("this record holds no inputs to decide from");
  const acceptedBy = q.acceptedBy === void 0 ? i.acceptedBy : q.acceptedBy;
  const policy = recordedPolicy(record.policy);
  if (i.kind === "no_baseline")
    return decideNoBaseline({
      none: i.none,
      requireBaseline: i.requireBaseline,
      policy,
      unsent: i.unsent,
      acceptedBy,
      today: i.today,
      policyChanged: i.policyChanged
    });
  const body = record.comparison?.body;
  const candidate = body?.candidates?.[0];
  if (!candidate) throw new Error("this record's comparison isn't kept, so it can't be decided again");
  return decide(candidate, {
    named: i.named,
    policy,
    missing: i.missing,
    unsent: i.unsent,
    allowUncompared: i.allowUncompared,
    ...i.allowUncomparedName === null ? {} : { allowUncomparedName: i.allowUncomparedName },
    acceptedBy,
    today: i.today,
    policyChanged: i.policyChanged,
    ...i.project === null ? {} : { project: i.project },
    ...i.trials === null ? {} : { trials: i.trials },
    ...i.sequential === null ? {} : { sequential: i.sequential.at }
  });
}
function unreplayable(record, q = {}) {
  if (record.v > RECORD_FORMAT) return "format";
  if (record.colour === "error" || record.error !== null) return "execution_error";
  if (record.stripped) return "stripped";
  const kind2 = record.inputs?.kind;
  if (kind2 !== "compared" && kind2 !== "no_baseline" || record.result === null) return "format";
  if (kind2 === "compared") {
    const c = record.comparison;
    if (q.summary ? c === null || c.leftOut === "too_large" : !c?.body)
      return "left_out";
  }
  return null;
}

// ../../packages/eval-core/src/sequential.ts
import { randomBytes as randomBytes2 } from "node:crypto";

// ../../packages/eval-core/src/sequential-decide.ts
var listed2 = (parts) => parts.length <= 1 ? parts[0] ?? "" : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
function lookStop(d, opts) {
  const none = { stop: null, note: null };
  if (opts.at.last || d.why === "no_baseline" || d.failures.some((f) => f.kind === "no_baseline")) return none;
  const pairwise = new Set(opts.pairwiseNamed);
  const failures = d.failures.filter((f) => !(f.target && "scorer" in f.target && pairwise.has(f.target.scorer)));
  if (failures.some((f) => f.kind === "worse")) return { stop: "red", note: null };
  if (d.limits.length === 0) return none;
  const gray = d.limits.filter(passesGray);
  const blockers = opts.namedWithoutLimit.length + gray.length + opts.pairwiseNamed.length;
  const provable = d.limits.filter((l) => !passesGray(l));
  if (blockers === 0)
    return d.colour === "green" && d.why === "passed" && provable.every((l) => l.proven) ? { stop: "green", note: null } : none;
  if (failures.length > 0 || d.excepted.length > 0 || !provable.every((l) => l.proven)) return none;
  const names = (xs) => listed2(xs);
  const clauses = [
    ...opts.namedWithoutLimit.length > 0 ? [`${names(opts.namedWithoutLimit)} ${opts.namedWithoutLimit.length === 1 ? "has" : "have"} no limit`] : [],
    ...gray.length > 0 ? [
      `${names(gray.map((l) => `${"scorer" in l.target ? l.target.scorer : l.target.metric}'s`))} ${gray.length === 1 ? "limit" : "limits"} can't be proven`
    ] : [],
    ...opts.pairwiseNamed.length > 0 ? [
      `${names(opts.pairwiseNamed)} ${opts.pairwiseNamed.length === 1 ? "is" : "are"} judged only when both runs finish`
    ] : []
  ];
  const head = gray.length > 0 ? "Every limit that can be proven is" : "Every limit is proven";
  return { stop: null, note: `${head}, but ${clauses.join("; and ")}, so the run continues to its budget.` };
}

// ../../packages/eval-core/src/sequential.ts
function standingLook(record, complete) {
  if (record.looks.every((n) => n < complete)) return LOOKS - 1;
  return Math.max(
    0,
    record.looks.findIndex((n) => n >= complete)
  );
}
function lookAtOf(record, k, caseCount) {
  const last = k === LOOKS - 1;
  return {
    look: k,
    n: record.looks[k],
    budget: record.budget,
    level: record.levels[k],
    last,
    ranOut: last && record.budget >= caseCount
  };
}
async function completeCases(api, detail, keys) {
  const done = await completedPairs(api, detail.id);
  return keys.filter(
    (key) => Array.from({ length: detail.trials }, (_, i) => pairKey(key, i + 1)).every((p) => done.has(p))
  ).length;
}
async function stoppedLook(api, project, detail) {
  const record = sequentialOf(detail);
  if (!record) return null;
  const dataset = await findDataset(api, project, { name: detail.dataset.id, version: detail.dataset.version });
  const keys = await keysOf(api, dataset);
  return lookAtOf(record, standingLook(record, await completeCases(api, detail, keys)), keys.length);
}
async function keysOf(api, dataset) {
  const keys = [];
  for await (const c of paged(
    (cursor) => api.listCases(dataset.id, dataset.version, cursor),
    (a) => a.cases
  ))
    keys.push(c.key);
  return keys;
}
async function runSequentialEvaluation(input2, deps, look, opts) {
  const { api, log } = deps;
  const { budget, against, ...base } = input2;
  const paired = against !== void 0;
  const budgetName = opts.budgetName ?? "--budget";
  if (budget !== void 0 && (!Number.isInteger(budget) || budget < MIN_BUDGET))
    throw new UsageError(`${budgetName} must be a whole number of at least ${MIN_BUDGET} cases, not ${budget}`);
  const pair = paired ? (deps.newPair ?? newRunPair)() : null;
  const passDeps = pair ? { ...deps, newPair: () => pair } : deps;
  const pass = (over) => paired ? runPairedEvaluation({ ...base, against: against ?? {}, ...over }, passDeps) : runEvaluation({ ...base, ...over }, passDeps);
  const sums = /* @__PURE__ */ new Map();
  const add = (role, e) => {
    const was = sums.get(role);
    const now = was ? {
      counts: {
        ran: was.counts.ran + e.counts.ran,
        ok: was.counts.ok + e.counts.ok,
        errors: was.counts.errors + e.counts.errors,
        before: was.counts.before
      },
      problems: [...was.problems, ...e.problems]
    } : { counts: e.counts, problems: e.problems };
    sums.set(role, now);
    return { ...e, ...now };
  };
  const summed = (r) => "pair" in r ? { ...r, baseline: add("baseline", r.baseline), candidate: add("candidate", r.candidate) } : add("candidate", r);
  const resultOf = (r) => "pair" in r ? r.candidate : r;
  const pairedOf = (r) => "pair" in r ? r : null;
  const plain = async () => {
    const r = await pass({});
    return { result: resultOf(r), paired: pairedOf(r), at: null, last: null };
  };
  let record;
  let keys;
  let dataset;
  let start = 0;
  let finished = false;
  if (input2.resume) {
    const detail = await api.getRun(input2.resume);
    const stored = sequentialOf(detail);
    if (!stored) {
      if (budget !== void 0)
        throw new UsageError(`${budgetName} starts a new run; a resumed run keeps the size it began with.`);
      return plain();
    }
    record = stored;
    finished = detail.status !== "running";
    dataset = await findDataset(api, input2.project, { name: detail.dataset.id, version: detail.dataset.version });
    keys = await keysOf(api, dataset);
    if (budget !== void 0 && Math.min(budget, keys.length) !== record.budget)
      throw new UsageError(
        `${budgetName} ${budget} isn't run ${detail.id}'s budget of ${record.budget}; a resumed run keeps the size it began with.`
      );
    start = standingLook(record, await completeCases(api, detail, keys));
  } else {
    if (budget === void 0) throw new UsageError(`${budgetName} is required for a sequential run`);
    if (!input2.dataset) throw new UsageError("--dataset is required");
    dataset = await findDataset(api, input2.project, input2.dataset);
    keys = await keysOf(api, dataset);
    const made = sequentialRecord(budget, keys.length, pair?.seed ?? randomBytes2(16).toString("hex"));
    if (!made) {
      log(
        `The dataset has ${keys.length} cases, fewer than the ${MIN_BUDGET} a budget needs; it runs them all, as without ${budgetName}.`
      );
      return plain();
    }
    record = made;
  }
  const order = hashOrder(record.seed, keys);
  const prefix = (k) => new Set(order.slice(0, record.looks[k]));
  const pinned = { name: dataset.id, version: dataset.version };
  let runId = null;
  let noted = false;
  for (let k = start; k < LOOKS; k++) {
    const last = k === LOOKS - 1;
    const first = runId === null;
    const r = summed(
      await pass({
        only: prefix(k),
        ...last ? {} : { keepOpen: true },
        ...runId !== null ? { resume: runId, continuing: true } : input2.resume ? { resume: input2.resume } : { dataset: pinned, sequentialRecord: record }
      })
    );
    const result = resultOf(r);
    runId = result.run.id;
    if (first && !input2.resume) {
      const now = await keysOf(api, dataset);
      const before = new Set(keys);
      if (now.length !== keys.length || now.some((key) => !before.has(key)))
        throw new FormylError(
          `${dataset.name}@${dataset.version} changed while run ${runId} started, so its plan doesn't fit the version: start a new run`
        );
    }
    if (result.interrupted) return { result, paired: pairedOf(r), at: null, last: null };
    const at2 = lookAtOf(record, k, keys.length);
    const answer = await look(at2, runId, { result, paired: pairedOf(r) });
    if (last || finished) return { result, paired: pairedOf(r), at: at2, last: answer.result };
    const s = answer.decision ? lookStop(answer.decision, {
      at: at2,
      namedWithoutLimit: answer.namedWithoutLimit ?? opts.namedWithoutLimit ?? [],
      pairwiseNamed: opts.pairwiseNamed ?? []
    }) : { stop: null, note: null };
    if (s.note && !noted) {
      log(s.note);
      noted = true;
    }
    if (s.stop) {
      const closing = summed(await pass({ only: prefix(k), resume: runId, continuing: true }));
      return { result: resultOf(closing), paired: pairedOf(closing), at: at2, last: answer.result };
    }
  }
  throw new Error("unreachable: the last look returns");
}

// ../cli/src/files.ts
import { readFile as readFile3, stat } from "node:fs/promises";
var FILE_LIMIT_BYTES = 8 * 1024 * 1024;
async function readJsonFile(path) {
  let size;
  try {
    size = (await stat(path)).size;
  } catch {
    return { missing: true };
  }
  if (size > FILE_LIMIT_BYTES) return { problem: `is over ${FILE_LIMIT_BYTES / 1024 / 1024} MiB` };
  try {
    return { value: JSON.parse(await readFile3(path, "utf8")) };
  } catch {
    return { problem: "is not valid JSON" };
  }
}
async function readMetrics(path) {
  const read = await readJsonFile(path);
  if (read.missing) return { problems: [] };
  if (read.problem) return { problems: [`FORMYL_METRICS_FILE ${read.problem}; left out`] };
  const checked = checkMetrics(read.value);
  if (!checked.metrics) return { problems: ["FORMYL_METRICS_FILE must hold a JSON object of numbers; left out"] };
  return checked;
}
async function readScores(path, scorers) {
  const read = await readJsonFile(path);
  if (read.missing) return { scores: [], problems: [] };
  if (read.problem) return { scores: [], problems: [`FORMYL_SCORES_FILE ${read.problem}; left out`] };
  if (!Array.isArray(read.value))
    return {
      scores: [],
      problems: ["FORMYL_SCORES_FILE must hold a JSON array of { scorer, value, reason? }; left out"]
    };
  const checked = checkScores(read.value, scorers);
  return { scores: checked.scores ?? [], problems: checked.problems };
}

// ../cli/src/runner.ts
var LINK_KEYS = /* @__PURE__ */ new Set(["formyl.run", "formyl.output", "formyl.case_key"]);
var RESOURCE_VALUE_LIMIT = 255;
var STDERR_TAIL_BYTES = 4096;
var KILL_GRACE_MS = 5e3;
var DRAIN_MS = 2e3;
var MAX_DURATION_MS = 24 * 36e5;
function badEntry(entry) {
  const parts = entry.split("=");
  if (parts.length !== 2) return "not one key=value";
  const [key, value] = parts.map((p) => p.trim());
  if (key === "") return "an empty key";
  try {
    if (decodeURIComponent(key).length > RESOURCE_VALUE_LIMIT || decodeURIComponent(value).length > RESOURCE_VALUE_LIMIT)
      return `longer than ${RESOURCE_VALUE_LIMIT} characters`;
  } catch {
    return "a bad percent-encoding";
  }
  return null;
}
var entriesOf = (existing) => (existing ?? "").split(",").map((s) => s.trim()).filter((s) => s !== "");
function badResourceAttributes(existing) {
  return entriesOf(existing).flatMap((e) => {
    const why = badEntry(e);
    return why ? [`${e.length > 60 ? `${e.slice(0, 60)}\u2026` : e} (${why})`] : [];
  });
}
function resourceAttributes(existing, link) {
  const kept = entriesOf(existing).filter(
    (e) => badEntry(e) === null && !LINK_KEYS.has(decodeURIComponent((e.split("=")[0] ?? "").trim()))
  );
  const added = [`formyl.run=${encodeURIComponent(link.run)}`, `formyl.output=${encodeURIComponent(link.output)}`];
  if (link.caseKey.length <= RESOURCE_VALUE_LIMIT) added.push(`formyl.case_key=${encodeURIComponent(link.caseKey)}`);
  return [...kept, ...added].join(",");
}
function parseDuration(text) {
  const m = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h)?$/.exec(text.trim());
  if (!m) throw new UsageError(`${JSON.stringify(text)} is not a duration (300s, 5m, 1500ms)`);
  const n = Number(m[1]);
  const ms = n * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[m[2] ?? "s"];
  if (ms <= 0) throw new UsageError("a duration must be more than zero");
  if (ms > MAX_DURATION_MS)
    throw new UsageError(`${JSON.stringify(text)} is over 24 hours, the longest a duration may be`);
  return ms;
}
async function checkCommand(command, env, cwd) {
  const [file] = command;
  if (!file) throw new UsageError("give the command to run after --, e.g. formyl eval ... -- node agent.ts");
  if (command.length === 1 || process.platform === "win32") return;
  const runnable = async (path) => {
    try {
      await access(path, constants.X_OK);
      return true;
    } catch {
      return false;
    }
  };
  if (file.includes("/")) {
    if (await runnable(resolve2(cwd, file))) return;
    throw new UsageError(`${file}: not found, or not executable`);
  }
  for (const dir of (env.PATH ?? "").split(delimiter)) if (dir && await runnable(join3(dir, file))) return;
  throw new UsageError(`${file}: no such command on PATH`);
}
var groups = /* @__PURE__ */ new Map();
function groupAlive(pgid) {
  try {
    process.kill(-pgid, 0);
    return true;
  } catch {
    return false;
  }
}
function pruneGroups() {
  if (process.platform === "win32") return;
  for (const pgid of groups.keys()) if (!groupAlive(pgid)) groups.delete(pgid);
}
function killTree(child, signal) {
  try {
    if (process.platform !== "win32" && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch (e) {
    if (e.code !== "ESRCH")
      try {
        child.kill(signal);
      } catch {
      }
  }
}
function killAllCommands() {
  pruneGroups();
  for (const child of groups.values()) killTree(child, "SIGKILL");
}
function runCommand(command, opts) {
  const startedAt = /* @__PURE__ */ new Date();
  if (opts.signal?.aborted)
    return Promise.resolve({
      stdout: "",
      stdoutOver: false,
      stderrTail: "",
      exitCode: null,
      signal: null,
      timedOut: false,
      interrupted: true,
      startedAt,
      finishedAt: startedAt
    });
  return new Promise((done) => {
    const [file, ...args] = command;
    const child = spawn(file, args, {
      cwd: opts.cwd,
      env: opts.env,
      shell: command.length === 1,
      detached: process.platform !== "win32",
      stdio: ["pipe", "pipe", "pipe"]
    });
    if (child.pid) groups.set(child.pid, child);
    const out = [];
    let outBytes = 0;
    let stdoutOver = false;
    let err = Buffer.alloc(0);
    let timedOut = false;
    let interrupted = false;
    let spawnError;
    let exited;
    let finished = false;
    child.stdout.on("data", (c) => {
      if (stdoutOver) return;
      outBytes += c.length;
      if (outBytes > OUTPUT_LIMIT_BYTES) stdoutOver = true;
      else out.push(c);
    });
    child.stderr.on("data", (c) => {
      err = Buffer.concat([err, c]);
      if (err.length > STDERR_TAIL_BYTES * 2) err = err.subarray(err.length - STDERR_TAIL_BYTES);
    });
    child.stdin.on("error", () => {
    });
    child.stdin.end(JSON.stringify(opts.input ?? null));
    const stop = () => {
      killTree(child, "SIGTERM");
      setTimeout(() => {
        if (process.platform === "win32" || child.pid && groupAlive(child.pid)) killTree(child, "SIGKILL");
      }, KILL_GRACE_MS).unref();
    };
    const timer = setTimeout(() => {
      timedOut = true;
      stop();
    }, opts.timeoutMs);
    const onAbort = () => {
      interrupted = true;
      stop();
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    const finish2 = () => {
      if (finished) return;
      finished = true;
      pruneGroups();
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onAbort);
      child.stdout.destroy();
      child.stderr.destroy();
      const tail = err.length > STDERR_TAIL_BYTES ? err.subarray(err.length - STDERR_TAIL_BYTES) : err;
      done({
        stdout: Buffer.concat(out).toString("utf8"),
        stdoutOver,
        stderrTail: tail.toString("utf8"),
        exitCode: exited?.code ?? null,
        signal: exited?.signal ?? null,
        timedOut,
        interrupted,
        ...spawnError ? { spawnError } : {},
        startedAt,
        finishedAt: /* @__PURE__ */ new Date()
      });
    };
    child.on("error", (e) => {
      spawnError = e.message;
      finish2();
    });
    child.on("exit", (code2, signal) => {
      exited = { code: code2, signal };
      setTimeout(finish2, DRAIN_MS).unref();
    });
    child.on("close", finish2);
  });
}
function outputOf(job, r, metrics, timeoutMs) {
  const stderr = storableText(r.stderrTail.trimEnd(), "stderr");
  const withStderr = (head) => stderr ? `${head}
${stderr}` : head;
  let error = null;
  if (r.spawnError) error = `couldn't start the command: ${r.spawnError}`;
  else if (r.timedOut) error = withStderr(`timed out after ${timeoutMs / 1e3} s`);
  else if (r.exitCode !== 0)
    error = withStderr(r.exitCode === null ? `killed by ${r.signal ?? "a signal"}` : `exit code ${r.exitCode}`);
  const outcome2 = r.stdoutOver ? null : outcomeOf(r.stdout);
  if (r.stdoutOver) error = `stdout is over ${OUTPUT_LIMIT_BYTES / 1024} KiB, api's limit for an outcome; not kept`;
  return completedOutput(job, { outcome: outcome2, error, metrics, startedAt: r.startedAt, finishedAt: r.finishedAt }, "stdout");
}
function pairResumeCommand(project, runId, against, command) {
  const baseline = against ? shellWord(against.join(" ")) : "'<the baseline command>'";
  return `formyl eval --project ${project} --resume ${runId} --against-cmd ${baseline} -- ${command.map(shellWord).join(" ")}`;
}
async function runEval(input2, deps) {
  const { engineInput, against, single, paired } = await evalParts(input2, deps);
  if (against) return runPairedEvaluation({ ...engineInput, against }, paired);
  return runEvaluation(engineInput, single);
}
async function runSequentialEval(input2, deps, look, opts = {}) {
  const { budget, ...rest } = input2;
  const { engineInput, against, single, paired } = await evalParts(rest, deps);
  return runSequentialEvaluation(
    { ...engineInput, ...budget !== void 0 ? { budget } : {}, ...against ? { against } : {} },
    against ? paired : single,
    look,
    opts
  );
}
async function evalParts(input2, deps) {
  if (input2.concurrency < 1) throw new UsageError("--concurrency must be at least 1");
  await checkCommand(input2.command, deps.env, deps.cwd);
  const { command, timeoutMs, against, ...engineInput } = input2;
  if (against) await checkCommand(against.command, deps.env, against.cwd ?? deps.cwd);
  const base = {
    api: deps.api,
    cwd: deps.cwd,
    git: deps.git,
    consoleUrl: deps.consoleUrl,
    client: deps.client,
    env: deps.env,
    ...deps.workspace !== void 0 ? { workspace: deps.workspace } : {},
    log: deps.log,
    ...deps.signal ? { signal: deps.signal } : {},
    ...deps.batch ? { batch: deps.batch } : {},
    resumeHint: (runId) => `formyl eval --project ${input2.project} --resume ${runId} -- ${command.join(" ")}`,
    // A pair is resumed with both commands (#583); resuming one of its runs alone names the baseline's as a blank.
    pairResumeHint: (runId) => pairResumeCommand(input2.project, runId, against?.command, command),
    source: /^(true|1)$/i.test(deps.env.CI ?? "") ? "ci" : "cli",
    onStart: () => {
      const bad = badResourceAttributes(deps.env.OTEL_RESOURCE_ATTRIBUTES);
      if (bad.length > 0)
        deps.log(
          `OTEL_RESOURCE_ATTRIBUTES: leaving out ${bad.join(", ")}: an OpenTelemetry SDK would drop the whole list, formyl's link with it`
        );
    }
  };
  const execute = async (job, {
    run,
    scorers,
    signal,
    role
  }) => {
    const baseline = role === "baseline" && against !== void 0;
    const dir = await mkdtemp(join3(tmpdir(), "formyl-"));
    try {
      const metricsFile = join3(dir, "metrics.json");
      const scoresFile = join3(dir, "scores.json");
      const env = {
        ...deps.env,
        FORMYL_RUN: run.id,
        FORMYL_OUTPUT: job.outputId,
        FORMYL_CASE_KEY: job.caseKey,
        FORMYL_TRIAL: String(job.trial),
        FORMYL_METRICS_FILE: metricsFile,
        FORMYL_SCORES_FILE: scoresFile,
        OTEL_RESOURCE_ATTRIBUTES: resourceAttributes(deps.env.OTEL_RESOURCE_ATTRIBUTES, {
          run: run.id,
          output: job.outputId,
          caseKey: job.caseKey
        })
      };
      const r = await runCommand(baseline && against ? against.command : command, {
        input: job.input,
        env,
        cwd: baseline && against ? against.cwd ?? deps.cwd : deps.cwd,
        timeoutMs,
        signal
      });
      if (r.interrupted) return null;
      const m = await readMetrics(metricsFile);
      const s = await readScores(scoresFile, scorers);
      return {
        output: outputOf(job, r, m.metrics, timeoutMs),
        scores: s.scores,
        problems: [...m.problems, ...s.problems]
      };
    } finally {
      await rm3(dir, { recursive: true, force: true });
    }
  };
  const paired = {
    ...base,
    execute,
    commands: {
      baseline: `--against-cmd ${shellWord((against?.command ?? []).join(" "))}`,
      candidate: `the command after --: ${command.map(shellWord).join(" ")}`
    },
    ...deps.pairStopNote ? { pairStopNote: deps.pairStopNote } : {}
  };
  return {
    engineInput,
    against: against ? { ...against.name ? { name: against.name } : {}, ...against.git ? { git: against.git } : {} } : void 0,
    single: { ...base, execute },
    paired
  };
}

// src/action.ts
import { execFile as execFile3, spawn as spawn2 } from "node:child_process";
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdtemp as mkdtemp2, rm as rm4 } from "node:fs/promises";
import { tmpdir as tmpdir2 } from "node:os";
import { join as join4 } from "node:path";

// src/github.ts
import { readFile as readFile4 } from "node:fs/promises";
async function readEvent(env) {
  const name = env.GITHUB_EVENT_NAME ?? "";
  const repository = env.GITHUB_REPOSITORY ?? "";
  let payload = {};
  if (env.GITHUB_EVENT_PATH)
    try {
      payload = JSON.parse(await readFile4(env.GITHUB_EVENT_PATH, "utf8"));
    } catch (e) {
      throw new UsageError(`can't read the GitHub event (GITHUB_EVENT_PATH): ${e.message}`);
    }
  const pr = payload.pull_request;
  const defaultBranch2 = payload.repository?.default_branch;
  const text = (v) => typeof v === "string" ? v : "";
  const orNull = (v) => typeof v === "string" ? v : null;
  const base = {
    name,
    action: orNull(payload.action),
    label: orNull(payload.label?.name),
    sender: orNull(payload.sender?.login),
    repository,
    defaultBranch: orNull(defaultBranch2)
  };
  const groupSha = payload.merge_group?.head_sha;
  if (name === "merge_group" && typeof groupSha === "string") return { ...base, mergeGroup: { headSha: groupSha } };
  if (!pr || typeof pr.number !== "number") return base;
  const headRepo = pr.head?.repo?.full_name;
  const baseRepo = pr.base?.repo?.full_name;
  return {
    ...base,
    pr: {
      number: pr.number,
      baseSha: text(pr.base?.sha),
      baseRef: text(pr.base?.ref),
      headSha: text(pr.head?.sha),
      headRef: text(pr.head?.ref),
      headRepo: typeof headRepo === "string" ? headRepo : null,
      baseRepo: typeof baseRepo === "string" ? baseRepo : repository
    }
  };
}
var fromFork = (pr) => pr.headRepo === null || pr.headRepo !== pr.baseRepo;
var commentMarker = (project, dataset, check = "formyl") => `<!-- formyl-eval:${encodeURIComponent(project)}/${encodeURIComponent(dataset)}${check === "formyl" ? "" : `?check=${encodeURIComponent(check)}`} -->`;
var ACTIONS_BOT = "github-actions[bot]";
var ACTIONS_APP = "github-actions";
var CHECK_EXTERNAL_ID = "formyl-check";
var GithubError = class extends Error {
  name = "GithubError";
  status;
  constructor(message2, status) {
    super(message2);
    this.status = status;
  }
};
var EVENT_PAGES = 100;
var segments = (path) => path.split("/").map(encodeURIComponent).join("/");
function createGithub(options) {
  const base = options.apiUrl.replace(/\/+$/, "");
  const doFetch = options.fetch ?? ((input2, init) => globalThis.fetch(input2, init));
  async function call(method, url, body) {
    for (let attempt = 1; ; attempt++) {
      let res;
      try {
        res = await doFetch(url, {
          method,
          headers: {
            accept: "application/vnd.github+json",
            authorization: `Bearer ${options.token}`,
            "x-github-api-version": "2022-11-28",
            "user-agent": `formyl-eval-action/${options.version}`,
            ...body === void 0 ? {} : { "content-type": "application/json" }
          },
          ...body === void 0 ? {} : { body: JSON.stringify(body) }
        });
      } catch (e) {
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1e3 * attempt));
          continue;
        }
        throw new GithubError(`${method} ${new URL(url).pathname}: couldn't reach ${base} (${e.message})`, 0);
      }
      if (res.status >= 500 && attempt < 3) {
        await new Promise((r) => setTimeout(r, 1e3 * attempt));
        continue;
      }
      const text = await res.text();
      if (!res.ok) {
        const detail = text.length > 300 ? `${text.slice(0, 300)}\u2026` : text;
        throw new GithubError(`${method} ${new URL(url).pathname}: ${res.status} ${detail}`, res.status);
      }
      return { body: text ? JSON.parse(text) : null, link: res.headers.get("link") };
    }
  }
  const repo = `${base}/repos/${options.repository}`;
  const issue = (n) => `${repo}/issues/${n}`;
  async function* pages(first, most = 10) {
    let url = first;
    for (let n = 0; url && n < most; n++) {
      const page = await call("GET", url);
      yield page.body;
      const next = /<([^>]+)>;\s*rel="next"/.exec(page.link ?? "")?.[1] ?? null;
      url = next?.startsWith(`${base}/`) ? next : null;
    }
  }
  const missing = (e) => e instanceof GithubError && (e.status === 403 || e.status === 404);
  async function checkRunFor(sha, name) {
    const query = new URLSearchParams({ check_name: name, filter: "all", per_page: "100" });
    let found = null;
    for await (const body of pages(`${repo}/commits/${encodeURIComponent(sha)}/check-runs?${query}`)) {
      for (const r of body?.check_runs ?? [])
        if (r.name === name && r.app?.slug === ACTIONS_APP && r.external_id === CHECK_EXTERNAL_ID && (!found || r.id > found.id))
          found = r;
    }
    return found ? { id: found.id } : null;
  }
  async function author() {
    try {
      const me = (await call("GET", `${base}/user`)).body;
      if (typeof me.login === "string" && me.login) return me.login;
    } catch (e) {
      if (!/: (401|403) /.test(e.message)) throw e;
    }
    return ACTIONS_BOT;
  }
  async function commentBy(pr, marker, expected) {
    let url = `${issue(pr)}/comments?per_page=100`;
    let found;
    while (url && !found) {
      const page = await call("GET", url);
      found = page.body.find(
        (c) => c.user?.login === expected && typeof c.body === "string" && c.body.startsWith(`${marker}
`)
      );
      const next = /<([^>]+)>;\s*rel="next"/.exec(page.link ?? "")?.[1] ?? null;
      url = next?.startsWith(`${base}/`) ? next : null;
    }
    return found;
  }
  return {
    /**
     * The text of the pull request's comment by this token's author that starts with `marker` (the one upsertComment
     * writes), or null when there's none. Anyone with write access can edit it, so what it says is checked before use.
     */
    async findComment(pr, marker) {
      const found = await commentBy(pr, marker, await author());
      return typeof found?.body === "string" ? found.body : null;
    },
    /**
     * The pull request's comment by this token's author that starts with `marker`, made or edited to `body`. A comment
     * by anyone else is never taken, whatever it starts with: posting the marker can't hijack or hide the Action's.
     * `author` is who the comment ended up written by, `expected` whom the Action looked for (they differ for a GitHub
     * App's installation token, whose comments are its own bot's).
     */
    async upsertComment(pr, marker, body) {
      const expected = await author();
      const found = await commentBy(pr, marker, expected);
      if (found) {
        const answer2 = await call("PATCH", `${base}/repos/${options.repository}/issues/comments/${found.id}`, { body });
        const c2 = answer2.body;
        return { action: "updated", url: c2.html_url ?? "", author: c2.user?.login ?? expected, expected };
      }
      const answer = await call("POST", `${issue(pr)}/comments`, { body });
      const c = answer.body;
      return { action: "created", url: c.html_url ?? "", author: c.user?.login ?? expected, expected };
    },
    checkRunFor,
    /** The names of the pull request's labels, now (every page). Needs `pull-requests: read`. */
    async listLabels(pr) {
      const names = [];
      for await (const body of pages(`${issue(pr)}/labels?per_page=100`))
        for (const l of Array.isArray(body) ? body : [])
          if (typeof l?.name === "string") names.push(l.name);
      return names;
    },
    /**
     * Who added the label `name` to the pull request: the actor of the last `labeled` event for it with no later
     * `unlabeled`, from the issue's events (every page, oldest first), or null when the events don't say (GitHub's
     * events can lag its labels). `complete` is false when there were more pages than it reads (EVENT_PAGES): the
     * login is then null, not a stale answer. Needs `pull-requests: read`, which `pull-requests: write` includes.
     */
    async labeledBy(pr, name) {
      let by = null;
      let url = `${issue(pr)}/events?per_page=100`;
      for (let n = 0; url; n++) {
        if (n === EVENT_PAGES) return { login: null, complete: false };
        const page = await call("GET", url);
        for (const e of Array.isArray(page.body) ? page.body : []) {
          if (e?.label?.name !== name) continue;
          if (e.event === "labeled") by = typeof e.actor?.login === "string" ? e.actor.login : null;
          else if (e.event === "unlabeled") by = null;
        }
        const next = /<([^>]+)>;\s*rel="next"/.exec(page.link ?? "")?.[1] ?? null;
        url = next?.startsWith(`${base}/`) ? next : null;
      }
      return { login: by, complete: true };
    },
    /**
     * The repository's label `name`, made with `color` and `description` when it doesn't exist; GitHub's 422 (it
     * exists already) is fine. A 403 (the token may not make labels) is fine too when the label exists. Throws the
     * GithubError of any other answer.
     */
    async ensureLabel(name, color, description) {
      try {
        await call("POST", `${repo}/labels`, { name, color, description });
        return "created";
      } catch (e) {
        if (e instanceof GithubError && e.status === 422) return "exists";
        if (!(e instanceof GithubError && e.status === 403)) throw e;
        try {
          await call("GET", `${repo}/labels/${encodeURIComponent(name)}`);
          return "exists";
        } catch {
          throw e;
        }
      }
    },
    /**
     * The check `name` on commit `sha`, completed with `check`: the run checkRunFor finds, updated in place, or a new
     * one. Answers its page (`html_url`), null when GitHub doesn't say. Needs `checks: write`; throws the GithubError
     * GitHub answered.
     */
    async postCheck(sha, name, check) {
      const result = {
        status: "completed",
        conclusion: check.conclusion,
        completed_at: (/* @__PURE__ */ new Date()).toISOString(),
        output: { title: check.title, summary: check.summary }
      };
      const urlOf = (body) => {
        const url = body?.html_url;
        return typeof url === "string" && url ? url : null;
      };
      const existing = await checkRunFor(sha, name);
      if (existing) {
        const updated = await call("PATCH", `${repo}/check-runs/${existing.id}`, result);
        return { action: "updated", id: existing.id, url: urlOf(updated.body) };
      }
      const made = await call("POST", `${repo}/check-runs`, {
        name,
        head_sha: sha,
        external_id: CHECK_EXTERNAL_ID,
        ...result
      });
      return { action: "created", id: made.body.id, url: urlOf(made.body) };
    },
    /**
     * The commit status `context` on commit `sha` (POST …/statuses/{sha}), which replaces the last one of that context.
     * A status belongs to no check suite, so a workflow run again on the commit never drops it. Needs
     * `statuses: write`; throws the GithubError GitHub answered.
     */
    async postStatus(sha, context, status) {
      await call("POST", `${repo}/statuses/${encodeURIComponent(sha)}`, {
        context,
        state: status.state,
        description: status.description,
        ...status.targetUrl === null ? {} : { target_url: status.targetUrl }
      });
    },
    /**
     * The file at `path` in commit `ref`, through the contents API: its bytes, and its size as GitHub reports it
     * (`bytes` is null when GitHub doesn't serve the content, over 1 MB). Null when there's no such file (404). Throws
     * an Error for a path that isn't a file (a directory, a submodule), and the GithubError of any other answer.
     */
    async fileAt(ref, path) {
      let body;
      try {
        body = (await call("GET", `${repo}/contents/${segments(path)}?ref=${encodeURIComponent(ref)}`)).body;
      } catch (e) {
        if (e instanceof GithubError && e.status === 404) return null;
        throw e;
      }
      const file = body;
      if (Array.isArray(body) || file?.type !== "file") throw new Error("isn't a regular file");
      const size = typeof file.size === "number" ? file.size : 0;
      if (file.encoding !== "base64" || typeof file.content !== "string") return { size, bytes: null };
      return { size, bytes: Buffer.from(file.content, "base64") };
    },
    /**
     * The status checks branch `branch` requires, by context: classic branch protection's
     * (`protection.required_status_checks`, its `contexts` and `checks`, from GET …/branches/{branch}) and every
     * ruleset's `required_status_checks` rule that applies to it (GET …/rules/branches/{branch}). Both need only read
     * access. A source GitHub refuses (403, 404) adds nothing; null when neither could be read. Other failures throw.
     */
    async requiredChecks(branch) {
      const contexts = /* @__PURE__ */ new Set();
      let read = false;
      try {
        const b = (await call("GET", `${repo}/branches/${segments(branch)}`)).body;
        read = true;
        const required2 = b?.protection?.required_status_checks;
        for (const c of Array.isArray(required2?.contexts) ? required2.contexts : [])
          if (typeof c === "string") contexts.add(c);
        for (const c of Array.isArray(required2?.checks) ? required2.checks : [])
          if (typeof c?.context === "string") contexts.add(c.context);
      } catch (e) {
        if (!missing(e)) throw e;
      }
      try {
        for await (const body of pages(`${repo}/rules/branches/${segments(branch)}?per_page=100`)) {
          read = true;
          for (const rule of Array.isArray(body) ? body : []) {
            const checks = rule?.parameters?.required_status_checks;
            if (rule?.type === "required_status_checks" && Array.isArray(checks)) {
              for (const c of checks)
                if (typeof c?.context === "string") contexts.add(c.context);
            }
          }
        }
      } catch (e) {
        if (!missing(e)) throw e;
      }
      return read ? [...contexts] : null;
    }
  };
}

// ../cli/src/commands/eval.ts
function parseDataset(value) {
  const at2 = value.lastIndexOf("@");
  if (at2 <= 0) return { name: value };
  const version = value.slice(at2 + 1);
  if (!/^[1-9]\d*$/.test(version))
    throw new UsageError(`--dataset takes <name>[@<version>], the version a number: not ${JSON.stringify(value)}`);
  return { name: value.slice(0, at2), version: Number(version) };
}

// src/inputs.ts
var input = (env, name) => (env[`INPUT_${name.replace(/ /g, "_").toUpperCase()}`] ?? "").trim();
var DEFAULT_CHECK_NAME = "formyl";
var CHECK_NAME_MAX = 91;
function bool(env, name) {
  const value = input(env, name);
  if (["true", "True", "TRUE"].includes(value)) return true;
  if (["false", "False", "FALSE", ""].includes(value)) return false;
  throw new UsageError(`${name} takes true or false, not ${JSON.stringify(value)}`);
}
function whole(env, name, fallback) {
  const value = input(env, name);
  if (value === "") return fallback;
  if (!/^[1-9]\d*$/.test(value))
    throw new UsageError(`${name} takes a whole number of at least 1, not ${JSON.stringify(value)}`);
  return Number(value);
}
var BUDGET_MAX = 1e6;
function budgetOf(env) {
  const value = input(env, "budget");
  if (!/^[1-9]\d*$/.test(value) || Number(value) < 40 || Number(value) > BUDGET_MAX)
    throw new UsageError(`budget takes a whole number from 40 to ${BUDGET_MAX}, not ${JSON.stringify(value)}`);
  return Number(value);
}
function required(env, name) {
  const value = input(env, name);
  if (!value) throw new UsageError(`${name} is required`);
  return value;
}
function readInputs(env) {
  const project = required(env, "project");
  const datasetText = required(env, "dataset");
  let dataset;
  try {
    dataset = parseDataset(datasetText);
  } catch {
    throw new UsageError(`dataset takes <name>[@<version>], the version a number: not ${JSON.stringify(datasetText)}`);
  }
  const command = env.INPUT_COMMAND ?? "";
  if (command.trim() === "") throw new UsageError("command is required: the command that runs your agent on one case");
  const baseline = input(env, "baseline") || "main";
  if (baseline !== "main" && baseline !== "rerun")
    throw new UsageError(`baseline takes main or rerun, not ${JSON.stringify(baseline)}`);
  const scorers = input(env, "scorers").split(/[\n,]/).map((s) => s.trim()).filter((s) => s !== "");
  const duration = (name, fallback) => {
    try {
      return parseDuration(input(env, name) || fallback);
    } catch (e) {
      throw new UsageError(`${name}: ${e.message}`);
    }
  };
  const inputs = {
    project,
    dataset,
    datasetText,
    command,
    // A key on the step's environment works too; the input wins.
    apiKey: input(env, "api-key") || (env.FORMYL_API_KEY ?? "").trim(),
    scorers,
    trials: whole(env, "trials", 1),
    ...input(env, "budget") !== "" ? { budget: budgetOf(env) } : {},
    baseline,
    requireBaseline: bool(env, "require-baseline"),
    allowUncompared: bool(env, "allow-uncompared"),
    baseSetup: env["INPUT_BASE-SETUP"] ?? "",
    concurrency: whole(env, "concurrency", 4),
    timeoutMs: duration("timeout", "300s"),
    scoresTimeoutMs: duration("scores-timeout", "10m"),
    githubToken: input(env, "github-token"),
    githubApiUrl: input(env, "github-api-url") || env.GITHUB_API_URL || "https://api.github.com",
    checkName: input(env, "check-name") || DEFAULT_CHECK_NAME
  };
  if ([...inputs.checkName].length > CHECK_NAME_MAX || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u.test(inputs.checkName))
    throw new UsageError(
      `check-name takes a name of at most ${CHECK_NAME_MAX} characters on one line, with no control or invisible characters: not ${JSON.stringify(inputs.checkName)}`
    );
  try {
    new URL(inputs.githubApiUrl);
  } catch {
    throw new UsageError(`github-api-url is not a URL: ${JSON.stringify(inputs.githubApiUrl)}`);
  }
  return inputs;
}
var runName = (pr) => pr === void 0 ? void 0 : `pr-${pr}`;

// src/markdown.ts
var COMMENT_LIMIT = 65536;
var CHECK_SUMMARY_LIMIT = 65535;
var ACTION_NAMES = {
  named: "named in scorers",
  allowUncompared: "allow-uncompared",
  requireBaseline: "require-baseline"
};
var DAY_MS2 = 864e5;
var STALE_DAYS = 7;
var CELL_CHARS = 100;
var ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "@": "@&#8203;",
  "#": "#&#8203;"
};
var INVISIBLE_CLASS = String.raw`\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}`;
var INVISIBLE = new RegExp(`[${INVISIBLE_CLASS}]`, "u");
var INVISIBLE_ALL = new RegExp(`[${INVISIBLE_CLASS}]`, "gu");
var shown = (c) => {
  const cp = c.codePointAt(0) ?? 0;
  return cp > 65535 ? `\\u{${cp.toString(16)}}` : `\\u${cp.toString(16).padStart(4, "0")}`;
};
var span = (c) => `<span>${c}</span>`;
var MD_SPECIAL = new RegExp(
  // \x60 is the backtick.
  String.raw`\r\n|[\r\n\t]|[&<>@#$]|[\\\x60*_[\]()+\-.!|~:=]|[${INVISIBLE_CLASS}]`,
  "gu"
);
var HTML_SPECIAL = new RegExp(String.raw`\r\n|[\r\n\t]|[&<>"@#$:\-]|[${INVISIBLE_CLASS}]`, "gu");
function postFiltered(c, at2, text) {
  if (c === "$") return true;
  if (c === ":") return /[A-Za-z0-9_+-]/.test(text[at2 + 1] ?? "");
  if (c === "-") return /gh$/i.test(text.slice(Math.max(0, at2 - 2), at2)) && /\d/.test(text[at2 + 1] ?? "");
  return false;
}
function md(text) {
  return text.replace(MD_SPECIAL, (c, at2) => {
    if (c === "\r\n" || c === "\r" || c === "\n" || c === "	") return " ";
    if (INVISIBLE.test(c)) return shown(c);
    if (postFiltered(c, at2, text)) return span(c);
    return ENTITIES[c] ?? `\\${c}`;
  });
}
function html(text) {
  return text.replace(HTML_SPECIAL, (c, at2) => {
    if (c === "\r\n" || c === "\r" || c === "\n" || c === "	") return " ";
    if (INVISIBLE.test(c)) return shown(c);
    if (postFiltered(c, at2, text)) return span(c);
    return ENTITIES[c] ?? c;
  });
}
var visible = (text) => text.replace(INVISIBLE_ALL, shown);
function code(text) {
  const safe = visible(text);
  const longest = Math.max(0, ...(safe.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const pad = safe.startsWith("`") || safe.endsWith("`") || safe === "" ? " " : "";
  return `${fence}${pad}${safe}${pad}${fence}`;
}
function cut2(text, max) {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  return `${/[\uD800-\uDBFF]$/.test(head) ? head.slice(0, -1) : head}\u2026`;
}
function ago(ms) {
  const minutes = Math.max(0, Math.floor(ms / 6e4));
  if (minutes < 60) return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  return `${Math.floor(hours / 24)} days ago`;
}
function staleWarning(finishedAt, now) {
  if (!finishedAt) return null;
  const ms = now.getTime() - new Date(finishedAt).getTime();
  if (ms <= STALE_DAYS * DAY_MS2) return null;
  return `the baseline is ${Math.floor(ms / DAY_MS2)} days old, over ${STALE_DAYS}: the default branch may have changed a lot since. Run the eval on pushes to it (or on a schedule) to keep a fresh baseline, or use baseline: rerun.`;
}
var ACCEPT_LABEL = "formyl: accept";
var PAIR_START = "<!-- formyl-pair:";
var PAIR_END = " -->";
var pairMarker = (p) => `${PAIR_START}${encodeURIComponent(
  JSON.stringify({
    head: p.head,
    baseline: p.baseline,
    candidate: p.candidate,
    unsent: p.unsent,
    baselineLabel: p.baselineLabel,
    mac: p.mac
  })
)}${PAIR_END}`;
var UUID3 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function readPair(body) {
  const line = body.split("\n")[1] ?? "";
  if (!line.startsWith(PAIR_START) || !line.endsWith(PAIR_END)) return null;
  let p;
  try {
    const value = JSON.parse(decodeURIComponent(line.slice(PAIR_START.length, -PAIR_END.length)));
    if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
    p = value;
  } catch {
    return null;
  }
  const { head, baseline, candidate, unsent, baselineLabel, mac } = p;
  if (typeof head !== "string" || !/^[0-9a-f]{40}$/.test(head)) return null;
  if (baseline !== null && (typeof baseline !== "string" || !UUID3.test(baseline))) return null;
  if (typeof candidate !== "string" || !UUID3.test(candidate)) return null;
  if (typeof unsent !== "number" || !Number.isSafeInteger(unsent) || unsent < 0) return null;
  if (baselineLabel !== null && typeof baselineLabel !== "string") return null;
  if (typeof mac !== "string" || !/^[0-9a-f]{64}$/.test(mac)) return null;
  return { head, baseline, candidate, unsent, baselineLabel, mac };
}
var ACCEPT_LINE = `To accept this anyway, add the label ${ACCEPT_LABEL}.`;
var CREATE_LABEL_LINE = `To accept this anyway, create the label ${ACCEPT_LABEL} in this repository (formyl's token can't), then add it.`;
function recordLine(r) {
  if ("notRecorded" in r) return `Not recorded: ${md(r.notRecorded)}.`;
  return `Decision recorded: [${md(r.id)}](${r.url}) \xB7 comparison sha256 ${md(r.comparisonSha256 ?? "none")} \xB7 policy sha256 ${md(r.policySha256 ?? "none")}`;
}
var ALL = { cases: Number.POSITIVE_INFINITY, rows: Number.POSITIVE_INFINITY, notes: Number.POSITIVE_INFINITY };
var TRIES2 = [
  ALL,
  { ...ALL, cases: 5 },
  { ...ALL, cases: 2 },
  { ...ALL, cases: 0 },
  ...[200, 50, 10, 0].map((rows) => ({ ...ALL, cases: 0, rows })),
  ...[20, 5, 0].map((notes) => ({ cases: 0, rows: 0, notes }))
];
var COMMENT_FIT = { what: "a comment", limit: COMMENT_LIMIT };
var SUMMARY_FIT = { what: "a check's summary", limit: CHECK_SUMMARY_LIMIT };
function renderComment(r, limit = COMMENT_LIMIT) {
  return fitted(r, limit === COMMENT_LIMIT ? COMMENT_FIT : { ...COMMENT_FIT, limit });
}
function renderSummary(r) {
  return fitted(r, SUMMARY_FIT);
}
function fitted(r, fit) {
  let text = "";
  for (const limits of TRIES2) {
    text = render(r, limits, fit);
    if (text.length <= fit.limit) return text;
  }
  const tail = `

\u2026cut here to fit GitHub's limit for ${fit.what}: the run's page has all of it.
`;
  const last = r.record ? `
${recordLine(r.record)}
` : "";
  return cut2(text, fit.limit - tail.length - last.length - 1) + tail + last;
}
var STATUS = {
  passed: "PASSED",
  gray: "PASSED, NOT PROVEN",
  failed: "FAILED",
  error: "ERROR: the eval did not finish",
  skipped: "SKIPPED"
};
var requiredNote = (check, base) => `${code(check)} isn't a required check on ${code(base)}: require it in branch protection.`;
function render(r, limits, fit) {
  const out = [r.marker, ...r.pair ? [pairMarker(r.pair)] : []];
  const cutShort = limits !== ALL;
  const e = r.status === "error" ? void 0 : r.explanation;
  const outcome2 = e && r.status !== "skipped" ? titleOutcome(e, r) : "";
  out.push(`### formyl eval of ${md(r.dataset)}: ${STATUS[r.status]}${outcome2}`, "");
  if (e) out.push(`**${e.label}:** ${md(e.headline)} ${md(e.why)}`, "");
  if (e && e.limits.length > 0)
    out.push(`**Quality limits** (${md(POLICY_FILE)}):`, ...e.limits.map((l) => `- ${md(l)}`), "");
  for (const line of r.decision?.notes ?? []) out.push(md(line), "");
  if (r.required) out.push(`> **Note:** ${requiredNote(r.required.check, r.required.base)}`, "");
  if (r.reasons.length > 0) {
    out.push(
      r.status === "error" ? "**What stopped it:**" : r.status === "gray" ? "**What failed, and was let pass (not proven):**" : "**The check fails:**"
    );
    for (const reason of r.reasons) out.push(`- ${md(reason)}`);
    out.push("");
  }
  const runLink = r.run ? `[${md(r.run.name)}](${r.run.url})` : null;
  const head = r.head ? ` at ${md(r.head.slice(0, 7))}` : "";
  const c = r.compared?.comparison.candidates[0];
  if (r.compared && c) {
    const b = r.compared.comparison.baseline;
    const git3 = b.git.branch || b.git.commit ? `, ${b.git.branch ? `${md(b.git.branch)} ` : ""}${md((b.git.commit ?? "?").slice(0, 7))}` : "";
    const finished = b.finishedAt ? `, finished ${b.finishedAt.slice(0, 16).replace("T", " ")} UTC, ${ago(r.now.getTime() - new Date(b.finishedAt).getTime())}` : ", not finished";
    out.push(
      `This run: ${runLink ?? md(c.run.name)}${head} \xB7 Baseline: [${r.compared.baselineLabel ?? md(b.name)}](${r.compared.baselineUrl})${git3}${finished} \xB7 [The comparison](${r.compared.comparisonUrl})`,
      ""
    );
  } else if (runLink) out.push(`This run: ${runLink}${head}`, "");
  for (const w of r.warnings) out.push(`> **Warning:** ${md(w)}`, "");
  if (e && e.evidence.length + e.gaps.length > 0)
    out.push(`**Evidence** (${md(USABLE_PAIRS)}):`, ...[...e.evidence, ...e.gaps].map((l) => `- ${md(l)}`), "");
  if (cutShort)
    out.push(
      `_Some of the comparison is left out to fit GitHub's limit for ${fit.what} (${fit.limit.toLocaleString("en-US")} characters): the run's page has all of it._`,
      ""
    );
  if (r.compared && c) {
    out.push(
      `${c.cases.matched} cases matched, ${c.cases.onlyBaseline} only in the baseline, ${c.cases.onlyCandidate} only in this run; ${trialsText(trialsOf(r.compared.comparison, c))}. Agent errors: ${c.agentErrors.baseline} in the baseline, ${c.agentErrors.candidate} in this run.`
    );
    if (c.orderControlled === false) out.push(UNPAIRED_NOTE);
    if (c.unfinished) out.push("Unfinished: a run lacks some outputs, so this compares only the cases both have.");
    for (const f of r.compared.comparison.baseline.flags ?? []) out.push(`Baseline: ${md(f.message)}`);
    for (const f of c.run.flags ?? []) out.push(`Candidate: ${md(f.message)}`);
    const settings = comparisonSettingsLine(r.compared.comparison, c, md);
    if (settings !== null) out.push(settings);
    if (r.compared.narrowed.length > 0)
      out.push(`Narrowed to fit formyl's limits: ${md(r.compared.narrowed.join("; "))}.`);
    out.push("", ...table(c, r.compared.named, r.compared.limited, limits.rows, r.compared.level ?? 0.95), "");
    for (const s of c.scorers.filter((x) => x.labels))
      out.push(
        `${md(s.scorer.name)} (labels, baseline \u2192 this run): ${Object.entries(s.labels ?? {}).map(([label, [inBase, inThis]]) => `${md(label)} ${inBase} \u2192 ${inThis}`).join(", ")}`,
        ""
      );
    for (const s of (c.shares ?? []).filter((x) => x.baseline !== null || x.candidate !== null))
      out.push(
        `${shareName(s)} (baseline \u2192 this run): ${shareText(s.baseline)} \u2192 ${shareText(s.candidate)} of cases`,
        ""
      );
    out.push(...totals(c.metrics));
  }
  const notes = r.notes.slice(0, limits.notes);
  if (notes.length > 0) {
    out.push("**Notes:**");
    for (const n of notes) out.push(`- ${md(n)}`);
    if (r.notes.length > notes.length) out.push(`- \u2026and ${r.notes.length - notes.length} more (left out to fit)`);
    out.push("");
  }
  if (r.compared && c) {
    for (const t of r.compared.cases) {
      if (limits.cases <= 0) break;
      out.push(...caseTable(t, limits.cases), "");
    }
    const traced = traces(c);
    if (traced !== null) out.push(traced, "");
    const limited = (r.compared.limited?.scorers.length ?? 0) + (r.compared.limited?.metrics.length ?? 0) + (r.compared.limited?.shares?.length ?? 0) > 0;
    const level = r.compared.level ?? 0.95;
    const at95 = level !== 0.95 && c.metrics.some((m) => metricKind(m) !== "judged" && !m.verdict && m.difference) ? " The intervals of metrics without a verdict (informational, or direction not set) are at 95%." : "";
    out.push(
      `<sub>Bold rows can fail the check: the scorers named in \`scorers\`${limited ? `, what ${POLICY_FILE} limits` : ""}, and agent_error_rate. A verdict is better or worse when the ${intervalLevelText(level)} interval excludes zero and the sign test agrees at ${significanceText(level)}; too few below ${MIN_CASES} cases. Change is this run minus the baseline.${at95} ${NOISE_FOOTNOTE}</sub>`
    );
    if (c.metrics.some((m) => m.directionSource === "name" || metricKind(m) === "unset"))
      out.push(setDirectionLine2(r.compared.project));
  }
  if (acceptable(r)) out.push("", r.labelMissing ? CREATE_LABEL_LINE : ACCEPT_LINE);
  if (r.record) out.push("", recordLine(r.record));
  return `${out.join("\n").trimEnd()}
`;
}
function totals(metrics) {
  const lines = metrics.flatMap((m) => {
    const line = totalLine(m);
    if (line === null) return [];
    const note = m.pooled ? fewCasesNote(m.pooled) : null;
    return [`- ${md(line.trimStart())}`, ...note === null ? [] : [`  - ${md(note)}`]];
  });
  return lines.length === 0 ? [] : [TOTALS_HEADING, ...lines, ""];
}
var acceptable = (r) => r.status === "failed" && !!r.decision && r.decision.why !== "policy_error";
function titleOutcome(e, r) {
  const label = e.label.toLowerCase();
  const d = r.decision;
  if (d?.why === "policy_error")
    return r.unread ? ` (${label}; ${md(POLICY_FILE)} not read)` : ` (${label}; an error in ${md(POLICY_FILE)})`;
  const outside = d?.failures.filter((f) => f.kind === "unsent" || f.kind === "expired") ?? [];
  if (d?.colour === "red" && outside.length > 0 && outside.length === d.failures.length) {
    const what = [
      ...outside.some((f) => f.kind === "unsent") ? ["values not sent"] : [],
      ...outside.some((f) => f.kind === "expired") ? ["an exception expired"] : []
    ];
    return ` (${label}; ${what.join("; ")})`;
  }
  if (e.failed === (r.status === "failed")) return ` (${label})`;
  if (r.status === "failed" && (r.unsent ?? 0) > 0) return ` (${label}; values not sent)`;
  return "";
}
var setDirectionLine2 = (project) => `<sub>Set a metric\u2019s direction in the console (Project settings \u2192 Metrics) or with ${code(setMetricCommand(project))}.</sub>`;
var named = (s, names) => isNamed2({ ...s.scorer, valueType: s.valueType }, names);
var cells = (v) => v ? [
  signed(v.mean),
  interval(v),
  String(v.n),
  `${v.signTest.positive}/${v.signTest.negative}/${v.signTest.zero}`,
  fmt(v.signTest.p)
] : ["", "", "", "", ""];
var where = (p) => `only in ${p === "baseline" ? "the baseline" : "this run"}`;
var shareName = (s) => `${md(s.metric)} ${s.side} ${String(s.threshold)}`;
function table(c, names, limited, others, level) {
  const rows = [];
  const onlyLimited = (s) => isNamed2({ ...s.scorer, valueType: s.valueType }, limited?.scorers ?? []);
  const metricRow = (m) => {
    const gating = m.builtIn && m.metric === "agent_error_rate" || (limited?.metrics.includes(m.metric) ?? false);
    const v = m.verdict;
    const kind2 = metricKind(m);
    const word = m.presentIn !== "both" ? where(m.presentIn) : kind2 === "unset" ? "direction not set" : kind2 === "informational" ? "" : verdictCell(v);
    const worse = v?.kind === "worse";
    const d = v ?? (kind2 === "judged" ? null : m.difference ?? null);
    const unit = (text) => m.unit && text !== "" && text !== "\u2013" ? `${text} ${md(m.unit)}` : text;
    const [change = "", span2 = "", n = "", ...rest] = v ? cells(v) : d ? [signed(d.mean), interval(d), String(d.n)] : [];
    return {
      keep: gating,
      worse,
      cells: [
        `${gating ? `**${md(m.metric)}**` : md(m.metric)}${kind2 === "judged" ? directionWords(m) : ""}`,
        gating && worse ? `**${word}**` : word,
        unit(change),
        unit(span2),
        n,
        rest[0] ?? "",
        rest[1] ?? "",
        m.missing ? `${m.missing} missing` : ""
      ]
    };
  };
  for (const m of c.metrics) if (metricKind(m) !== "informational") rows.push(metricRow(m));
  for (const s of c.shares ?? []) {
    const gating = (limited?.shares ?? []).some(
      (x) => x.metric === s.metric && x.side === s.side && x.threshold === s.threshold
    );
    const v = s.presentIn === "both" ? s.verdict : null;
    const word = s.presentIn === "both" ? verdictCell(v) : s.presentIn === "neither" ? "in neither run" : where(s.presentIn);
    const worse = v?.kind === "worse";
    rows.push({
      keep: gating,
      worse,
      cells: [
        gating ? `**${shareName(s)}**` : shareName(s),
        gating && worse ? `**${word}**` : word,
        ...cells(v),
        s.missing ? `${s.missing} missing` : ""
      ]
    });
  }
  for (const s of c.scorers) {
    const gating = named(s, names);
    const v = s.verdict;
    const word = s.presentIn !== "both" ? where(s.presentIn) : s.labels ? "counts below" : verdictCell(v);
    const worse = v?.kind === "worse";
    const left = [s.missing ? `${s.missing} missing` : "", s.errored ? `${s.errored} errored` : ""].filter(Boolean).join(", ");
    rows.push({
      keep: gating,
      worse,
      cells: [
        `${gating ? `**${md(s.scorer.name)}** (${onlyLimited(s) ? "limited" : "named"})` : md(s.scorer.name)}${s.valueType === "label" ? " (labels)" : ""}`,
        gating && worse ? `**${word}**` : word,
        ...cells(v),
        left
      ]
    });
  }
  const informational2 = c.metrics.filter((m) => metricKind(m) === "informational").map(metricRow);
  rows.push(...informational2);
  const optional = rows.filter((x) => !x.keep);
  const kept = new Set([...optional.filter((x) => x.worse), ...optional.filter((x) => !x.worse)].slice(0, others));
  const shown2 = rows.filter((x) => x.keep || kept.has(x));
  const heading = shown2.findIndex((x) => informational2.includes(x));
  const line = (x) => `| ${x.cells.join(" | ")} |`;
  const lines = [
    `| | verdict | change | ${intervalLevelText(level)} interval | cases | up/down/same | p | left out |`,
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...heading === -1 ? shown2.map(line) : [
      ...shown2.slice(0, heading).map(line),
      "| **Informational** | | | | | | | |",
      ...shown2.slice(heading).map(line)
    ]
  ];
  if (shown2.length < rows.length)
    lines.push(`| \u2026${rows.length - shown2.length} more rows that can't fail the check, left out to fit | | | | | | | |`);
  return lines;
}
var score = (side) => side === null ? "not run" : side.score === null ? "\u2013" : fmt(side.score);
function outcome(side) {
  const trial = side?.trials[0];
  if (!trial) return "";
  const text = trial.status === "error" ? `error: ${trial.error ?? ""}` : JSON.stringify(trial.outcome ?? null) ?? "null";
  return md(cut2(text, CELL_CHARS));
}
function caseTable(t, max) {
  const lines = [`<details><summary>${html(t.scorer)}: the cases that changed most</summary>`, ""];
  if (t.problem) lines.push(md(t.problem));
  else {
    const shown2 = t.cases.slice(0, max);
    lines.push(
      "| case | baseline | this run | change | this run's outcome (first trial) |",
      "| --- | --- | --- | --- | --- |",
      ...shown2.map(
        (x) => `| ${md(cut2(x.caseKey, CELL_CHARS))} | ${score(x.baseline)} | ${score(x.candidate)} | ${signed(x.change)} | ${outcome(x.candidate)} |`
      )
    );
    if (t.cases.length > shown2.length) lines.push("", `\u2026${t.cases.length - shown2.length} more left out to fit.`);
  }
  lines.push("", "</details>");
  return lines;
}
function traces(c) {
  if (c.breakdown === void 0 && c.breakdownReason === null) return null;
  if (c.breakdown) {
    const bd = c.breakdown;
    const word = (v) => noiseCheck(v) === null ? ` (${verdictWord(v)})` : `, ${verdictCell(v)}`;
    const row = (label, m, unit) => `${label} ${m.baseline === null ? "\u2013" : unit(m.baseline)} \u2192 ${m.candidate === null ? "\u2013" : unit(m.candidate)}${word(m.verdict)}`;
    return `Traces (${bd.cases} cases traced in both runs): ${row("cost per case", bd.costPerCase, (n) => `$${fmt(n / 1e6)}`)}; ${row("time per case", bd.durationPerCase, (n) => `${fmt(n / 1e6)} s`)}.`;
  }
  if (!c.breakdownReason || c.breakdownReason === "no_traces")
    return "Traces: pending. Outputs are linked to their traces when the run finishes, and again 5 minutes and an hour later.";
  return `Traces: not compared (${c.breakdownReason}).`;
}
var CONCLUSION = {
  passed: "success",
  gray: "neutral",
  failed: "failure"
};
var login = (name) => name && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\[bot\])?$/.test(name) ? name : md(name ?? "");
function checkTitle(r) {
  const e = r.explanation;
  const d = r.decision;
  if (r.status === "error" || !e) return "Failed: the eval did not finish";
  if (r.status === "skipped") return "Skipped: nothing compared";
  const label = e.label.toLowerCase();
  if (!d) return r.status === "failed" ? `Failed: ${label}` : `Passed: ${label}`;
  if (d.why === "policy_error" && r.unread)
    return `Failed: can't read ${POLICY_FILE} at the base commit${r.unread.hint ? " (github-token needs contents: read)" : ""}`;
  if (d.why === "policy_error")
    return `Failed: an error in ${POLICY_FILE}${d.error?.line == null ? "" : ` line ${d.error.line}`}`;
  if (d.why === "accepted") return `Accepted by @${login(d.acceptedBy)}, not proven`;
  if (d.why === "exception") return "Passed by an exception, not proven";
  if (d.why === "warn_mode") return `Warn mode: ${label}, let pass`;
  if (d.why === "no_baseline")
    return d.notes.includes(LIMITS_NOT_TESTED) ? "Limits not tested: no baseline" : "No baseline: nothing compared, not proven";
  if (r.status === "failed") {
    if (e.failed && d.failures.some((f) => f.kind !== "unsent" && f.kind !== "expired")) return `Failed: ${label}`;
    if (d.failures.some((f) => f.kind === "expired")) return "Failed: an exception expired";
    return "Failed: values not sent";
  }
  return `Passed: ${label}`;
}
function checkOf(r) {
  const conclusion = r.status === "error" ? "failure" : CONCLUSION[r.status === "skipped" ? "gray" : r.status];
  return { conclusion, title: checkTitle(r), summary: renderSummary(r) };
}
var STATUS_DESCRIPTION_MAX = 140;
function statusFor(check, targetUrl, error) {
  const title = check.conclusion === "neutral" ? `Gray: ${check.title}` : check.title;
  const pieces = Array.from(title, (c) => INVISIBLE.test(c) ? shown(c) : c);
  let description = pieces.join("");
  if (description.length > STATUS_DESCRIPTION_MAX) {
    description = "";
    for (const piece of pieces) {
      if (description.length + piece.length > STATUS_DESCRIPTION_MAX - 1) break;
      description += piece;
    }
    description += "\u2026";
  }
  const state = error ? "error" : check.conclusion === "failure" ? "failure" : "success";
  return { state, description, targetUrl };
}

// src/version.ts
var VERSION2 = "0.8.0";

// src/workflow.ts
import { randomUUID as randomUUID3 } from "node:crypto";
import { appendFileSync } from "node:fs";
var escapeData = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
function createWorkflow(env, write) {
  const command = (kind2, message2) => write(`::${kind2}::${escapeData(terminalLines(message2))}
`);
  return {
    /** A progress line (or several), each led by `formyl: `. */
    log: (text) => {
      for (const line of text.split(/\r\n|\r|\n/)) write(`formyl: ${line}
`);
    },
    /** Hides a secret's value in the job's log from here on (`::add-mask::`). */
    mask: (value) => write(`::add-mask::${escapeData(value)}
`),
    notice: (message2) => command("notice", message2),
    warning: (message2) => command("warning", message2),
    /** An error annotation; the step fails by the Action's exit code. */
    error: (message2) => command("error", message2),
    /**
     * An output, as a `name<<delimiter` block (the delimiter random, so no value can end it early). Outside a runner
     * (no GITHUB_OUTPUT) there is nowhere to put it.
     */
    output: (name, value) => {
      if (!env.GITHUB_OUTPUT) return;
      const delimiter2 = `ghadelimiter_${randomUUID3()}`;
      appendFileSync(env.GITHUB_OUTPUT, `${name}<<${delimiter2}
${value}
${delimiter2}
`);
    },
    /** Markdown appended to the job's summary. */
    summary: (markdown) => {
      if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${markdown}
`);
    }
  };
}

// src/action.ts
var DEFAULT_API_URL = "https://api.formyl.ai";
var DEFAULT_CONSOLE_URL = "https://console.formyl.ai";
var FORK_NOTICE = "no FORMYL api key: pull requests from forks can't read secrets; the eval did not run";
var FORK_CHECK_NOTICE = "a pull request from a fork gets no formyl check: GitHub gives its workflow a read-only token, which can't post one";
var CHECKS_WRITE = "formyl can't post its check: give the workflow checks: write";
var STATUSES_WRITE = "formyl can't post its status: the token needs statuses: write (the job's permissions)";
var reportCheckName = (checkName) => `${checkName} / report`;
var NO_EVALUATION = "no evaluation of this commit yet";
var LABEL_ACTIONS = /* @__PURE__ */ new Set(["labeled", "unlabeled"]);
var LABEL_COLOR = "bfd4f2";
var LABEL_DESCRIPTION = "Accepts formyl's red check: gray, not proven, and recorded on the run";
var EVENTS_LAG_MS = 3e3;
var LABEL_ROUNDS = 3;
var TARGET_WARNING = "pull_request_target runs with the base repository\u2019s secrets and a write token: checking out and running a pull request's code there gives it both. This Action is meant for pull_request; see its README.";
var CASE_TABLES = 5;
var CASES_EACH = 10;
var PROBLEMS_SHOWN = 20;
var message = (e) => e instanceof FormylError || e instanceof UsageError ? e.message : e instanceof Error ? e.stack ?? e.message : String(e);
function commandEnv(env) {
  return Object.fromEntries(
    Object.entries(env).filter(
      ([k]) => !/^(INPUT_|ACTIONS_RUNTIME_|ACTIONS_ID_TOKEN_REQUEST_)/.test(k) && !/^ACTIONS_(CACHE|RESULTS)_URL$/.test(k)
    )
  );
}
function recordedBranch(branch, event) {
  if (!event.pr) return branch;
  if (fromFork(event.pr) || branch === event.pr.baseRef || branch === event.defaultBranch) return null;
  return branch;
}
async function runAction(io) {
  const wf = createWorkflow(io.env, io.write);
  for (const key of [input(io.env, "api-key"), (io.env.FORMYL_API_KEY ?? "").trim()]) if (key) wf.mask(key);
  const now = io.now ?? (() => /* @__PURE__ */ new Date());
  let inputs;
  let event;
  try {
    inputs = readInputs(io.env);
    event = await readEvent(io.env);
  } catch (e) {
    wf.error(message(e));
    wf.output("gate-failed", "false");
    return 1;
  }
  if (event.name === "pull_request_target") wf.warning(TARGET_WARNING);
  if (event.name === "merge_group") return mergeQueue(wf, inputs, event, io);
  const labelEvent = !!event.pr && LABEL_ACTIONS.has(event.action ?? "");
  if (labelEvent && event.pr) {
    if (fromFork(event.pr)) {
      wf.output("gate-failed", "false");
      if (inputs.apiKey) wf.notice(FORK_CHECK_NOTICE);
      else {
        wf.notice(FORK_NOTICE);
        wf.summary(renderComment(forkReport(inputs, now())));
      }
      return 0;
    }
    if (event.label !== ACCEPT_LABEL) {
      wf.log(
        `the label ${terminalText(JSON.stringify(event.label ?? ""))} isn't ${ACCEPT_LABEL}: the ${terminalText(inputs.checkName)} check stays as it is`
      );
      return 0;
    }
  }
  const github = event.pr && inputs.githubToken ? createGithub({
    apiUrl: inputs.githubApiUrl,
    token: inputs.githubToken,
    repository: event.pr.baseRepo,
    version: VERSION2,
    ...io.githubFetch ? { fetch: io.githubFetch } : {}
  }) : null;
  const marker = commentMarker(inputs.project, inputs.datasetText, inputs.checkName);
  const report = {
    marker,
    dataset: inputs.datasetText,
    status: "passed",
    reasons: [],
    notes: [],
    warnings: [],
    now: now()
  };
  if (!inputs.apiKey) {
    wf.output("gate-failed", "false");
    if (event.pr && fromFork(event.pr)) {
      wf.notice(FORK_NOTICE);
      wf.summary(renderComment(forkReport(inputs, now())));
      return 0;
    }
    const problem = "api-key is empty: give it a formyl API key with the read and write scopes from a secret (api-key: ${{ secrets.FORMYL_API_KEY }}). Only a pull request from a fork, which gets no secrets, passes without one, the eval not run.";
    wf.error(problem);
    if (event.pr && !labelEvent)
      await postCheck(wf, github, inputs, event.pr, { ...report, status: "error", reasons: [problem] });
    return 1;
  }
  const baseUrl = io.env.FORMYL_API_URL || DEFAULT_API_URL;
  const consoleUrl = io.env.FORMYL_CONSOLE_URL || DEFAULT_CONSOLE_URL;
  const apiFor = () => {
    try {
      new URL(baseUrl);
    } catch {
      throw new UsageError(`FORMYL_API_URL is not a URL: ${JSON.stringify(baseUrl)}`);
    }
    return createApi({
      baseUrl,
      apiKey: inputs.apiKey,
      ...io.fetch ? { fetch: io.fetch } : {},
      // api's waits before it asks again, as the Action's own (tests: at once).
      ...io.sleep ? { sleep: io.sleep } : {}
    });
  };
  const seen = { policy: null, baselineRunId: null };
  if (labelEvent)
    try {
      return await onLabel({ io, wf, inputs, event, api: apiFor(), github, consoleUrl, report, now, seen });
    } catch (e) {
      wf.error(`the ${inputs.checkName} check is left as it is: ${message(e)}`);
      wf.output("gate-failed", "false");
      return 1;
    }
  let ctx;
  let judged2;
  try {
    ctx = { io, wf, inputs, event, api: apiFor(), github, consoleUrl, report, now, seen };
    judged2 = await evaluate(ctx);
  } catch (e) {
    report.status = "error";
    report.reasons = [message(e)];
    delete report.decision;
    const url = e.runUrl;
    if (url && !report.run) report.run = { name: "the run", url };
    wf.error(message(e));
    wf.output("gate-failed", "false");
    if (ctx) await recordError(ctx, e);
    await publish(wf, github, inputs, event, report);
    return 1;
  }
  return conclude(ctx, judged2);
}
async function recordError(ctx, e) {
  if (!(e instanceof FormylError) || e instanceof Interrupted || e.runId === void 0 || e.runRole === "baseline")
    return;
  const { inputs, consoleUrl, report } = ctx;
  const read = ctx.seen.policy ?? await policyFor(ctx, { quiet: true }).catch(() => null);
  const outcome2 = await recordOnRun(ctx, {
    runId: e.runId,
    runUrl: e.runUrl ?? report.run?.url ?? runUrl(consoleUrl, inputs.project, e.runId, null),
    baselineRunId: ctx.seen.baselineRunId,
    decision: null,
    error: { step: errorStepOf(e), message: e.message },
    read: null,
    inputs: null,
    policy: read?.policy ?? null,
    files: read?.files ?? []
  });
  warnNotRecorded(ctx, outcome2);
}
var MERGE_QUEUE_TITLE = "Judged on the pull request";
var mergeQueueSentence = (checkName) => `formyl doesn't run the eval in the merge queue. The pull request's own ${code(checkName)} check decided: it let the pull request in.`;
async function mergeQueue(wf, inputs, event, io) {
  const summary = mergeQueueSentence(inputs.checkName);
  wf.summary(summary);
  wf.output("gate-failed", "false");
  const github = inputs.githubToken ? createGithub({
    apiUrl: inputs.githubApiUrl,
    token: inputs.githubToken,
    repository: event.repository,
    version: VERSION2,
    ...io.githubFetch ? { fetch: io.githubFetch } : {}
  }) : null;
  await postCheckOn(
    wf,
    github,
    inputs,
    event.mergeGroup?.headSha ?? "",
    { conclusion: "neutral", title: MERGE_QUEUE_TITLE, summary },
    { runUrl: null, description: MERGE_QUEUE_TITLE }
  );
  return 0;
}
var BasePolicyUnread = class extends PolicyError {
  name = "BasePolicyUnread";
  hint;
  constructor(problem, hint) {
    super(POLICY_FILE, null, problem);
    this.hint = hint;
  }
};
var UNREAD_WHY = `formyl couldn't read ${POLICY_FILE} at the base commit, which sets the limits and the mode, so the check fails rather than skip them.`;
var NOT_PERMITTED = /Resource not accessible by integration/i;
var problemOf = (e) => e.message.slice((e.line === null ? `${e.path}: ` : `${e.path} line ${e.line}: `).length);
async function basePolicy(github, pr, local) {
  const at2 = `the base commit ${pr.baseSha.slice(0, 7) || "(none)"}${pr.baseRef ? ` on ${pr.baseRef}` : ""}`;
  const where2 = `(the file at ${at2}, which sets the limits and the mode)`;
  const refuse = (problem, line = null) => new PolicyError(POLICY_FILE, line, `${problem} ${where2}`);
  const unread = (problem, hint = false) => ({
    policy: new BasePolicyUnread(`can't be read: ${problem} ${where2}`, hint),
    bytes: null
  });
  if (!github)
    return local === null ? { policy: null, bytes: null } : unread("github-token is empty");
  if (!pr.baseSha) return unread("the event names no base commit");
  let file;
  try {
    file = await github.fileAt(pr.baseSha, POLICY_FILE);
  } catch (e) {
    const hint = e instanceof GithubError && e.status === 403 && NOT_PERMITTED.test(e.message);
    return unread(`${e.message}${hint ? ". The token (github-token) needs contents: read" : ""}`, hint);
  }
  if (file === null) return { policy: null, bytes: null };
  const bytes = file.bytes;
  const tooLarge = `larger than 64 KiB (${MAX_BYTES} bytes); a policy file is at most that`;
  if (file.size > MAX_BYTES || bytes === null || bytes.length > MAX_BYTES) return { policy: refuse(tooLarge), bytes };
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return { policy: refuse("isn't UTF-8 text"), bytes };
  }
  try {
    return { policy: parsePolicy(text, POLICY_FILE), bytes };
  } catch (e) {
    if (e instanceof PolicyError) return { policy: refuse(problemOf(e), e.line), bytes };
    throw e;
  }
}
var rulesOf = (p) => JSON.stringify({
  mode: p?.mode ?? "enforce",
  limits: (p?.limits ?? []).map(({ line: _, ...l }) => JSON.stringify(l)).sort()
});
function mergePolicies(base, own) {
  if (base instanceof PolicyError) return { policy: base, changed: false };
  if (own instanceof PolicyError) return { policy: own, changed: false };
  if (base === null && own === null) return { policy: null, changed: false };
  return {
    policy: {
      version: 1,
      mode: base?.mode ?? "enforce",
      limits: base?.limits ?? [],
      exceptions: own?.exceptions ?? [],
      path: POLICY_FILE
    },
    changed: rulesOf(base) !== rulesOf(own)
  };
}
async function policyFor(ctx, opts = {}) {
  const read = await readPolicyFile(ctx.io.cwd, ctx.io.env);
  const own = read.policy;
  const pr = ctx.event.pr;
  const ownFile = own === null ? [] : [
    policyFileOf({
      role: "own",
      path: read.file?.path ?? POLICY_FILE,
      commit: pr?.headSha || ctx.report.head || null,
      bytes: read.file?.bytes ?? null,
      // A file refused before it was read says why; one read has its hash (and its error is the policy's).
      ...read.file === null && own instanceof PolicyError ? { error: own.message } : {},
      keepText: true
    })
  ];
  if (!pr) return { policy: own, changed: false, files: ownFile };
  if (!ctx.github && own === null && !opts.quiet) ctx.wf.warning(BASE_UNREAD_WARNING);
  const base = await basePolicy(ctx.github, pr, own);
  const baseFile = base.policy === null ? [] : [
    policyFileOf({
      role: "base",
      path: POLICY_FILE,
      commit: pr.baseSha || null,
      bytes: base.bytes,
      ...base.bytes === null && base.policy instanceof PolicyError ? { error: base.policy.message } : {},
      keepText: true
    })
  ];
  return { ...mergePolicies(base.policy, own), files: [...baseFile, ...ownFile] };
}
function limitedOnly(c, limited, named2) {
  const one = (a, b) => a === b || c.scorers.some(
    (s) => isNamed2({ ...s.scorer, valueType: s.valueType }, [a]) && isNamed2({ ...s.scorer, valueType: s.valueType }, [b])
  );
  return limited.filter((l) => !named2.some((n) => one(n, l)));
}
var BASE_UNREAD_WARNING = "github-token is empty: the base's .formyl/policy.yml wasn't read, so no limits were applied";
var STATUS_OF = { green: "passed", gray: "gray", red: "failed" };
function reasonsOf(d, none) {
  return [
    ...d.error ? [d.error.message] : [],
    ...d.failures.map(
      (f) => f.kind === "unsent" ? `${f.text} (in the log)` : f.kind === "no_baseline" && none ? `${none}, and require-baseline asks for one` : f.text
    )
  ];
}
async function evaluate(ctx) {
  const { io, wf, inputs, event, api, report } = ctx;
  const env = commandEnv(io.env);
  const signal = io.signal;
  const command = ["bash", "-c", inputs.command];
  const name = runName(event.pr?.number);
  const checkedOut = await gitInfo(io.cwd, io.env);
  const git3 = { commit: checkedOut.commit, branch: recordedBranch(checkedOut.branch, event) };
  const head = event.pr?.headSha || checkedOut.commit;
  if (head) report.head = head;
  const today = todayUtc(ctx.now().getTime());
  const early = inputs.budget !== void 0 ? await policyFor(ctx) : null;
  if (early) {
    ctx.seen.policy = early;
    const p = early.policy;
    if (p instanceof PolicyError)
      throw new UsageError(`budget needs a limit in ${POLICY_FILE} to stop on, and it has an error: ${p.message}`);
    if (p === null || p.limits.length === 0) throw new UsageError(`budget needs a limit in ${POLICY_FILE} to stop on.`);
  }
  const baseRef = event.pr?.baseRef || void 0;
  const compareRun = (run, pair, baseline, policy2, look) => compareWithBaseline(
    api,
    {
      project: inputs.project,
      runId: run.run.id,
      dataset: run.dataset,
      scorers: run.scorers,
      named: inputs.scorers,
      baseline,
      ...pair ? { waitAlso: { runId: pair.baseline.run.id, scorers: pair.baseline.scorers } } : {},
      ...baseRef ? { baselineBranch: baseRef } : {},
      cwd: io.cwd,
      env: io.env,
      scoresTimeoutMs: inputs.scoresTimeoutMs,
      scoresTimeoutName: "scores-timeout",
      consoleUrl: ctx.consoleUrl,
      workspace: run.workspace,
      ...inputs.allowUncompared ? { allowUncompared: true } : {},
      allowUncomparedName: "allow-uncompared",
      policy: policy2,
      today,
      unsent: run.problems.length,
      ...look ? { level: look.level, sequential: look } : {},
      ...signal ? { signal } : {}
    },
    wf.log
  );
  const base = inputs.baseline === "rerun" && event.pr ? await prepareBase(ctx, event.pr) : null;
  let paired = null;
  let result;
  let looked = null;
  try {
    const input2 = {
      project: inputs.project,
      dataset: inputs.dataset,
      trials: inputs.trials,
      ...name ? { name } : {},
      scorers: inputs.scorers,
      concurrency: inputs.concurrency,
      timeoutMs: inputs.timeoutMs,
      command
    };
    const deps = {
      api,
      env,
      cwd: io.cwd,
      git: git3,
      consoleUrl: ctx.consoleUrl,
      client: { name: "action", version: VERSION2 },
      log: wf.log,
      ...signal ? { signal } : {},
      // The baseline runs in a worktree of the base commit, gone once the job ends: the pair can't be resumed from here.
      pairStopNote: "Running the job again starts a new pair."
    };
    const against = base ? {
      command,
      cwd: base.tree,
      git: { commit: base.sha, branch: null },
      name: `base-${base.sha.slice(0, 7)}`
    } : null;
    if (base) wf.log(`running the base commit ${base.sha.slice(0, 7)} and the change interleaved`);
    if (early && inputs.budget !== void 0) {
      const policy2 = early.policy;
      let pinned;
      const seq = await runSequentialEval(
        { ...input2, budget: inputs.budget, ...against ? { against } : {} },
        deps,
        async (at2, _runId, pass) => {
          const baseline = pass.paired ? { kind: "run", id: pass.paired.baseline.run.id } : inputs.baseline === "main" ? pinned ?? { kind: "default-branch" } : null;
          if (!baseline) return { decision: null, result: null };
          if (pass.paired) ctx.seen.baselineRunId = pass.paired.baseline.run.id;
          const compared2 = await onRun(
            pass.result,
            pass.paired,
            () => compareRun(pass.result, pass.paired, baseline, policy2, at2)
          );
          if (!compared2.found) return { decision: null, result: { compared: compared2, at: at2 } };
          if (baseline.kind === "default-branch") pinned = { kind: "default-branch", pinned: compared2.baseline };
          return {
            decision: compared2.decision,
            result: { compared: compared2, at: at2 },
            namedWithoutLimit: compared2.namedWithoutLimit
          };
        },
        { budgetName: "budget" }
      );
      result = seq.result;
      paired = seq.paired;
      looked = seq.last;
    } else if (against) {
      paired = await runEval({ ...input2, against }, deps);
      result = paired.candidate;
    } else result = await runEval(input2, deps);
  } finally {
    await base?.remove();
  }
  if (paired) ctx.seen.baselineRunId = paired.baseline.run.id;
  report.run = { name: result.run.name, url: result.url };
  report.dataset = `${result.dataset.name}@${result.dataset.version}`;
  wf.output("run-id", result.run.id);
  wf.output("run-url", result.url);
  wf.log(`run ${result.run.name}: ${result.url}`);
  for (const p of result.problems.slice(0, PROBLEMS_SHOWN)) wf.log(`left out: ${p}`);
  if (result.problems.length > PROBLEMS_SHOWN)
    wf.log(`left out: ${result.problems.length - PROBLEMS_SHOWN} more values`);
  if (paired) {
    wf.log(`base run ${paired.baseline.run.name}: ${paired.baseline.url}`);
    if (paired.baseline.problems.length > 0)
      wf.log(
        `base run: ${paired.baseline.problems.length} values the command wrote could not be sent (they count as missing)`
      );
    if (result.interrupted || paired.baseline.interrupted)
      throw new Interrupted(
        `interrupted: the pair's runs ${result.url} and ${paired.baseline.url} stay running; running the job again starts a new pair`
      );
  }
  if (result.interrupted)
    throw new Interrupted(
      `interrupted: the run stays running with the outputs it has (${result.url}). Finish it with formyl eval --project ${inputs.project} --resume ${result.run.id} -- bash -c '<command>'`
    );
  const read = early ?? await policyFor(ctx);
  ctx.seen.policy = read;
  const { policy, changed, files } = read;
  const unsent = result.problems.length;
  const compare = (baseline) => looked ? Promise.resolve(looked.compared) : onRun(result, paired, () => compareRun(result, paired, baseline, policy));
  let compared;
  let baselineLabel;
  let besides = [];
  if (inputs.baseline === "rerun") {
    if (!event.pr)
      compared = {
        found: false,
        none: `no baseline: baseline rerun runs a pull request's base commit, and this ${event.name || "job"} has no pull request`,
        nearby: EMPTY_NEARBY
      };
    else if (paired && base) {
      baselineLabel = `base of #${event.pr.number} (${base.sha.slice(0, 7)})`;
      compared = await compare({ kind: "run", id: paired.baseline.run.id });
    } else throw new FormylError("baseline rerun: the base commit was not run");
  } else {
    compared = await compare({ kind: "default-branch" });
    if (!compared.found) {
      if (baseRef) compared = { ...compared, none: noBaselineOn(result.dataset, baseRef) };
      besides = noBaselineBesides(compared.nearby, result.dataset, baseRef);
    }
  }
  return judge(ctx, {
    run: { id: result.run.id, dataset: result.dataset, workspace: result.workspace },
    compared,
    policy,
    files,
    changed,
    unsent,
    today,
    ...baselineLabel ? { baselineLabel } : {},
    besides,
    ...looked ? { sequential: looked.at } : {}
  });
}
async function onRun(run, paired, check) {
  try {
    return await check();
  } catch (e) {
    if (e instanceof FormylError && e.runId === void 0) {
      e.runId = run.run.id;
      if (paired) e.runRole = "candidate";
    }
    throw e;
  }
}
var noBaselineOn = (dataset, baseRef) => `no baseline: ${dataset.name}@${dataset.version} has no finished run on ${baseRef} (the branch this pull request merges into)`;
var noBaselineBesides = (nearby, dataset, baseRef) => [
  ...nearby?.otherVersion && nearby.running ? [otherVersionSentence(nearby.otherVersion, nearby.running)] : [],
  ...baseRef ? [actionNoBaselineAdvice(dataset, baseRef)] : []
];
var EMPTY_NEARBY = { otherVersion: null, newest: null, running: null };
async function judge(ctx, q) {
  const { wf, inputs, api, report } = ctx;
  const { compared, policy, changed, unsent, today, record } = q;
  const recorded = record ? record.inputs : null;
  const limits = limitedNames(policy instanceof PolicyError ? null : policy);
  const fill = (d, none, extra2) => {
    report.decision = d;
    if (policy instanceof BasePolicyUnread && report.explanation) {
      report.unread = { hint: policy.hint };
      report.explanation.why = UNREAD_WHY;
    }
    report.notes = [...d.gate.notes, ...extra2];
    report.reasons = reasonsOf(d, none);
    if (unsent > 0) report.unsent = unsent;
    report.status = STATUS_OF[d.colour];
    return d;
  };
  const base = {
    runId: q.run.id,
    baselineLabel: q.baselineLabel ?? null,
    unsent,
    policy,
    files: q.files,
    ...record?.pullRequest ? { pullRequest: record.pullRequest } : {}
  };
  if (!compared.found) {
    const none = compared.none;
    wf.output("comparison-json", "");
    return {
      ...base,
      baselineRunId: null,
      read: null,
      none,
      inputsWith: (acceptedBy) => recorded ? { ...recorded, acceptedBy } : {
        kind: "no_baseline",
        none,
        requireBaseline: inputs.requireBaseline,
        unsent,
        acceptedBy,
        today,
        policyChanged: changed
      },
      decideWith: (acceptedBy) => {
        const d = record ? decideFromRecord(record, { acceptedBy }) : decideNoBaseline({
          none,
          requireBaseline: inputs.requireBaseline,
          policy,
          unsent,
          today,
          policyChanged: changed,
          acceptedBy
        });
        report.explanation = explainNoBaseline(none, d, { names: ACTION_NAMES, besides: q.besides ?? [] });
        return fill(d, none, []);
      }
    };
  }
  const { comparison } = compared;
  const c = comparison.candidates[0];
  const named2 = recorded?.kind === "compared" ? recorded.named : inputs.scorers;
  const project = recorded?.kind === "compared" && recorded.project !== null ? recorded.project : inputs.project;
  const judged2 = compared.judged;
  report.compared = {
    comparison,
    named: judged2,
    limited: {
      scorers: limitedOnly(c, compared.limited, named2),
      metrics: limits.metrics,
      shares: limits.shares
    },
    narrowed: compared.narrowed,
    project,
    baselineUrl: runUrl(ctx.consoleUrl, project, comparison.baseline.id, q.run.workspace),
    comparisonUrl: compared.url,
    ...q.baselineLabel ? { baselineLabel: q.baselineLabel } : {},
    ...q.sequential ? { level: q.sequential.level } : {},
    cases: await caseTables(api, comparison.baseline.id, q.run.id, c, judged2, wf)
  };
  const trials = trialsOf(comparison, c);
  const stale = staleWarning(comparison.baseline.finishedAt, ctx.now());
  if (stale) report.warnings.push(stale);
  const extra = unnamedWorse(c, judged2, limits.metrics);
  wf.output("comparison-json", JSON.stringify(comparison));
  return {
    ...base,
    // The run the Action asked to compare with (api answers the same one as the comparison's baseline).
    baselineRunId: compared.baseline.id,
    read: compared.read,
    none: null,
    inputsWith: (acceptedBy) => recorded ? { ...recorded, acceptedBy } : {
      kind: "compared",
      named: inputs.scorers,
      allowUncompared: inputs.allowUncompared,
      allowUncomparedName: "allow-uncompared",
      missing: compared.missing,
      unsent,
      acceptedBy,
      today,
      policyChanged: changed,
      project: inputs.project,
      trials,
      sequential: q.sequential ? { at: q.sequential, namedWithoutLimit: compared.namedWithoutLimit, pairwiseNamed: [] } : null
    },
    decideWith: (acceptedBy) => {
      const d = record ? decideFromRecord(record, { acceptedBy }) : decide(c, {
        named: inputs.scorers,
        policy,
        missing: compared.missing,
        unsent,
        ...inputs.allowUncompared ? { allowUncompared: true } : {},
        allowUncomparedName: "allow-uncompared",
        today,
        policyChanged: changed,
        acceptedBy,
        project: inputs.project,
        trials,
        ...q.sequential ? { sequential: q.sequential } : {}
      });
      report.explanation = explainComparison(c, named2, d, {
        missing: compared.missing,
        names: ACTION_NAMES,
        project,
        // How many cases would likely prove each unproven limit, asked once with the comparison: the label's events
        // decide again with the same.
        estimates: compared.estimates,
        trials,
        ...q.sequential ? { sequential: q.sequential } : {}
      });
      return fill(d, null, extra);
    }
  };
}
async function recordOnRun(ctx, q) {
  const { event, api, io, report } = ctx;
  const pr = event.pr;
  const pullRequest = q.pullRequest ?? (pr?.headSha && pr.baseSha ? { repository: pr.baseRepo, number: pr.number, headSha: pr.headSha, baseSha: pr.baseSha } : null);
  let outcome2;
  try {
    const made = buildRecord({
      client: { name: "action", version: VERSION2 },
      rulesHash: RULES_HASH,
      candidateRunId: q.runId,
      baselineRunId: q.baselineRunId,
      decision: q.decision,
      ...q.error ? { error: q.error } : {},
      read: q.read,
      policy: { decided: q.policy, files: q.files },
      inputs: q.inputs,
      ...pullRequest ? { pullRequest } : {}
    });
    outcome2 = await writeRecord(
      api,
      q.runId,
      { body: fitRecord(made.body), idempotencyKey: made.idempotencyKey },
      io.signal ? { signal: io.signal } : {}
    );
  } catch (e) {
    outcome2 = {
      state: "not_recorded",
      reason: e instanceof RecordUnstorable ? e.reason : e instanceof Error ? e.message : String(e)
    };
  }
  if (outcome2.state === "recorded")
    report.record = {
      id: outcome2.id,
      url: `${q.runUrl}#decisions`,
      comparisonSha256: outcome2.comparisonSha256,
      policySha256: outcome2.policySha256
    };
  else if (outcome2.state === "not_recorded") report.record = { notRecorded: notRecordedReason(outcome2.reason) };
  else delete report.record;
  return outcome2;
}
var recordDecision = (ctx, judged2, decision, acceptedBy) => recordOnRun(ctx, {
  runId: judged2.runId,
  runUrl: ctx.report.run?.url ?? runUrl(ctx.consoleUrl, ctx.inputs.project, judged2.runId, null),
  baselineRunId: judged2.baselineRunId,
  decision,
  read: judged2.read,
  inputs: judged2.inputsWith(acceptedBy),
  policy: judged2.policy,
  files: judged2.files,
  ...judged2.pullRequest ? { pullRequest: judged2.pullRequest } : {}
});
function warnNotRecorded(ctx, outcome2) {
  const r = ctx.report.record;
  if (outcome2.state === "not_recorded" && r && "notRecorded" in r) ctx.wf.warning(`Not recorded: ${r.notRecorded}.`);
}
async function finish(ctx, judged2, decision, outcome2) {
  const { wf, event, api, io, report } = ctx;
  if (judged2.none !== null && decision.colour !== "red")
    wf.notice(`${judged2.none}. Nothing to compare; the check is gray, not green (require-baseline makes it red).`);
  wf.output("gate-failed", String(failsCheck(decision)));
  for (const n of report.notes) wf.notice(n);
  for (const n of decision.notes) wf.notice(n);
  for (const e of decision.unused)
    wf.warning(
      `unused exception in ${POLICY_FILE}${e.line === null ? "" : ` line ${e.line}`}: it matched nothing; remove it if it's no longer needed`
    );
  for (const w of report.warnings) wf.warning(w);
  for (const r of report.reasons) (decision.colour === "red" ? wf.error : wf.warning)(r);
  warnNotRecorded(ctx, outcome2);
  if ((judged2.policy !== null || decision.why === "accepted") && needsAcceptance(decision, outcome2)) {
    const pr = event.pr;
    const signal = io.signal;
    try {
      await recordAcceptance(api, judged2.runId, decision, {
        ...pr ? { pullRequest: { repository: pr.baseRepo, number: pr.number, headSha: pr.headSha } } : {},
        ...judged2.baselineRunId ? { baselineRunId: judged2.baselineRunId } : {},
        log: (line) => {
          if (line.startsWith("note: ")) wf.notice(line.slice("note: ".length));
          else if (line.startsWith("warning: ")) wf.warning(line.slice("warning: ".length));
          else wf.log(line);
        },
        ...signal ? { signal } : {}
      });
    } catch (e) {
      wf.warning(`this result wasn't recorded on the run: ${message(e)}`);
    }
  }
  return decision.colour === "red" ? 1 : 0;
}
function pairMac(key, at2, p) {
  const fields = [
    "formyl-pair/1",
    at2.repository,
    at2.pr,
    at2.marker,
    at2.check,
    p.head,
    p.baseline,
    p.candidate,
    p.unsent,
    p.baselineLabel
  ];
  return createHmac("sha256", key).update(JSON.stringify(fields), "utf8").digest("hex");
}
var sameMac = (a, b) => {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};
async function labelled(ctx, pr) {
  const { github, event, wf, io } = ctx;
  if (!github) return { on: false, by: null };
  try {
    const labels = await github.listLabels(pr.number);
    if (!labels.includes(ACCEPT_LABEL)) return { on: false, by: null };
    if (event.action === "labeled" && event.label === ACCEPT_LABEL && event.sender)
      return { on: true, by: event.sender };
    let found = await github.labeledBy(pr.number, ACCEPT_LABEL);
    if (found.login === null && found.complete) {
      await (io.sleep ?? sleep)(EVENTS_LAG_MS);
      found = await github.labeledBy(pr.number, ACCEPT_LABEL);
    }
    if (found.login === null)
      wf.warning(
        `the label ${ACCEPT_LABEL} is on, but formyl couldn't find who added it in the pull request's events${found.complete ? "" : " (there are too many to read)"}: not accepted`
      );
    return { on: true, by: found.login };
  } catch (e) {
    wf.warning(`the pull request's labels weren't read: ${message(e)}`);
    return null;
  }
}
var sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function settle(ctx, judged2, pr, written, rewrite, strict) {
  const { wf, github, inputs, report } = ctx;
  let seen = await labelled(ctx, pr);
  if (!seen) {
    if (strict) throw new FormylError("the pull request's labels couldn't be read");
    seen = { on: false, by: null };
  }
  for (let round = 0; ; round++) {
    const decision = judged2.decideWith(seen.by);
    const outcome2 = await recordDecision(ctx, judged2, decision, seen.by);
    await postCheck(wf, github, inputs, pr, report);
    const body = renderComment(report);
    if (body !== written) {
      await rewrite(body);
      written = body;
    }
    if (round >= LABEL_ROUNDS) return { decision, outcome: outcome2 };
    const again = await labelled(ctx, pr);
    if (!again || again.on === seen.on && again.by === seen.by) return { decision, outcome: outcome2 };
    seen = again;
  }
}
function pairOf(ctx, pr, judged2) {
  const p = {
    head: pr.headSha,
    baseline: judged2.baselineRunId,
    candidate: judged2.runId,
    unsent: judged2.unsent,
    baselineLabel: judged2.baselineLabel
  };
  return {
    ...p,
    mac: pairMac(
      ctx.inputs.apiKey,
      { repository: pr.baseRepo, pr: pr.number, marker: ctx.report.marker, check: ctx.inputs.checkName },
      p
    )
  };
}
async function ensureAcceptLabel(ctx, github) {
  try {
    if (await github.ensureLabel(ACCEPT_LABEL, LABEL_COLOR, LABEL_DESCRIPTION) === "created")
      ctx.wf.log(`made the label ${ACCEPT_LABEL}`);
  } catch (e) {
    if (e instanceof GithubError && e.status === 403) ctx.report.labelMissing = true;
    else ctx.wf.log(`the label ${ACCEPT_LABEL} wasn't made: ${message(e)}`);
  }
}
async function conclude(ctx, judged2) {
  const { wf, github, inputs, event, report } = ctx;
  const pr = event.pr;
  let decision = judged2.decideWith(null);
  if (!pr) {
    const outcome3 = await recordDecision(ctx, judged2, decision, null);
    wf.summary(renderComment(report));
    return finish(ctx, judged2, decision, outcome3);
  }
  const live = github && !fromFork(pr) ? github : null;
  if (live) {
    const required2 = await requiredFor(wf, live, inputs.checkName, pr.baseRef);
    if (required2) report.required = required2;
    if (pr.headSha) report.pair = pairOf(ctx, pr, judged2);
    if (acceptable(report)) await ensureAcceptLabel(ctx, live);
  }
  if (fromFork(pr)) wf.notice(FORK_CHECK_NOTICE);
  let outcome2;
  if (live && pr.headSha) {
    const written = renderComment(report);
    await comment(wf, github, pr, report, written);
    ({ decision, outcome: outcome2 } = await settle(
      ctx,
      judged2,
      pr,
      written,
      (body) => comment(wf, live, pr, report, body),
      false
    ));
  } else {
    outcome2 = await recordDecision(ctx, judged2, decision, null);
    await comment(wf, github, pr, report, renderComment(report));
    await postCheck(wf, github, inputs, pr, report);
  }
  wf.summary(renderComment(report));
  return finish(ctx, judged2, decision, outcome2);
}
async function trustedRuns(ctx, pr, pair) {
  const { api, inputs } = ctx;
  const get = async (id) => {
    try {
      return await api.getRun(id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  };
  const candidate = await get(pair.candidate);
  if (!candidate) return `its candidate run ${pair.candidate} isn't one of this workspace's runs`;
  const name = runName(pr.number);
  if (candidate.name !== name) return `its candidate run ${pair.candidate} isn't this pull request's (${name})`;
  if (candidate.status !== "finished") return `its candidate run ${pair.candidate} isn't finished`;
  const wanted = inputs.dataset;
  if (candidate.dataset.name !== wanted.name && candidate.dataset.id !== wanted.name || wanted.version !== void 0 && candidate.dataset.version !== wanted.version)
    return `its candidate run ${pair.candidate} isn't of ${inputs.datasetText}`;
  if (pair.baseline === null) return { candidate, baseline: null };
  if (pair.baseline === pair.candidate) return "it compares a run with itself";
  const baseline = await get(pair.baseline);
  if (!baseline) return `its baseline run ${pair.baseline} isn't one of this workspace's runs`;
  if (baseline.dataset.id !== candidate.dataset.id || baseline.dataset.version !== candidate.dataset.version)
    return `its baseline run ${pair.baseline} is of another dataset version`;
  if (baseline.status !== "finished") return `its baseline run ${pair.baseline} isn't finished`;
  return { candidate, baseline };
}
async function notCheckedOut(io, pr) {
  const env = commandEnv(io.env);
  const head = await git2(io.cwd, env, ["rev-parse", "--verify", "-q", "HEAD"]);
  if (!head.ok || !/^[0-9a-f]{40}$/.test(head.out))
    return "there is no git checkout in the working directory (the label job needs git and actions/checkout)";
  if (head.out === pr.headSha) return null;
  const commit = await git2(io.cwd, env, ["cat-file", "commit", "HEAD"]);
  const parents = commit.ok ? [...commit.out.matchAll(/^parent ([0-9a-f]{40})$/gm)].map((m) => m[1]) : [];
  if (parents.length === 2 && parents[1] === pr.headSha) return null;
  return `the checkout is ${head.out.slice(0, 7)}, neither the head commit ${pr.headSha.slice(0, 7)} nor its merge commit`;
}
async function scorersOf(api, project, run) {
  const all = [];
  for await (const s of paged(
    (cursor) => api.listScorers(project, void 0, cursor, true),
    (a) => a.scorers
  ))
    all.push(s);
  return all.filter((s) => run.scorers.includes(s.id)).map(runScorerOf);
}
var NOT_USED = {
  left_out: "a record without its comparison is not used",
  // Defensive: stripped summaries are never matched, but one can be stripped between listDecisions and getDecision
  // (its baseline run deleted meanwhile).
  stripped: "a record whose baseline run was deleted is not used",
  execution_error: "a record of an execution error is not used",
  format: "a record this Action can't read is not used"
};
async function recordForLabel(api, candidateId, pair, wf, signal) {
  const short = pair.head.slice(0, 7);
  const live = "deciding again on the live comparison";
  const unread = (e) => {
    if (e instanceof Interrupted) throw e;
    wf.warning(`couldn't read ${short}'s decision record (${e instanceof ApiError ? e.status : message(e)}): ${live}`);
    return null;
  };
  const none = () => {
    wf.log(`no record of ${short}'s decision: ${live}`);
    return null;
  };
  const sameRun = (a, b) => a === null ? b === null : a.toLowerCase() === b?.toLowerCase();
  const ours = (d) => d.client.name === "action" && d.pullRequest?.headSha === pair.head && sameRun(d.baselineRunId, pair.baseline) && // Stripping nulls a record's baseline, so a stripped record is never this pair's check (with a baseline or not).
  !d.stripped;
  const MOST = 100;
  let newest;
  let cursor = null;
  for (let read = 0; newest === void 0 && read < MOST; ) {
    let page;
    try {
      page = await api.listDecisions(candidateId, cursor, MOST - read, signal);
    } catch (e) {
      return e instanceof ApiError && e.status === 404 && cursor === null ? none() : unread(e);
    }
    const items = page.decisions.slice(0, MOST - read);
    read += items.length;
    newest = items.find(ours);
    cursor = page.nextCursor;
    if (cursor === null || items.length === 0) break;
  }
  if (!newest) return none();
  let why = unreplayable(newest, { summary: true });
  let leftOut = newest.comparison?.leftOut ?? null;
  if (why === null) {
    let record;
    try {
      record = await api.getDecision(newest.id, signal);
    } catch (e) {
      return unread(e);
    }
    why = unreplayable(record);
    if (why === null) return record;
    leftOut = record.comparison?.leftOut ?? null;
  }
  const reason = why === "left_out" && leftOut === "too_large" ? "a record left out for size is not used" : NOT_USED[why];
  wf.log(`${reason} (${short}'s latest decision record): ${live}`);
  return null;
}
function decidableFrom(record) {
  const policy = policyOfRecord(record);
  const limited = limitedNames(policy instanceof PolicyError ? null : policy);
  const c = record.comparison;
  if (c !== null) narrowingOf(c.request, limited.scorers);
  decideFromRecord(record, { acceptedBy: null });
}
var projectOf = (record, input2) => {
  const i = record?.inputs;
  return i?.kind === "compared" && i.project !== null ? i.project : input2;
};
function policyOfRecord(record) {
  const policy = recordedPolicy(record.policy);
  if (!(policy instanceof PolicyError)) return policy;
  const base = record.policy.files.find((f) => f.role === "base");
  const prefix = `${POLICY_FILE}: can't be read: `;
  if (!base || base.sha256 !== null || base.error !== policy.message || !policy.message.startsWith(prefix))
    return policy;
  const problem = policy.message.slice(`${POLICY_FILE}: `.length);
  return new BasePolicyUnread(problem, policy.message.includes("The token (github-token) needs contents: read"));
}
async function liveBreakdown(api, request, signal) {
  try {
    const r = await api.send(
      "reading the comparison again for its traces",
      (tried) => api.client.GET("/v1/comparisons", { params: { query: request }, ...tried ? { signal: tried } : {} }),
      // Advice: within the estimates' deadlines, never holding the check up longer.
      {
        retry: true,
        tryTimeoutMs: ESTIMATE_TIMEOUT_MS,
        budgetMs: ESTIMATE_TIMEOUT_MS * 2,
        ...signal ? { signal } : {}
      }
    );
    const first = r.body?.candidates?.[0];
    if (!first) return null;
    return { breakdown: first.breakdown ?? null, breakdownReason: first.breakdownReason ?? null };
  } catch (e) {
    if (e instanceof Interrupted) throw e;
    return null;
  }
}
async function fromRecord(ctx, record, candidate, workspace, nearby) {
  const { api, inputs, io, wf } = ctx;
  const i = record.inputs;
  const policy = policyOfRecord(record);
  const files = record.policy.files.map(
    (f) => ({
      role: f.role,
      path: f.path,
      commit: f.commit,
      sha256: f.sha256,
      text: f.text,
      error: f.error
    })
  );
  const of = { policy, files, changed: i.policyChanged, today: i.today };
  if (i.kind === "no_baseline")
    return { ...of, look: null, compared: { found: false, none: i.none, nearby: nearby ?? EMPTY_NEARBY } };
  const c = record.comparison;
  const recordedBody = c.body;
  const first = recordedBody.candidates[0];
  const baselineId = record.baselineRunId;
  const project = projectOf(record, inputs.project);
  const live = await liveBreakdown(api, c.request, io.signal);
  const { breakdown: _, ...kept } = first;
  const shown2 = live ? { ...kept, ...live } : { ...kept, breakdownReason: null };
  const comparison = {
    ...recordedBody,
    candidates: [shown2, ...recordedBody.candidates.slice(1)]
  };
  const limited = limitedNames(policy instanceof PolicyError ? null : policy);
  const scorers = await scorersOf(api, project, candidate);
  const { judged: judged2, namedWithoutLimit } = judgedScorers(i.named, limited.scorers, scorers);
  const { narrowed, narrowedTo } = narrowingOf(c.request, limited.scorers);
  const look = i.sequential?.at ?? null;
  const early = look !== null && !look.last;
  const { limits } = decideFromRecord(record);
  const asked = early ? [] : limits.filter(asksEstimate);
  if (asked.length > 0) wf.log(`estimating how many cases would prove each ${limitWord(asked, true)}`);
  const estimates = early ? {} : await fetchLimitEstimates(api, {
    baseline: baselineId,
    candidate: candidate.id,
    comparison: first,
    limits,
    ...io.signal ? { signal: io.signal } : {}
  });
  return {
    ...of,
    look,
    compared: {
      found: true,
      baseline: { id: baselineId },
      comparison,
      narrowed,
      url: comparisonUrl(ctx.consoleUrl, project, baselineId, [candidate.id], narrowedTo, workspace),
      missing: i.missing,
      judged: judged2,
      limited: limited.scorers,
      namedWithoutLimit,
      estimates,
      read: { fromRecord: { sha256: c.sha256, request: c.request, signature: c.signature } }
    }
  };
}
async function onLabel(ctx) {
  const { wf, github, inputs, api, report, io } = ctx;
  const pr = ctx.event.pr;
  if (!github) throw new UsageError("github-token is empty: formyl can't read its comment or update its check");
  if (!/^[0-9a-f]{40}$/.test(pr.headSha)) throw new UsageError("the event names no head commit");
  const short = pr.headSha.slice(0, 7);
  const found = await github.findComment(pr.number, report.marker);
  const pair = found === null ? null : readPair(found);
  if (!pair || pair.head !== pr.headSha) {
    wf.error(
      `${NO_EVALUATION} (${short}): the ${terminalText(inputs.checkName)} check is left as it is, and the job evaluating this commit reads the label before it posts the check`
    );
    wf.output("gate-failed", "false");
    return 1;
  }
  const refuse = (why) => {
    wf.error(
      `the comment's record of what ${short} was compared on can't be used: ${why}. The ${terminalText(inputs.checkName)} check is left as it is. Re-run the workflow run that evaluated ${short} (not this label's run), or push a commit; then add the label again if it's still needed.`
    );
    wf.output("gate-failed", "false");
    return 1;
  };
  const { mac, ...fields } = pair;
  const at2 = { repository: pr.baseRepo, pr: pr.number, marker: report.marker, check: inputs.checkName };
  if (!sameMac(pairMac(inputs.apiKey, at2, fields), mac))
    return refuse("it isn't as formyl wrote it (or the api-key has changed since)");
  const runs = await trustedRuns(ctx, pr, pair);
  if (typeof runs === "string") return refuse(runs);
  const { candidate } = runs;
  let record = await recordForLabel(api, candidate.id, pair, wf, io.signal ?? void 0);
  if (record)
    try {
      decidableFrom(record);
    } catch (e) {
      if (e instanceof Interrupted) throw e;
      wf.log(
        `${short}'s decision record ${record.id} can't be decided from (${terminalText((e instanceof Error ? e.message : String(e)).replace(/\s+/g, " "))}): deciding again on the live comparison`
      );
      record = null;
    }
  const project = projectOf(record, inputs.project);
  const away = record ? null : await notCheckedOut(io, pr);
  if (away) {
    wf.error(
      `the label's job needs this pull request checked out (actions/checkout) to read its ${POLICY_FILE}: ${away}. The ${terminalText(inputs.checkName)} check is left as it is.`
    );
    wf.output("gate-failed", "false");
    return 1;
  }
  const dataset = candidate.dataset;
  let on;
  let workspace;
  let nearby;
  const nearbyNow = () => pair.baseline === null && inputs.baseline === "main" ? findNearby(api, { project, dataset, branch: pr.baseRef, exclude: candidate.id }) : Promise.resolve(null);
  if (record) {
    workspace = await api.workspacePublicId();
    nearby = await nearbyNow();
    wf.log(`deciding from ${short}'s decision record ${record.id}: its comparison, policy and inputs`);
    on = await fromRecord(ctx, record, candidate, workspace, nearby);
  } else {
    const look2 = pair.baseline === null ? null : await stoppedLook(api, inputs.project, candidate);
    const today2 = todayUtc(ctx.now().getTime());
    const { policy: policy2, changed: changed2, files: files2 } = await policyFor(ctx);
    if (policy2 instanceof BasePolicyUnread) throw new FormylError(policy2.message);
    workspace = await api.workspacePublicId();
    const signal = io.signal;
    nearby = await nearbyNow();
    const compared2 = pair.baseline === null ? { found: false, none: noBaselineOn(dataset, pr.baseRef), nearby: nearby ?? EMPTY_NEARBY } : await compareWithBaseline(
      api,
      {
        project: inputs.project,
        runId: candidate.id,
        dataset,
        scorers: await scorersOf(api, inputs.project, candidate),
        named: inputs.scorers,
        baseline: { kind: "run", id: pair.baseline },
        ...pr.baseRef ? { baselineBranch: pr.baseRef } : {},
        cwd: io.cwd,
        env: io.env,
        scoresTimeoutMs: inputs.scoresTimeoutMs,
        scoresTimeoutName: "scores-timeout",
        consoleUrl: ctx.consoleUrl,
        workspace,
        ...inputs.allowUncompared ? { allowUncompared: true } : {},
        allowUncomparedName: "allow-uncompared",
        policy: policy2,
        today: today2,
        unsent: pair.unsent,
        ...signal ? { signal } : {},
        ...look2 ? { level: look2.level, sequential: look2 } : {}
      },
      wf.log
    );
    on = { compared: compared2, policy: policy2, files: files2, changed: changed2, today: today2, look: look2 };
  }
  const { compared, policy, changed, files, today, look } = on;
  const url = runUrl(ctx.consoleUrl, project, candidate.id, workspace);
  report.run = { name: candidate.name, url };
  report.dataset = `${dataset.name}@${dataset.version}`;
  report.head = pr.headSha;
  report.pair = pair;
  wf.output("run-id", candidate.id);
  wf.output("run-url", url);
  wf.log(`deciding ${short} again on run ${terminalText(candidate.name)} (${url}), without running anything`);
  const judged2 = await judge(ctx, {
    run: { id: candidate.id, dataset, workspace },
    compared,
    policy,
    files,
    changed,
    unsent: pair.unsent,
    today,
    ...pair.baselineLabel ? { baselineLabel: pair.baselineLabel } : {},
    ...nearby ? { besides: noBaselineBesides(nearby, dataset, pr.baseRef) } : {},
    ...look ? { sequential: look } : {},
    ...record ? { record } : {}
  });
  const required2 = await requiredFor(wf, github, inputs.checkName, pr.baseRef);
  if (required2) report.required = required2;
  const rewrite = async (body) => {
    try {
      const now = await github.findComment(pr.number, report.marker);
      if (now !== null && readPair(now)?.head !== pr.headSha) {
        wf.log("the comment is about another commit now: it's left as it is");
        return;
      }
    } catch (e) {
      wf.warning(`couldn't read the comment on the pull request: ${message(e)}`);
      return;
    }
    await comment(wf, github, pr, report, body);
  };
  const { decision, outcome: outcome2 } = await settle(ctx, judged2, pr, null, rewrite, true);
  wf.summary(renderComment(report));
  return finish(ctx, judged2, decision, outcome2);
}
function forkReport(inputs, now) {
  return {
    marker: commentMarker(inputs.project, inputs.datasetText, inputs.checkName),
    dataset: inputs.datasetText,
    status: "skipped",
    reasons: [],
    notes: [],
    warnings: [],
    explanation: explainSkipped(
      "the eval did not run, so nothing was compared: a pull request from a fork can't read secrets, so there is no FORMYL api key.",
      "A skipped eval doesn't fail the check, and isn't proof of no change: run the eval for this pull request yourself once you have read its code."
    ),
    now
  };
}
function unnamedWorse(c, named2, limitedMetrics) {
  const notes = [];
  for (const s of c.scorers)
    if (s.presentIn === "both" && s.verdict?.kind === "worse" && !isNamed2({ ...s.scorer, valueType: s.valueType }, named2))
      notes.push(
        `${s.scorer.name} is worse, but scorers doesn't name it, so it doesn't fail the check: ${describeVerdict(s.verdict)}`
      );
  for (const m of c.metrics)
    if (!m.builtIn && m.informational !== true && !limitedMetrics.includes(m.metric) && m.presentIn === "both" && m.verdict?.kind === "worse")
      notes.push(`the metric ${m.metric} is worse (a metric doesn't fail the check): ${describeVerdict(m.verdict)}`);
  return notes;
}
async function caseTables(api, baseline, candidate, c, named2, wf) {
  const scorers = c.scorers.filter(
    (s) => s.presentIn === "both" && s.verdict !== null && (s.verdict.kind === "worse" || isNamed2({ ...s.scorer, valueType: s.valueType }, named2))
  ).slice(0, CASE_TABLES);
  const tables = [];
  for (const s of scorers) {
    try {
      const r = await api.send(
        "reading the cases that changed most",
        () => api.client.GET("/v1/comparisons/cases", {
          params: { query: { baseline, candidate, scorer: s.scorer.id, order: "change", limit: CASES_EACH } }
        }),
        { retry: true }
      );
      const cases = r.body.cases.filter((x) => x.change !== null && x.change !== 0);
      if (cases.length > 0) tables.push({ scorer: s.scorer.name, cases });
    } catch (e) {
      wf.log(`the cases of ${s.scorer.name} are not shown: ${message(e)}`);
      tables.push({ scorer: s.scorer.name, cases: [], problem: `not shown: ${message(e)}` });
    }
  }
  return tables;
}
function git2(cwd, env, args) {
  return new Promise(
    (done) => execFile3(
      "git",
      ["-c", "core.hooksPath=/dev/null", ...args],
      { cwd, env, timeout: 3e5 },
      (error, stdout, stderr) => done({ ok: !error, out: `${stdout}${stderr}`.trim() })
    )
  );
}
function runScript(script, cwd, env, log, signal) {
  if (signal?.aborted) return Promise.resolve(-1);
  return new Promise((done) => {
    const child = spawn2("bash", ["-c", script], {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true
    });
    const group = (sig) => {
      try {
        if (child.pid) process.kill(-child.pid, sig);
      } catch {
      }
    };
    const onAbort = () => {
      group("SIGTERM");
      setTimeout(() => group("SIGKILL"), 5e3).unref();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    const pipe = (stream) => {
      let rest = "";
      stream.on("data", (c) => {
        const lines = (rest + c.toString("utf8")).split("\n");
        rest = lines.pop() ?? "";
        for (const l of lines) log(`base-setup: ${l}`);
      });
      stream.on("end", () => {
        if (rest) log(`base-setup: ${rest}`);
      });
    };
    pipe(child.stdout);
    pipe(child.stderr);
    child.on("error", () => done(-1));
    child.on("close", (code2) => {
      signal?.removeEventListener("abort", onAbort);
      done(code2 ?? -1);
    });
  });
}
async function baseCommit(cwd, env, pr) {
  const head = await git2(cwd, env, ["cat-file", "commit", "HEAD"]);
  const parents = head.ok ? [...head.out.matchAll(/^parent ([0-9a-f]{40})$/gm)].map((m) => m[1]) : [];
  if (parents.length === 2 && parents[1] === pr.headSha && parents[0]) return parents[0];
  return pr.baseSha;
}
async function prepareBase(ctx, pr) {
  const { io, wf, inputs } = ctx;
  const env = commandEnv(io.env);
  const signal = io.signal;
  const sha = await baseCommit(io.cwd, env, pr);
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new UsageError("baseline rerun: the event names no base commit to run");
  const short = sha.slice(0, 7);
  if (!(await git2(io.cwd, env, ["cat-file", "-e", `${sha}^{commit}`])).ok) {
    wf.log(`fetching the base commit ${short}`);
    const fetched = await git2(io.cwd, env, ["fetch", "--no-tags", "--depth=1", "origin", sha]);
    if (!fetched.ok)
      throw new FormylError(
        `baseline rerun: couldn't fetch the base commit ${short} from origin (${fetched.out}). In a private repository actions/checkout must keep its credentials (persist-credentials: true, its default).`
      );
  }
  const dir = await mkdtemp2(join4(io.env.RUNNER_TEMP || tmpdir2(), "formyl-base-"));
  const tree = join4(dir, "tree");
  const added = await git2(io.cwd, env, ["worktree", "add", "--detach", tree, sha]);
  if (!added.ok) {
    await rm4(dir, { recursive: true, force: true });
    throw new FormylError(`baseline rerun: couldn't check out the base commit ${short} (${added.out})`);
  }
  const remove = async () => {
    await git2(io.cwd, env, ["worktree", "remove", "--force", tree]);
    await rm4(dir, { recursive: true, force: true });
  };
  try {
    if (inputs.baseSetup.trim()) {
      wf.log(`base-setup in the base commit ${short}`);
      const code2 = await runScript(inputs.baseSetup, tree, env, wf.log, signal);
      if (signal?.aborted) throw new Interrupted("interrupted during base-setup");
      if (code2 !== 0) throw new FormylError(`base-setup exited ${code2} in the base commit ${short}'s work tree`);
    }
  } catch (e) {
    await remove();
    throw e;
  }
  return { sha, tree, remove };
}
async function requiredFor(wf, github, check, base) {
  if (!base) return void 0;
  try {
    const contexts = await github.requiredChecks(base);
    if (contexts && contexts.length > 0 && !contexts.includes(check)) return { check, base };
  } catch (e) {
    wf.log(`the checks ${base} requires weren't read: ${message(e)}`);
  }
  return void 0;
}
async function postCheck(wf, github, inputs, pr, report) {
  if (fromFork(pr)) return;
  await postCheckOn(wf, github, inputs, pr.headSha, checkOf(report), {
    runUrl: report.run?.url ?? null,
    error: report.status === "error"
  });
}
async function postCheckOn(wf, github, inputs, sha, check, opts) {
  if (!github) {
    wf.warning("formyl can't post its check: github-token is empty");
    return;
  }
  if (!sha) {
    wf.warning("formyl can't post its check: the event names no head commit");
    return;
  }
  const name = reportCheckName(inputs.checkName);
  let url = opts.runUrl;
  try {
    const done = await github.postCheck(sha, name, check);
    if (done.url) url = done.url;
    wf.log(`check ${name} ${done.action} on ${sha.slice(0, 7)}: ${check.conclusion}`);
  } catch (e) {
    if (e instanceof GithubError && e.status === 403) wf.warning(`${CHECKS_WRITE} (GitHub answered ${e.message})`);
    else wf.warning(`formyl can't post its check: ${message(e)}`);
  }
  const status = statusFor(check, url, opts.error ?? false);
  if (opts.description !== void 0) status.description = opts.description;
  try {
    await github.postStatus(sha, inputs.checkName, status);
    wf.log(`status ${inputs.checkName} on ${sha.slice(0, 7)}: ${status.state} (${status.description})`);
  } catch (e) {
    if (e instanceof GithubError && e.status === 403) wf.warning(`${STATUSES_WRITE} (GitHub answered ${e.message})`);
    else wf.warning(`formyl can't post its status: ${e instanceof GithubError ? e.message : message(e)}`);
  }
}
async function publish(wf, github, inputs, event, report) {
  const pr = event.pr;
  if (pr && github && !fromFork(pr)) {
    const required2 = await requiredFor(wf, github, inputs.checkName, pr.baseRef);
    if (required2) report.required = required2;
  }
  const body = renderComment(report);
  wf.summary(body);
  if (!pr) return;
  if (fromFork(pr)) wf.notice(FORK_CHECK_NOTICE);
  await comment(wf, github, pr, report, body);
  await postCheck(wf, github, inputs, pr, report);
}
async function comment(wf, github, pr, report, body) {
  if (!github) {
    wf.warning("couldn't comment on the pull request: github-token is empty");
    return;
  }
  try {
    const done = await github.upsertComment(pr.number, report.marker, body);
    wf.log(`comment ${done.action}: ${done.url}`);
    if (done.author !== done.expected)
      wf.warning(
        `the comment was written as ${done.author}, but the Action looks for its comment by ${done.expected}, so the next run will add another: github-token must be the default, the workflow's own token`
      );
  } catch (e) {
    wf.warning(
      `couldn't comment on the pull request: ${e.message}. The token (github-token) needs pull-requests: write: give the job \`permissions: pull-requests: write\`. The job summary has the comparison.`
    );
  }
}

// src/index.ts
var controller = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    if (controller.signal.aborted) {
      killAllCommands();
      process.exit(130);
    }
    process.stdout.write(`formyl: ${signal}: stopping the commands; the run stays running
`);
    controller.abort();
  });
runAction({
  env: process.env,
  cwd: process.cwd(),
  write: (text) => process.stdout.write(text),
  signal: controller.signal
}).then(
  (code2) => {
    process.exitCode = code2;
  },
  (e) => {
    process.stdout.write(`::error::${escapeData(e instanceof Error ? e.stack ?? e.message : String(e))}
`);
    process.exitCode = 1;
  }
);
