import { test, done, assert } from './_t';
import { balanceLines, glueShortWords, unhang, countLines, fitCardText, lineWidth, textCardBox, wordWidth, wrapLines, TEXT_CARD, textCardBoxFor, wrapCJK, cjkLineWidth, hyphenate } from '../src/model/textFit';

// iPhone 16 Pro, two columns: card 170.5 pt wide → sizes 0 / 1 / 2 and the wide card.
const W = 170;
const sizes = { small: 133, normal: 190, tall: 272 };

test('word width counts capitals, lower case is measured as capitals', () => {
  assert.equal(wordWidth('молоко'), wordWidth('МОЛОКО'));
  assert.ok(wordWidth('ЖЖ') > wordWidth('II'));
});
test('lines: greedy wrap, hard line breaks, long words broken by letters', () => {
  assert.equal(countLines('КУПИТЬ МОЛОКО', 100), 1);
  assert.equal(countLines('КУПИТЬ МОЛОКО', Math.max(wordWidth('КУПИТЬ'), wordWidth('МОЛОКО')) + 0.1), 2);
  assert.equal(countLines('А\nБ\n\nВ', 100), 4);
  const n = countLines('ОЧЕНЬДЛИННОЕСЛОВО', wordWidth('ОЧЕНЬДЛИННОЕСЛОВО') / 3 + 0.01);
  assert.ok(n === 3 || n === 4, `split by letters into 3–4 lines (${n})`);
  for (const l of wrapLines('ОЧЕНЬДЛИННОЕСЛОВО', 3)) assert.ok(lineWidth(l) <= 3 + 1e-9 || Array.from(l).length === 1);
});
test('short text is big, longer text gets smaller (same card)', () => {
  const box = textCardBox(W, sizes.normal, { layout: false });
  const a = fitCardText('Хлеб', box.width, box.height);
  const b = fitCardText('Позвонить маме вечером', box.width, box.height);
  const c = fitCardText('Забрать пальто из химчистки до пятницы и заодно купить подарок Ане на день рождения', box.width, box.height);
  assert.ok(a.fontSize > b.fontSize, `${a.fontSize} > ${b.fontSize}`);
  assert.ok(b.fontSize > c.fontSize, `${b.fontSize} > ${c.fontSize}`);
  assert.ok(a.fits && b.fits);
  // Never smaller than the minimum: a text too long for the card ends with «…» (whole text one tap away).
  assert.ok(c.fontSize >= TEXT_CARD.min);
  assert.ok(c.fits || c.text.endsWith('…'));
});
test('a bigger card gives the same text a bigger font', () => {
  const text = 'Позвонить маме вечером';
  const s = textCardBox(W, sizes.small, { layout: false });
  const t = textCardBox(W, sizes.tall, { layout: false });
  assert.ok(fitCardText(text, t.width, t.height).fontSize >= fitCardText(text, s.width, s.height).fontSize);
  const wide = textCardBox(353, 226, { layout: false });
  assert.ok(fitCardText(text, wide.width, wide.height).fontSize > fitCardText(text, s.width, s.height).fontSize);
});
test('the fit really fits: lines × line height inside the box, width inside the line', () => {
  for (const h of Object.values(sizes)) {
    const box = textCardBox(W, h, { layout: false });
    for (const text of ['Хлеб', 'Купить молоко', 'Записаться к стоматологу на четверг', 'Позвонить маме вечером и спросить про выходные']) {
      const f = fitCardText(text, box.width, box.height);
      if (!f.fits) continue;
      assert.ok(f.lines * f.lineHeight <= box.height, `${text} @${h}: ${f.lines}×${f.lineHeight} > ${box.height}`);
      assert.equal(countLines(text, (box.width * TEXT_CARD.slack) / f.fontSize), f.lines);
      // the longest word fits on one line
      const longest = Math.max(...text.split(' ').map((w) => wordWidth(w)));
      assert.ok(longest * f.fontSize <= box.width, `${text}: a word is wider than the card`);
    }
  }
});
test('one short word never shouts: capped by card width', () => {
  const box = textCardBox(W, sizes.tall, { layout: false });
  assert.ok(fitCardText('ОК', box.width, box.height).fontSize <= Math.floor(box.width / 4.6));
  assert.ok(fitCardText('ОК', 1000, 1000).fontSize <= TEXT_CARD.max);
});
test('too much text: smallest size, as many lines as fit, marked as not fitting (ends with …)', () => {
  const box = textCardBox(W, sizes.small, { layout: false });
  const long = 'очень '.repeat(40);
  const f = fitCardText(long, box.width, box.height);
  assert.equal(f.fits, false);
  assert.equal(f.fontSize, TEXT_CARD.min);
  assert.equal(f.lines, Math.floor(box.height / f.lineHeight));
  assert.ok(f.lines >= 1);
  assert.ok(f.text.endsWith('…') && f.text.split('\n').every((l) => /^(очень ?)+…?$/.test(l.toLowerCase())), 'whole words, «…» at the end');
});
test('empty or whitespace text does not crash', () => {
  const f = fitCardText('   ', 100, 60);
  assert.ok(f.fontSize >= TEXT_CARD.min && f.lines >= 1);
});
test('the text box is centred: same room above and below; layout mode leaves room for its buttons', () => {
  const a = textCardBox(W, sizes.normal, { layout: false });
  const c = textCardBox(W, sizes.normal, { layout: true });
  assert.equal(a.top, a.bottom);
  assert.equal(c.top, c.bottom);
  assert.ok(a.height > c.height);
  assert.ok(a.top >= 44, 'clear of the round check (it ends 43 pt from the top)');
  assert.ok(textCardBox(20, 20, { layout: true }).height >= 10);
});
test('balanced lines: same number of lines as greedy, but more even, words never split', () => {
  const text = 'Забрать пальто из химчистки до пятницы и заодно купить подарок Ане на день рождения';
  const em = 12;
  const g = wrapLines(text, em);
  const b = balanceLines(text, em);
  assert.equal(b.length, g.length);
  const spread = (ls: string[]) => Math.max(...ls.map((l) => lineWidth(l))) - Math.min(...ls.map((l) => lineWidth(l)));
  assert.ok(spread(b) <= spread(g), `${spread(b)} <= ${spread(g)}`);
  assert.equal(b.join(' '), text, 'same words in the same order');
  for (const l of b) assert.ok(lineWidth(l) <= em + 1e-9);
  // "Хлеб и молоко" on two lines: not "Хлеб и молоко" + nothing
  const two = balanceLines('Позвонить маме вечером', wordWidth('ПОЗВОНИТЬ МАМЕ') + 0.5);
  assert.equal(two.length, 2);
  assert.ok(Math.abs(lineWidth(two[0]) - lineWidth(two[1])) < wordWidth('ПОЗВОНИТЬ'));
});
test('fit returns the balanced lines when it fits, whole words + «…» when it is cut', () => {
  const box = textCardBox(W, sizes.normal, { layout: false });
  const f = fitCardText('Забрать пальто из химчистки до пятницы', box.width, box.height);
  assert.ok(f.fits);
  assert.equal(f.text.split('\n').length, f.lines);
  assert.equal(f.text.replace(/\n/g, ' '), 'Забрать пальто из химчистки до пятницы');
  const long = 'очень '.repeat(60).trim();
  const g = fitCardText(long, box.width, box.height);
  assert.equal(g.fits, false);
  assert.ok(long.startsWith(g.text.replace(/\n/g, ' ').replace(/…$/, '')) && g.text.endsWith('…'), 'cut after a whole word, with «…»');
});
test('no line ends with a short word (в, к, и, на…): it moves to the next line', () => {
  assert.equal(glueShortWords('Записаться к стоматологу'), 'Записаться к\u00A0стоматологу');
  assert.equal(glueShortWords('и в доме'), 'и\u00A0в\u00A0доме');
  for (const [w, h] of [[170, 133], [170, 190], [170, 272], [353, 226]]) {
    const b = textCardBox(w, h, { layout: false });
    for (const t of ['Записаться к стоматологу на четверг', 'Забрать пальто из химчистки до пятницы и заодно купить подарок Ане на день рождения', 'Позвонить маме вечером']) {
      const f = fitCardText(t, b.width, b.height);
      if (!f.fits) continue;
      assert.ok(!f.text.includes('\u00A0'), 'only normal spaces are drawn');
      // At the smallest size, showing all the text wins over this rule (rare: very long text on a small card).
      if (f.fontSize === TEXT_CARD.min) continue;
      const lines = f.text.split('\n');
      const lineEm = (b.width * TEXT_CARD.slack) / f.fontSize;
      lines.slice(0, -1).forEach((line, i) => {
        const last = line.split(' ').pop() || '';
        // Unavoidable only when the short word and the next word together are wider than a line.
        const next = (lines[i + 1] || '').split(' ')[0];
        if (lineWidth(`${last} ${next}`) > lineEm) return;
        assert.ok(Array.from(last).length > 2, `line «${line}» ends with a short word (${w}×${h})`);
      });
    }
  }
});
test('unhang: a short word at a line end moves down when the next line has room', () => {
  assert.deepEqual(unhang(['до пятницы и', 'заодно'], 20), ['до пятницы', 'и заодно']);
  assert.deepEqual(unhang(['до пятницы и', 'заодно купить подарок'], wordWidth('ЗАОДНО КУПИТЬ ПОДАРОК') + 0.1), ['до пятницы и', 'заодно купить подарок'], 'no room: stays');
});
test('emoji and digits are measured', () => {
  assert.ok(wordWidth('🎂') > wordWidth('1'));
});

test('small cards (Duo closed with the side bar): short texts shown whole, not «ХЛЕБ И МОЛ…»', () => {
  for (const date of [false, true]) {
    const b = textCardBoxFor('Хлеб и молоко', 133, 103, { date, layout: false });
    const f = fitCardText('Хлеб и молоко', b.width, b.height);
    assert.ok(f.fits && f.lines === 2, `date=${date}: ${f.lines} lines, fits=${f.fits}`);
    assert.ok(b.top >= 44, 'still clear of the check at the top');
    assert.ok(b.bottom >= (date ? 28 : 16), 'clear of the date line');
  }
  // A text too long for such a small card: whole words, never below 13 pt (№21), and never a lone «К…»
  // at the end — «ЗАПИСАТЬСЯ…» (the rest is one tap away).
  const z = textCardBoxFor('Записаться к стоматологу на четверг', 133, 103, { date: true, layout: false });
  const zf = fitCardText('Записаться к стоматологу на четверг', z.width, z.height);
  assert.ok(zf.fontSize >= TEXT_CARD.floor && zf.text.endsWith('…') && !/(^|\n)\S{1,2}…$/.test(zf.text), zf.text.replace(/\n/g, ' / '));
  // Normal cards keep the centred box.
  const n = textCardBoxFor('Хлеб и молоко', 171, 133, { date: false, layout: false });
  assert.equal(n.top, n.bottom);
});
test('№21: a long text never goes below 16 pt — it ends with «…» after a whole word, no «к…», no split word', () => {
  const long = 'Список на выходные: убраться на балконе, разобрать зимние вещи, отвезти книги в библиотеку, купить лампочки и батарейки, позвонить бабушке, записать детей на плавание и не забыть про подарок Ане';
  for (const [w, h] of [[W - 32, 133 - 88], [W - 32, 190 - 88], [140, 60]]) {
    const f = fitCardText(long, w, h);
    assert.ok(f.fontSize >= TEXT_CARD.min, `${w}×${h}: ${f.fontSize} pt`);
    assert.ok(!f.fits && f.text.endsWith('…'));
    const lineEm = (w * TEXT_CARD.slack) / f.fontSize;
    for (const line of f.text.split('\n')) assert.ok(lineWidth(line) <= lineEm + 1e-9, `line fits: ${line}`);
    const last = f.text.split('\n').pop()!.replace('…', '').split(' ').pop()!;
    assert.ok(Array.from(last).length > 2, `no short word before «…» (${f.text.replace(/\n/g, ' / ')})`);
  }
});
test('№21: a tiny card (Duo closed, 2 lines) never shows a lone «К…»: «ЗАПИСАТЬСЯ…»', () => {
  const f = fitCardText('Записаться к стоматологу на четверг', 103, 33);
  assert.ok(f.fontSize >= TEXT_CARD.floor, `${f.fontSize} pt`);
  assert.ok(!/(^|\n)\S{1,2}…$/.test(f.text), f.text.replace(/\n/g, ' / '));
  assert.ok(f.text.endsWith('…'));
});
test('№21: a short text on a small card goes down to 13 pt to stay whole («Записаться к…» never)', () => {
  const f = fitCardText('Записаться к стоматологу на четверг', 118, 90);
  assert.ok(f.fits, f.text);
  assert.ok(f.fontSize >= TEXT_CARD.floor && f.fontSize < TEXT_CARD.min, `${f.fontSize} pt`);
});
test('№21: to keep «к», «из», «на» with the next word, a text may go 1–2 pt smaller, never below 14', () => {
  for (const [text, h] of [['Записаться к стоматологу на четверг', 190 - 88], ['Забрать пальто из химчистки до пятницы и заодно купить подарок Ане на день рождения', 272 - 88]] as const) {
    const f = fitCardText(text, W - 32, h);
    assert.ok(f.fits && f.fontSize >= TEXT_CARD.glueMin, `${f.fontSize} pt`);
    for (const line of f.text.split('\n').slice(0, -1)) {
      const tail = line.split(' ').pop()!;
      assert.ok(Array.from(tail).length > 2, `«${line}» ends with a short word`);
    }
  }
});
test('№24: Chinese and Japanese wrap by characters, not as one huge word', () => {
  for (const text of ['周末去宜家买书架和台灯', '歯医者の予約を木曜日にする', '整理我的书桌，选好灯光，为新想法腾出空间。']) {
    const f = fitCardText(text, W - 32, sizes.normal - 88);
    assert.ok(f.fits, `${text}: ${f.text}`);
    assert.ok(f.fontSize >= TEXT_CARD.min, `${text}: ${f.fontSize} pt`);
    const lineEm = ((W - 32) * TEXT_CARD.slack) / f.fontSize;
    for (const line of f.text.split('\n')) assert.ok(cjkLineWidth(line) <= lineEm + 1.05, `«${line}» too wide`);
    assert.equal(f.text.replace(/\n/g, ''), text, 'nothing lost or added');
  }
});
test('№24: a closing mark never starts a line, an opening one never ends it', () => {
  const lines = wrapCJK('買う物：牛乳、パン、「卵」。', 4);
  for (const l of lines.slice(1)) assert.ok(!/^[、。」：]/.test(l), `line starts with a mark: ${lines.join('|')}`);
  for (const l of lines.slice(0, -1)) assert.ok(!/「$/.test(l), `line ends with 「: ${lines.join('|')}`);
});
test('№24: short katakana words stay whole (パン, not パ / ン)', () => {
  for (const l of wrapCJK('牛乳とパンを買う', 3.5)) assert.ok(!/^ン/.test(l), l);
  assert.ok(wrapCJK('インテリアのアイデア', 6).includes('インテリア'));
});
test('№24: Latin words inside Chinese stay whole', () => {
  const lines = wrapCJK('给iPhone买充电器', 5);
  assert.ok(lines.some((l) => l.includes('iPhone')), lines.join('|'));
});
test('№24: a long Chinese text ends with «…» at 16 pt', () => {
  const text = '这周要做的事情很多：整理书桌，买新的台灯，给妈妈打电话，预约牙医，准备周五的会议资料，还要去超市买牛奶面包和鸡蛋，晚上记得浇花。';
  const f = fitCardText(text, W - 32, sizes.small - 88);
  assert.equal(f.fits, false);
  assert.equal(f.fontSize, TEXT_CARD.min);
  assert.ok(f.text.endsWith('…'), f.text);
});
test('№24: Korean keeps words whole (it has spaces)', () => {
  const f = fitCardText('치과 예약하고 꽃에 물 주기', W - 32, sizes.normal - 88);
  assert.ok(f.fits);
  for (const w of ['치과', '예약하고']) assert.ok(f.text.split(/\s/).includes(w), f.text);
});
test('№24: a closing mark does not hang past the edge, the character before it moves down', () => {
  const lines = wrapCJK('屋を片付ける。', 6);
  assert.deepEqual(lines, ['屋を片付け', 'る。']);
  const f = fitCardText('週末にIKEAで本棚と照明を買って、部屋を片付ける。', 138.5, 102);
  const lineEm = (138.5 * TEXT_CARD.slack) / f.fontSize;
  assert.ok(f.fits);
  for (const l of f.text.split('\n')) assert.ok(cjkLineWidth(l) <= lineEm, `«${l}» wider than the line`);
});
test('№24: long German words are hyphenated at sensible places, never cut', () => {
  const cases: [string, string[]][] = [
    ['Geburtstagsgeschenk für Oma besorgen', ['Geburtstags-', 'geschenk']],
    ['Weihnachtsgeschenke einpacken', ['Weihnachts-', 'geschenke']],
    ['Donaudampfschifffahrtsgesellschaft', ['Donaudampf-', 'schifffahrts-', 'gesellschaft']],
  ];
  for (const [text, want] of cases) {
    const b = textCardBoxFor(text, 170.5, 190, { date: false, layout: false });
    const f = fitCardText(text, b.width, b.height);
    assert.ok(f.fits && f.fontSize >= TEXT_CARD.min, `${text}: ${f.fontSize} pt`);
    const lines = f.text.split('\n');
    for (const w of want) assert.ok(lines.some((l) => l.startsWith(w) || l === w), `${text}: no line «${w}» in ${JSON.stringify(lines)}`);
    assert.ok(!f.text.includes('…'));
  }
  // Just a little too wide: stays whole, no hyphen.
  const st = fitCardText('Steuererklärung abschicken', 138.5, 102);
  assert.equal(st.text, 'Steuererklärung\nabschicken');
  // Never CH / CK / TZ split, never a part starting with Ь, never one or two letters alone.
  const h = hyphenate('Rechtsschutzversicherungsgesellschaften Записаться', 7);
  for (const part of h.split(' ')) assert.ok(Array.from(part.replace('-', '')).length >= 3, part);
  assert.ok(!/C- H|C- K|T- Z|- Ь/i.test(h), h);
});
done('textFit.test.ts');
