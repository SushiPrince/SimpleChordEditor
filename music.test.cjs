const test = require("node:test");
const assert = require("node:assert/strict");
const {
  encode,
  decode,
  suggest,
  rankKeys,
  diatonic,
  divideBar,
  mapBars,
  events,
  recordedNote,
} = new Function(
  require("node:fs").readFileSync("music.js", "utf8") +
    ";return {encode,decode,suggest,rankKeys,diatonic,divideBar,mapBars,events,recordedNote}",
)();
test("MIDI retains notes, tempo, accompaniment and trailing silence", () => {
  const bytes = encode({
    notes: [
      [0, 72, 8],
      [8, 72, 8],
    ],
    chords: [0, -1, -1],
    bpm: 108,
  });
  const p = decode(bytes.buffer, "test");
  assert.equal(p.bpm, 108);
  assert.equal(p.chords.length, 3);
  assert.deepEqual(
    p.notes.sort(),
    [
      [0, 72, 8],
      [8, 72, 8],
      [0, 48, 16],
      [0, 52, 16],
      [0, 55, 16],
    ].sort(),
  );
});
test("suggestion follows melody across bars", () => {
  const notes = [
    [0, 60, 8],
    [8, 64, 8],
    [16, 67, 8],
    [24, 71, 4],
    [28, 74, 4],
  ];
  assert.equal(suggest(notes, 0, 0), 0);
  assert.equal(suggest(notes, 0, 1, 0), 7);
});
test("reject truncated track", () =>
  assert.throws(() =>
    decode(
      encode({ notes: [[0, 60, 4]], chords: [-1], bpm: 100 }).slice(0, -1)
        .buffer,
    ),
  ));
test("キー候補は長調と短調、移調、入力順に対応する", () => {
  for (let k = 0; k < 12; k++) {
    for (const [melody, mode] of [
      [[60, 64, 67, 65, 62, 71, 60], 0],
      [[60, 63, 67, 68, 65, 62, 60], 12],
    ]) {
      const notes = melody.map((n, i) => [4 * i, n + k, 4]);
      assert.equal(rankKeys(notes.reverse())[0], k + mode);
    }
  }
  assert.deepEqual(diatonic(21), [21, 35, 0, 14, 16, 5, 7]);
  assert.deepEqual(
    rankKeys([
      [0, 60, 4],
      [4, 72, 4],
      [8, 62, 4],
    ]),
    [],
  );
});
test("分割、結合、混在した小節の再生と MIDI", () => {
  assert.deepEqual(divideBar([0, 7], 4), [0, 0, 7, 7]);
  assert.deepEqual(divideBar([0, 5, 7, 21], 2), [0, 7]);
  assert.equal(divideBar([0, 7], 1), 0);
  const p = { notes: [], bpm: 100, chords: [0, [5, 7], [21, -1, 7, 0]] };
  const expected = [
    [0, 48, 16],
    [16, 53, 8],
    [24, 55, 8],
    [32, 57, 4],
    [40, 55, 4],
    [44, 48, 4],
  ];
  assert.deepEqual(
    events(p)
      .filter((_, i) => i % 3 === 0)
      .map((a) => a.slice(0, 3)),
    expected,
  );
  const loaded = decode(encode(p).buffer, "test");
  assert.equal(loaded.chords.length, 3);
  assert.deepEqual(
    loaded.notes,
    events(p).map((a) => a.slice(0, 3)),
  );
});
test("前半と後半のメロディから別々に提案", () => {
  const notes = [
    [0, 60, 4],
    [4, 64, 4],
    [8, 67, 4],
    [12, 71, 2],
    [14, 74, 2],
  ];
  assert.deepEqual(
    mapBars([[-1, -1]], (_, t, d) => suggest(notes, 0, t / 16, null, d)),
    [[0, 7]],
  );
});

test("録音開始位置、テンポ、入力遅延を考慮して打鍵と離鍵を補正", () => {
  const settings = { origin: 16, end: 32, unitMs: 125, grid: 1, offset: 80 };
  assert.deepEqual(recordedNote(60, 80, 580, settings), [16, 60, 4]);
  assert.deepEqual(
    recordedNote(61, 80, 580, { ...settings, offset: 0 }),
    [17, 61, 4],
  );
  assert.deepEqual(recordedNote(62, 20, 40, settings), [16, 62, 1]);
  assert.deepEqual(
    recordedNote(63, 1999, 3200, { ...settings, grid: 2 }),
    [30, 63, 2],
  );
});
test("同時録音した和音と長さを MIDI に書き出す", () => {
  const settings = { origin: 0, end: 16, unitMs: 100, grid: 2, offset: 0 };
  const notes = [60, 64, 67].map((n, i) =>
    recordedNote(n, 177, 600 + i * 200, settings),
  );
  const project = { notes, chords: [-1], bpm: 150 };
  assert.deepEqual(decode(encode(project).buffer, "take").notes, [
    [2, 60, 4],
    [2, 64, 6],
    [2, 67, 8],
  ]);
});
