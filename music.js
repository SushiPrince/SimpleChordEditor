const names = "C C# D D# E F F# G G# A A# B".split(" ");
const intervals = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
];
const scale = [0, 2, 4, 5, 7, 9, 11];
const degrees = [0, 14, 16, 5, 7, 21, 35];
const labelOf = (c) =>
  c === -1 ? "休み" : names[c % 12] + ["", "m", "dim"][Math.floor(c / 12)];
const tones = (c) =>
  c === -1 ? [] : intervals[Math.floor(c / 12)].map((x) => 48 + (c % 12) + x);
// Keys 0–11 retain the original project format. 12–23 are natural minors.
const keyName = (k) => names[k % 12] + (k < 12 ? " メジャー" : " マイナー");
const relativeMajor = (k) => (k < 12 ? k : (k + 3) % 12);
const inKey = (n, k) => scale.includes((n - relativeMajor(k) + 12) % 12);
function diatonic(k) {
  const chords = degrees.map(
    (c) => c - (c % 12) + ((c + relativeMajor(k)) % 12),
  );
  return k < 12 ? chords : chords.slice(5).concat(chords.slice(0, 5));
}
function rankKeys(notes) {
  const pitches = Array(12).fill(0);
  let end = 0;
  for (const [t, n, d] of notes) {
    pitches[n % 12] += d * (t % 4 === 0 ? 1.25 : 1);
    end = Math.max(end, t + d);
  }
  if (pitches.filter(Boolean).length < 3) return [];
  const endings = new Set(
    notes.filter(([t, n, d]) => t + d === end).map((a) => a[1] % 12),
  );
  const weight = pitches.reduce((a, b) => a + b, 0);
  const scores = Array.from({ length: 24 }, (_, k) => {
    const root = k % 12;
    const fit = pitches.reduce((sum, w, n) => sum + (inKey(n, k) ? w : 0), 0);
    const triad = tones(diatonic(k)[0]).reduce(
      (sum, n) => sum + pitches[n % 12],
      0,
    );
    return (
      (fit + 0.22 * triad + 0.18 * pitches[root]) / weight +
      (endings.has(root) ? 0.16 : 0)
    );
  });
  return scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
}
// Single chords keep the original numeric JSON representation.
const slots = (bar) => (Array.isArray(bar) ? bar : [bar]);
const pack = (values) => (values.length === 1 ? values[0] : values);
function divideBar(bar, count) {
  const old = slots(bar);
  return pack(
    Array.from(
      { length: count },
      (_, j) => old[Math.floor((j * old.length) / count)],
    ),
  );
}
function mapBars(bars, fn) {
  let index = 0;
  return bars.map((bar, i) => {
    const values = slots(bar),
      duration = 16 / values.length;
    return pack(
      values.map((c, j) => fn(c, 16 * i + j * duration, duration, index++)),
    );
  });
}
function suggest(notes, k, i, previous, duration = 16) {
  const candidates = diatonic(k);
  const score = (c) => {
    let total = c === candidates[0] ? 0.3 : 0;
    const pcs = tones(c).map((n) => n % 12);
    for (const [t, n, d] of notes) {
      const length = Math.min(t + d, i * 16 + duration) - Math.max(t, i * 16);
      if (length > 0)
        total +=
          length * (pcs.includes(n % 12) ? 1 : 0) * (t % 4 === 0 ? 1.5 : 1);
    }
    return total - (previous === c ? 0.6 : 0);
  };
  return candidates.sort((a, b) => score(b) - score(a))[0];
}
function events(p) {
  return [
    ...p.notes.map((n) => [...n, 0]),
    ...p.chords.flatMap((bar, i) => {
      const values = slots(bar),
        d = 16 / values.length;
      return values.flatMap((c, j) =>
        tones(c).map((n) => [16 * i + j * d, n, d, 1]),
      );
    }),
  ];
}
function encode(p) {
  const bytes = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  function delta(n) {
    const a = [n & 127];
    while ((n >>= 7)) a.unshift(128 | (n & 127));
    return a;
  }
  const data = [0, 255, 81, 3, ...bytes(Math.round(60000000 / p.bpm)).slice(1)];
  const list = events(p).flatMap(([t, n, d, ch]) => [
    [t, 144 + ch, n, ch ? 60 : 92],
    [t + d, 128 + ch, n, 0],
  ]);
  let last = 0;
  for (const [t, ...event] of list.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    data.push(...delta((t - last) * 120), ...event);
    last = t;
  }
  data.push(...delta((16 * p.chords.length - last) * 120), 255, 47, 0);
  return new Uint8Array([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    224,
    77,
    84,
    114,
    107,
    ...bytes(data.length),
    ...data,
  ]);
}
function decode(buffer, title) {
  const view = new DataView(buffer);
  let pos = 0,
    bpm = 0,
    end = 0;
  const byte = () => view.getUint8(pos++);
  function read(n) {
    let v = 0;
    while (n--) v = v * 256 + byte();
    return v;
  }
  function delta() {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const b = byte();
      v = v * 128 + (b & 127);
      if (b < 128) return v;
    }
    throw Error();
  }
  if (read(4) !== 0x4d546864 || read(4) !== 6 || read(2) > 1) throw Error();
  const tracks = read(2),
    ppq = read(2),
    notes = [];
  if (!ppq || ppq >= 32768) throw Error();
  for (let i = 0; i < tracks; i++) {
    if (read(4) !== 0x4d54726b) throw Error();
    const limit = read(4) + pos,
      active = new Map();
    if (limit > buffer.byteLength) throw Error();
    let ticks = 0,
      status;
    while (pos < limit) {
      ticks += delta();
      const t = Math.round((ticks * 4) / ppq);
      end = Math.max(end, t);
      if (end > 1024) throw Error("64小節以内の曲を選んでください。");
      let b = byte();
      if (b >= 128) status = b;
      else {
        if (!status || status >= 240) throw Error();
        pos--;
      }
      if (status === 255) {
        const type = byte(),
          size = delta();
        if (type === 81 && size === 3 && !bpm)
          bpm = Math.round(60000000 / read(3));
        else pos += size;
      } else if (status === 240 || status === 247) {
        const size = delta();
        pos += size;
      } else {
        const kind = status >> 4,
          ch = status & 15,
          n = byte(),
          vel = [12, 13].includes(kind) ? 0 : byte(),
          id = ch * 128 + n;
        if (kind === 9 && vel) active.set(id, t);
        else if ((kind === 8 || kind === 9) && active.has(id)) {
          const start = active.get(id);
          notes.push([start, n, Math.max(1, t - start)]);
          active.delete(id);
        }
      }
    }
    if (pos !== limit) throw Error();
  }
  if (!notes.length) throw Error("音符が見つかりません。");
  return {
    title,
    bpm: bpm || 120,
    key: 0,
    notes,
    chords: Array(
      Math.ceil(Math.max(end, ...notes.map(([t, n, d]) => t + d)) / 16),
    ).fill(-1),
  };
}

// Positions and durations use the same sixteenth-note units as the roll.
function recordedNote(pitch, down, up, take) {
  const { origin, end, unitMs, grid, offset } = take;
  const snapTime = (ms) =>
    Math.round((origin + (ms - offset) / unitMs) / grid) * grid;
  const start = Math.max(origin, Math.min(end - grid, snapTime(down)));
  const finish = Math.min(end, Math.max(start + grid, snapTime(up)));
  return [start, pitch, finish - start];
}
