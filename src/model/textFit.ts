// Text-only cards: the text is set in capitals (Avenir Next Demi Bold) and the font size is
// picked so the whole text fits the card — short text is big, long text gets smaller.
// The lines are balanced (about the same length, like a poster) and the block sits exactly in
// the middle of the card. If even the smallest size does not fit, the card shows as many lines
// as fit and ends with "…" (the full text is one tap away, and a bigger card shows more). Pure and tested.

/** Where the text may go inside a text card (pt from the card edges). */
export const TEXT_CARD = {
  side: 16,
  /** Same room at the top (round check, 13…43 pt) and at the bottom (date line), so the text
   *  block is centred in the card itself, not in what is left between them. */
  inset: 44,
  /** Layout mode: move / delete handles on top, − / + along the bottom. */
  insetLayout: 50,
  /** A small card: room kept at the bottom for the date line (it sits 13 pt from the edge). */
  dateRoom: 28,
  /** Never smaller on a normal card: a long text ends with «…» instead of shrinking into dust
   *  (Liza, 26.11.2026: «шрифт очень маленький — так нельзя»). The whole text is one tap away. */
  min: 16,
  /** Only where 16 pt cannot show the text whole: a short text (a few words) or a narrow card
   *  (iPhone Duo closed). A long text never goes below 16 pt — it ends with «…». */
  floor: 13,
  /** Up to this many characters a text counts as short (may go down to `floor` to stay whole). */
  short: 60,
  /** To keep «в», «к», «на»… with the next word, a text that fits at 16 pt may go down to 14 pt. */
  glueMin: 14,
  /** A text box narrower than this is a «small card» (iPhone Duo closed, 2 columns + side bar). */
  narrow: 120,
  max: 40,
  lineHeight: 1.12,
  tracking: 0.02,
  /** Lines are filled to 97 % of the box: room for kerning and rounding. */
  slack: 0.97,
} as const;

// Advance widths of the capitals, in em: for each character the wider of Avenir Next Demi Bold
// and Nunito Sans Bold (the web stand's stand-in), measured. Guessing a bit too wide only makes
// the text a point smaller; guessing too narrow would break a word in the middle.
const WIDTHS: [string, number][] = [
  ['\'', 0.24],
  ['.,:;!', 0.25],
  ['IІЇ', 0.28],
  ['/', 0.31],
  ['()', 0.36],
  ['-', 0.43],
  ['"', 0.45],
  ['?', 0.46],
  ['J', 0.47],
  ['«»', 0.49],
  ['–', 0.5],
  ['FLГҐ', 0.56],
  ['0123456789EZЕЁ+#', 0.6],
  ['TYТ', 0.62],
  ['SЗ', 0.63],
  ['PР', 0.65],
  ['KУ', 0.66],
  ['XБКХЬ', 0.67],
  ['Є', 0.68],
  ['BRВЭЯ', 0.69],
  ['CСЧ', 0.7],
  ['V', 0.71],
  ['&', 0.73],
  ['AUА', 0.74],
  ['NИЙЛ', 0.75],
  ['DG', 0.76],
  ['HНП', 0.77],
  ['OQДО', 0.8],
  ['ЦЪ', 0.81],
  ['MМ', 0.87],
  ['Ф', 0.88],
  ['Ы', 0.9],
  ['%', 0.94],
  ['@', 0.95],
  ['—', 1],
  ['Ж', 1.01],
  ['Ю', 1.05],
  ['Ш', 1.07],
  ['№', 1.1],
  ['WЩ', 1.11],
];
const TABLE = new Map<string, number>();
for (const [chars, em] of WIDTHS) for (const ch of Array.from(chars)) TABLE.set(ch, em);
const SPACE = 0.27;

const NBSP = '\u00A0';

export function charWidth(ch: string) {
  if (ch === ' ' || ch === '\t' || ch === NBSP) return SPACE;
  const known = TABLE.get(ch);
  if (known !== undefined) return known;
  // Emoji and other symbols: about one em; other letters: a wide capital.
  return (ch.codePointAt(0) ?? 0) > 0x2000 ? 1.1 : 0.8;
}

/** Width of `word` in em (capitals), including tracking. */
export function wordWidth(word: string, tracking: number = TEXT_CARD.tracking) {
  let w = 0;
  for (const ch of Array.from(word.toUpperCase())) w += charWidth(ch) + tracking;
  return w;
}

/** Width of a whole line in em (words joined by single spaces). */
export function lineWidth(line: string, tracking: number = TEXT_CARD.tracking) {
  const words = line.split(' ').filter(Boolean);
  return words.reduce((sum, w, i) => sum + wordWidth(w, tracking) + (i ? SPACE + tracking : 0), 0);
}

/** Greedy wrap into lines of at most `lineEm` em (hard line breaks kept; a word longer than a line is split by letters). */
export function wrapLines(text: string, lineEm: number, tracking: number = TEXT_CARD.tracking): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/[ \t]+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let line = '';
    let used = 0;
    for (const word of words) {
      const w = wordWidth(word, tracking);
      const space = used > 0 ? SPACE + tracking : 0;
      if (used + space + w <= lineEm) {
        line = line ? `${line} ${word}` : word;
        used += space + w;
        continue;
      }
      if (line) out.push(line);
      line = '';
      used = 0;
      if (w <= lineEm) {
        line = word;
        used = w;
      } else {
        // A word longer than the line is broken by letters.
        let part = '';
        let pw = 0;
        for (const ch of Array.from(word)) {
          const cw = charWidth(ch.toUpperCase()) + tracking;
          if (pw + cw > lineEm && part) {
            out.push(part);
            part = '';
            pw = 0;
          }
          part += ch;
          pw += cw;
        }
        line = part;
        used = pw;
      }
    }
    out.push(line);
  }
  return out;
}

/** How many lines `text` takes when wrapped greedily into `lineEm` em per line. */
export function countLines(text: string, lineEm: number, tracking: number = TEXT_CARD.tracking) {
  if (lineEm <= 0) return Infinity;
  return wrapLines(text, lineEm, tracking).length;
}

/**
 * Same number of lines as the greedy wrap, but the lines as even as possible: the narrowest
 * width that still gives that many lines (like CSS text-wrap: balance). No word is split.
 */
export function balanceLines(text: string, lineEm: number, tracking: number = TEXT_CARD.tracking): string[] {
  const greedy = wrapLines(text, lineEm, tracking);
  const n = greedy.length;
  if (n < 2) return greedy;
  let lo = Math.max(...text.split(/[ \t\n]+/).filter(Boolean).map((w) => wordWidth(w, tracking)));
  let hi = lineEm;
  if (lo > hi) return greedy;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (wrapLines(text, mid, tracking).length <= n) hi = mid;
    else lo = mid;
  }
  const lines = wrapLines(text, hi, tracking);
  return lines.length === n ? lines : greedy;
}

export interface TextFit {
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  /** numberOfLines for the Text: all lines when it fits, otherwise as many as the box holds. */
  lines: number;
  /** false → even the smallest size is too big; the text ends with "…". */
  fits: boolean;
  /** What to draw: balanced lines joined by line breaks when it fits, else the text as typed. */
  text: string;
}

const LETTER = /[A-Za-zА-Яа-яЁёІіЇїЄєҐґ]/;
/**
 * Short words (1–2 letters: «в», «к», «и», «на», «до», "a", "to"…) stay with the next word,
 * so no line ends with a hanging preposition — the usual rule of Russian typography.
 */
export function glueShortWords(text: string) {
  return text
    .split('\n')
    .map((para) => {
      const words = para.split(/[ \t]+/).filter(Boolean);
      let out = '';
      words.forEach((w, i) => {
        if (i === 0) out = w;
        else out += (Array.from(words[i - 1]).length <= 2 && LETTER.test(words[i - 1]) ? NBSP : ' ') + w;
      });
      return out;
    })
    .join('\n');
}

/** Moves a short word left hanging at a line end («… и») to the next line, where it still fits. */
export function unhang(lines: string[], lineEm: number): string[] {
  const out = lines.slice();
  for (let i = 0; i < out.length - 1; i++) {
    const words = out[i].split(' ');
    const last = words[words.length - 1];
    if (words.length < 2 || Array.from(last).length > 2 || !LETTER.test(last) || !out[i + 1]) continue;
    const next = `${last} ${out[i + 1]}`;
    if (lineWidth(next) <= lineEm) {
      out[i] = words.slice(0, -1).join(' ');
      out[i + 1] = next;
    }
  }
  return out;
}

// ---- Chinese and Japanese: no spaces between words, a line may break after any character. ----
// Korean puts spaces between words, so it goes through the normal word path above.
const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿　-〿＀-￯]/;
export const hasCJK = (s: string) => CJK.test(s);
/** Never at the start of a line (Japanese kinsoku / Chinese rules): closing marks and small kana. */
const NO_START = new Set(Array.from('、。，．,.!！?？:：;；)）」』】〉》〕］｝ー・…‥々ゝゞヽヾぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ'));
/** Never at the end of a line: opening marks. */
const NO_END = new Set(Array.from('(（「『【〈《〔［｛'));

const KATA = /[\u30a1-\u30fa\u30fc]/;
/** Units that cannot be split: one CJK character, a short katakana word (パン, インテリア — loanwords
 *  read as one word), a run of Latin letters/digits, or a space. */
function cjkUnits(para: string): string[] {
  const out: string[] = [];
  let run = '';
  const chars = Array.from(para);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (KATA.test(ch) && ch !== 'ー') {
      let j = i;
      while (j < chars.length && KATA.test(chars[j])) j++;
      if (j - i >= 2 && j - i <= 6) {
        if (run) out.push(run);
        run = '';
        out.push(chars.slice(i, j).join(''));
        i = j - 1;
        continue;
      }
    }
    if (CJK.test(ch) || ch === ' ' || ch === '\t') {
      if (run) out.push(run);
      run = '';
      out.push(ch === '\t' ? ' ' : ch);
    } else run += ch;
  }
  if (run) out.push(run);
  return out;
}
function cjkWidth(unit: string, tracking: number) {
  if (unit === ' ') return SPACE + tracking;
  // Ideographs, kana and full-width marks are one em in PingFang / Hiragino (the system fallback).
  if (CJK.test(unit)) return Array.from(unit).length * (1 + tracking);
  return wordWidth(unit, tracking);
}
export function cjkLineWidth(line: string, tracking: number = TEXT_CARD.tracking) {
  return cjkUnits(line).reduce((s, u) => s + cjkWidth(u, tracking), 0);
}

/** Greedy wrap by characters; a closing mark stays on the line before, an opening mark goes to the next. */
export function wrapCJK(text: string, lineEm: number, tracking: number = TEXT_CARD.tracking): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const units = cjkUnits(para.trim());
    if (!units.length) {
      out.push('');
      continue;
    }
    let line: string[] = [];
    let used = 0;
    for (const u of units) {
      const w = cjkWidth(u, tracking);
      if (used + w <= lineEm || !line.length) {
        if (!(u === ' ' && !line.length)) {
          line.push(u);
          used += w;
        }
        continue;
      }
      // Break before u. A closing mark may not start the next line and neither iOS nor the
      // browser lets it hang past the edge, so the character before it moves down with it.
      // An opening mark at the end of the line moves down too.
      const keep = line.slice();
      const carry: string[] = [];
      if (NO_START.has(u)) {
        // Move down the closing marks before u and the character they belong to.
        while (line.length > 1 && NO_START.has(line[line.length - 1])) carry.unshift(line.pop()!);
        if (line.length > 1) carry.unshift(line.pop()!);
      }
      while (line.length > 1 && NO_END.has(line[line.length - 1])) carry.unshift(line.pop()!);
      if (!line.length || line.every((x) => NO_END.has(x) || x === ' ')) {
        // Nothing sensible left on this line: let u stay (rare, e.g. a line of marks only).
        line = [...keep, u];
        used = line.reduce((s, x) => s + cjkWidth(x, tracking), 0);
        continue;
      }
      while (line.length && line[line.length - 1] === ' ') line.pop();
      out.push(line.join(''));
      line = u === ' ' ? carry : [...carry, u];
      used = line.reduce((s, x) => s + cjkWidth(x, tracking), 0);
    }
    out.push(line.join('').trimEnd());
  }
  return out;
}

/** Same number of lines, as even as possible (like the poster balance for words). */
function balanceCJK(text: string, lineEm: number): string[] {
  const greedy = wrapCJK(text, lineEm);
  const n = greedy.length;
  if (n < 2) return greedy;
  let lo = 1;
  let hi = lineEm;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (wrapCJK(text, mid).length <= n) hi = mid;
    else lo = mid;
  }
  const lines = wrapCJK(text, hi);
  // A last line of a single character looks broken; keep the greedy wrap then.
  return lines.length === n ? lines : greedy;
}

function fitCJK(clean: string, width: number, height: number, min: number, max: number, make: (s: number, l: number, f: boolean, t: string) => TextFit): TextFit {
  const longestRun = Math.max(1, ...clean.split('\n').flatMap((p) => cjkUnits(p)).map((u) => cjkWidth(u, TEXT_CARD.tracking)));
  const top = Math.max(min, Math.min(max, Math.floor((width * TEXT_CARD.slack) / longestRun)));
  // Chinese and Japanese say a lot in few characters: up to 30 counts as short.
  const FLOOR = width < TEXT_CARD.narrow || Array.from(clean).length <= 30 ? Math.min(min, TEXT_CARD.floor) : min;
  for (let size = top; size >= FLOOR; size--) {
    const lh = Math.round(size * TEXT_CARD.lineHeight);
    const room = Math.floor(height / lh);
    if (room < 1) continue;
    const lineEm = (width * TEXT_CARD.slack) / size;
    const lines = wrapCJK(clean, lineEm);
    if (lines.length <= room) return make(size, lines.length, true, balanceCJK(clean, lineEm).join('\n'));
  }
  const size = FLOOR;
  const lh = Math.round(size * TEXT_CARD.lineHeight);
  const room = Math.max(1, Math.floor(height / lh));
  const lineEm = (width * TEXT_CARD.slack) / size;
  const shown = wrapCJK(clean, lineEm).slice(0, room);
  let last = shown[shown.length - 1];
  while (Array.from(last).length > 1 && cjkLineWidth(last + '…') > lineEm) last = Array.from(last).slice(0, -1).join('');
  shown[shown.length - 1] = last.replace(/[\s、。，,.:：;；]+$/, '') + '…';
  return make(size, shown.length, false, shown.join('\n'));
}

const VOWEL = /[AEIOUYÄÖÜÉÈÊÀÂÎÏÔÛÙÇАЕЁИОУЫЭЮЯІЇЄ]/;
const isLetter = (c: string | undefined) => !!c && /\p{L}/u.test(c);
/** Long words are split with «-» where a line can hold the part: between two consonants before a
 *  vowel where possible (GEBURTSTAGS-GESCHENK), never inside CH / CK / SCH. «- » marks the break. */
export function hyphenate(text: string, lineEm: number, tracking: number = TEXT_CARD.tracking, goodOnly = false): string {
  const hyW = charWidth('-') + tracking;
  return text
    .split('\n')
    .map((para) =>
      para
        .split(' ')
        .map((word) => {
          let rest = Array.from(word);
          const parts: string[] = [];
          while (wordWidth(rest.join(''), tracking) > lineEm && rest.length > 4) {
            const up = rest.map((c) => c.toUpperCase());
            let best = -1;
            let bestEnds = false;
            let bestGap = Infinity;
            let fallback = -1;
            for (let i = 2; i <= rest.length - 2; i++) {
              if (wordWidth(rest.slice(0, i).join(''), tracking) + hyW > lineEm) break;
              if (!isLetter(up[i - 1]) || !isLetter(up[i])) continue;
              // Never leave one or two letters alone on a line («GESCHE-NK»).
              const okParts = i >= 3 && rest.length - i >= 3 && VOWEL.test(up.slice(0, i).join('')) && VOWEL.test(up.slice(i).join('')) && !/^[ЬЪЙ]/.test(up[i]);
              if (okParts) fallback = i;
              const left = up.slice(0, i).join('');
              const right = up.slice(i).join('');
              // Each part keeps a vowel; no part starts with Ь, Ъ or Й.
              if (!VOWEL.test(left) || !VOWEL.test(right) || /^[ЬЪЙ]/.test(right)) continue;
              const pair = up[i - 1] + up[i];
              const good =
                !VOWEL.test(up[i - 1]) && !VOWEL.test(up[i]) && !['CH', 'CK', 'PH', 'TH', 'SH', 'TZ'].includes(pair) && !(left.endsWith('SC') && right.startsWith('H')) && !(left.endsWith('S') && right.startsWith('CH')) &&
                // German linking «s» stays on the left: GEBURTSTAGS-GESCHENK, not GEBURTSTAG-SGESCHENK.
                !(/^S[^AEIOUYÄÖÜÉ]/.test(right) && !/^S(CH|T|P)/.test(right));
              if (good && i >= 3 && rest.length - i >= 3) {
                // Prefer the cut that leaves a remainder fitting one line, as even as possible.
                const lw = wordWidth(left, tracking);
                const rw = wordWidth(right, tracking);
                const ends = rw <= lineEm;
                if (best < 0 || (ends && (!bestEnds || Math.abs(lw - rw) < bestGap)) || (!ends && !bestEnds)) {
                  best = i;
                  bestEnds = ends;
                  bestGap = Math.abs(lw - rw);
                }
              }
            }
            const cut = best > 0 ? best : goodOnly ? -1 : fallback;
            if (cut < 0) break;
            parts.push(rest.slice(0, cut).join('') + '-');
            rest = rest.slice(cut);
          }
          parts.push(rest.join(''));
          return parts.join(' ');
        })
        .join(' '),
    )
    .join('\n');
}

/** Biggest font size (min…max, whole points) at which `text` fits a box of `width` × `height`. */
export function fitCardText(text: string, width: number, height: number, opts: { min?: number; max?: number } = {}): TextFit {
  const min = opts.min ?? TEXT_CARD.min;
  // Never more than ~1/4.6 of the box width, so one short word does not shout.
  const max = Math.max(min, Math.min(opts.max ?? TEXT_CARD.max, Math.floor(width / 4.6)));
  const clean = text.replace(/\r/g, '').trim() || ' ';
  const make = (size: number, lines: number, fits: boolean, shown: string): TextFit => ({
    fontSize: size,
    lineHeight: Math.round(size * TEXT_CARD.lineHeight),
    letterSpacing: Math.round(size * TEXT_CARD.tracking * 10) / 10,
    lines: Math.max(1, lines),
    fits,
    text: shown,
  });
  if (hasCJK(clean)) return fitCJK(clean, width, height, min, max, make);
  const attempt = (src: string, lo: number = min, stretch = 1): TextFit | null => {
    // Never break a word in the middle when a smaller size would keep it whole.
    const longest = Math.max(0, ...src.split(/[ \t\n]+/).map((w) => wordWidth(w)));
    const wholeWords = longest > 0 ? Math.floor((width * TEXT_CARD.slack * stretch) / longest) : max;
    if (wholeWords < lo) return null;
    const top = Math.min(max, wholeWords);
    for (let size = top; size >= lo; size--) {
      const lh = Math.round(size * TEXT_CARD.lineHeight);
      const room = Math.floor(height / lh);
      if (room < 1) continue;
      const lineEm = (width * TEXT_CARD.slack * stretch) / size;
      const need = countLines(src, lineEm);
      if (need <= room) return make(size, need, true, unhang(balanceLines(src, lineEm), lineEm).join('\n').split(NBSP).join(' '));
    }
    return null;
  };
  const glued = glueShortWords(clean);
  // 1) Whole, no short word hanging at a line end, at 16 pt or more.
  const best = attempt(glued);
  if (best) return best;
  // 2) Whole at 16 pt only with «… к» hanging: rather 1–2 pt smaller with «к» moved down
  //    (Russian typography), never below 14 pt for that.
  const plain = attempt(clean);
  if (plain) return attempt(glued, Math.min(min, TEXT_CARD.glueMin)) ?? plain;
  // 3) Does not fit at 16 pt. A short text (a few words) or a narrow card (iPhone Duo closed):
  //    a little smaller, down to 13 pt, so it stays whole («Записаться к стоматологу», not
  //    «Записаться к…»). A long text stays at 16 pt and ends with «…» (Liza, 26.11.2026).
  const FLOOR = width < TEXT_CARD.narrow || clean.length <= TEXT_CARD.short ? Math.min(min, TEXT_CARD.floor) : min;
  const small = FLOOR < min ? (attempt(glued, FLOOR) ?? attempt(clean, FLOOR)) : null;
  if (small) return small;
  // 3b) One word only a little too wide at the smallest size (our widths are measured on the safe
  //     side, and iOS shrinks up to 6 % as a safety net): keep it whole rather than hyphenate.
  const near = attempt(glued, FLOOR, 1.05) ?? attempt(clean, FLOOR, 1.05);
  if (near) return near;
  // 3c) A word too long for any line (German compounds: «Geburtstagsgeschenk») is hyphenated
  //     instead of being cut: «GEBURTSTAGS- / GESCHENK». First only at good places (between two
  //     consonants before a vowel), at the biggest size that allows it; then anywhere, at the smallest.
  for (const goodOnly of [true, false]) {
    for (let size = goodOnly ? min : FLOOR; size >= FLOOR; size--) {
      const hy = hyphenate(clean, (width * TEXT_CARD.slack) / size, TEXT_CARD.tracking, goodOnly);
      if (hy === clean) continue;
      if (goodOnly && hy.split(/[ \n]/).some((w) => wordWidth(w) > (width * TEXT_CARD.slack) / size)) continue;
      const f = attempt(glueShortWords(hy), size) ?? attempt(hy, size);
      // Two parts of one word that ended up on the same line join again («SCHUTZ- VER-» → «SCHUTZVER-»).
      if (f) return { ...f, text: f.text.split('\n').map((l) => l.replace(/(\p{L})- (?=\p{L})/gu, '$1')).join('\n') };
    }
  }
  // 4) As many whole lines as there is room for; the last ends with «…» after a whole word.
  const size = FLOOR;
  const lh = Math.round(size * TEXT_CARD.lineHeight);
  const room = Math.max(1, Math.floor(height / lh));
  const lineEm = (width * TEXT_CARD.slack) / size;
  const lines: string[] = [];
  // Short words stay with the next one here too (when the pair fits a line at all).
  const units = glued
    .split(/[ \t\n]+/)
    .filter(Boolean)
    .flatMap((u) => (lineWidth(u.split(NBSP).join(' ')) <= lineEm ? [u.split(NBSP).join(' ')] : u.split(NBSP)));
  for (const word of units) {
    const cur = lines[lines.length - 1];
    if (cur !== undefined && lineWidth(cur + ' ' + word) <= lineEm) lines[lines.length - 1] = cur + ' ' + word;
    else lines.push(word);
  }
  const shown = lines.slice(0, room);
  if (lines.length > room) {
    const cut = (line: string) => {
      let last = line;
      while (last.includes(' ') && lineWidth(last + '…') > lineEm) last = last.slice(0, last.lastIndexOf(' '));
      // Never «… к…» / «… на…»: a short word does not end the line before «…».
      while (last.includes(' ')) {
        const tail = last.slice(last.lastIndexOf(' ') + 1);
        if (Array.from(tail).length > 2 || !LETTER.test(tail)) break;
        last = last.slice(0, last.lastIndexOf(' '));
      }
      return last.replace(/[\s,.:;—-]+$/, '') + '…';
    };
    let k = shown.length - 1;
    shown[k] = cut(shown[k]);
    // One long word with «…» is wider than the line (the browser would split it), or the line is just
    // «К…»: end the line above instead («ЗАПИСАТЬСЯ…», not «ЗАПИСАТЬСЯ / К…»).
    const lone = (line: string) => !line.includes(' ') && Array.from(line.replace('…', '')).length <= 2;
    while (k > 0 && (lineWidth(shown[k]) > lineEm || lone(shown[k]))) {
      shown.pop();
      k--;
      shown[k] = cut(shown[k]);
    }
  }
  return make(size, shown.length, false, shown.join('\n'));
}

/** The text box of a card of w × h: the same inset at the top and the bottom, so it is centred. */
export function textCardBox(w: number, h: number, opts: { date?: boolean; layout: boolean }) {
  const inset = opts.layout ? TEXT_CARD.insetLayout : TEXT_CARD.inset;
  return { width: Math.max(10, w - TEXT_CARD.side * 2), height: Math.max(10, h - inset * 2), top: inset, bottom: inset };
}

/** The box for a given text: centred if the text fits that way; on a narrow card (narrow columns,
 *  e.g. iPhone Duo closed with its side bar) where it would not, the bottom room shrinks to what
 *  the date line needs (or almost nothing without a date) — the text stays clear of the check at
 *  the top and is shown whole instead of «ХЛЕБ И МОЛ…». */
export function textCardBoxFor(text: string, w: number, h: number, opts: { date: boolean; layout: boolean }) {
  const box = textCardBox(w, h, opts);
  const f = fitCardText(text, box.width, box.height);
  if (opts.layout || (f.fits && f.fontSize >= TEXT_CARD.min)) return box;
  const bottom = opts.date ? TEXT_CARD.dateRoom : TEXT_CARD.side;
  const compact = { ...box, height: Math.max(10, h - box.top - bottom), bottom };
  // Only on a narrow card: on a normal card (iPhone, iPad) the text always stays centred, and a text
  // too long for it ends with «…» after a whole word.
  return box.width < TEXT_CARD.narrow ? compact : box;
}
