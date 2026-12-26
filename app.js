const paths = {
  add: "M12 4v16M4 12h16",
  folder: "M2 6h8l2 3h10l-2 11H2zM2 7V4h8l2 2h8v3",
  save: "M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8",
  download: "M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.2",
  pen: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  undo: "M9 5 3 11l6 6M4 11h10q7 0 7 8",
  redo: "M15 5l6 6-6 6m5-6H10q-7 0-7 8",
  loop: "M3 11V9q0-3 3-3h14l-3-3m3 3-3 3M21 13v2q0 3-3 3H4l3 3m-3-3 3-3",
  back: "M5 5v14M19 5 8 12l11 7z",
  play: "M6 4v16l14-8z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  layers: "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  stars: "M9 5Q9 13 1 14Q9 15 9 22Q10 15 17 14Q10 13 9 5M18 2v8m-4-4h8",
  piano: "M2 4h20v16H2zM7 4v9h2V4M15 4v9h2V4M8 13v7m8-7v7",
  erase: "M3 14 14 3l7 7-10 11H9zM8 9l7 7m-5 5h11",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  down: "M6 9l6 6 6-6",
};
const icon = (id) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="' +
  paths[id] +
  '"/></svg>';
document
  .querySelectorAll("[data-i]")
  .forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.i)));
const $ = (id) => document.getElementById(id);
const pitch = (n) => names[n % 12] + (Math.floor(n / 12) - 1);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const pad = (n) => String(n).padStart(2, "0");
let p = {
  title: "朝の散歩",
  key: 0,
  bpm: 108,
  chords: [0, 7, 21, 5],
  notes: [
    [0, 64, 4],
    [4, 67, 2],
    [6, 69, 2],
    [8, 67, 4],
    [12, 64, 4],
    [16, 62, 4],
    [20, 67, 4],
    [24, 71, 2],
    [26, 69, 2],
    [28, 67, 4],
    [32, 69, 4],
    [36, 72, 4],
    [40, 71, 2],
    [42, 69, 2],
    [44, 64, 4],
    [48, 65, 4],
    [52, 69, 2],
    [54, 67, 2],
    [56, 65, 4],
    [60, 60, 4],
  ],
};
const past = [],
  future = [];
function rememberProject() {
  past.push(structuredClone(p));
  if (past.length > 80) past.shift();
  future.length = 0;
}
function before() {
  stopPlay();
  rememberProject();
}
function change(fn) {
  before();
  fn();
  render();
}
function restore(from, to) {
  if (!from.length) return;
  stopPlay();
  to.push(p);
  p = from.pop();
  render();
}
undo.onclick = () => restore(past, future);
redo.onclick = () => restore(future, past);
function fresh() {
  change(
    () =>
      (p = {
        title: "新しい曲",
        key: 0,
        bpm: 108,
        chords: Array(4).fill(-1),
        notes: [],
      }),
  );
}
function resize(dir) {
  const count = p.chords.length + dir;
  if (count < 1 || count > 64) return;
  if (
    dir < 0 &&
    p.notes.some(([t, n, d]) => t + d > 16 * count) &&
    !confirm("最後の小節の音も削除しますか？")
  )
    return;
  change(() => {
    if (dir > 0) p.chords.push(-1);
    else {
      p.chords.pop();
      p.notes = p.notes.filter((a) => a[0] < count * 16);
      p.notes.forEach((a) => (a[2] = Math.min(a[2], count * 16 - a[0])));
    }
  });
}
function clearNotes() {
  if (confirm("メロディをすべて消しますか？")) change(() => (p.notes = []));
}
for (let i = 0; i < 24; i++) keyPick.add(new Option(keyName(i), i));
keyPick.onchange = () => change(() => (p.key = +keyPick.value));
tempo.onchange = () =>
  change(() => (p.bpm = clamp(Math.round(+tempo.value), 40, 240)));
titleInput.oninput = () =>
  (titleInput.style.width =
    Math.max(
      3,
      [...titleInput.value].reduce(
        (n, c) => n + (c.charCodeAt(0) > 255 ? 1 : 0.6),
        0,
      ) + 0.3,
    ) + "em");
titleInput.onchange = () =>
  change(() => (p.title = titleInput.value.trim() || "無題"));
function popup(title, body) {
  choice.innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    '<br><button onclick="choice.close()">閉じる</button>';
  choice.showModal();
}
function setCount(i, count) {
  const bar = p.chords[i];
  if (slots(bar).length !== count)
    change(() => (p.chords[i] = divideBar(bar, count)));
}
function choose(i, j) {
  const values = slots(p.chords[i]);
  const beat = 1 + (j * 4) / values.length;
  popup(
    `${i + 1} 小節目・${beat} 拍目から`,
    `
 キーに合うコードを選んで試しましょう。
 <p>${diatonic(p.key)
   .map(
     (c) =>
       `<button data-chord="${c}" class="${values[j] === c ? "green" : ""}">${labelOf(c)}</button>`,
   )
   .join("")}</p>
 <select id="other">${Array.from({ length: 36 }, (_, c) => `<option value="${c}">${labelOf(c)}</option>`).join("")}</select>
 <button id="custom">指定する</button><button data-chord="-1">休み</button>`,
  );
  function assign(c) {
    choice.close();
    change(() => {
      const next = values.slice();
      next[j] = c;
      p.chords[i] = pack(next);
    });
    tones(c).forEach((n) => sound(n, 0.75, chordLevel, 1));
  }
  $("other").value = Math.max(0, values[j]);
  $("custom").onclick = () => assign(+$("other").value);
  choice
    .querySelectorAll("[data-chord]")
    .forEach((el) => (el.onclick = () => assign(+el.dataset.chord)));
}
function recommend() {
  const original = cursor;
  stopPlay(false);
  const ranked = rankKeys(p.notes).slice(0, 3);
  popup(
    "おすすめのコード進行",
    "<p>" +
      (ranked.length
        ? "音の長さ・拍・曲の最後の音から推定しました。候補を聴き比べてみましょう。"
        : "異なる音名を3つ以上使うとキーを推定できます。今は選択中のキーで提案します。") +
      "</p>" +
      '<label>キー<select id="candidate"></select></label><p></p><label>進行<select id="pattern"></select></label><p id="sequence"></p><button id="listen">メロディ付き試聴</button><button id="listenChords">コードのみ試聴</button><br><button class="green" id="apply">キーと進行を反映</button>',
  );
  const candidate = $("candidate"),
    pattern = $("pattern"),
    listen = $("listen");
  for (const k of new Set([...ranked, p.key])) {
    const rank = ranked.indexOf(k);
    candidate.add(
      new Option(
        (rank >= 0 ? "候補" + (rank + 1) + "　" : "") +
          keyName(k) +
          (k === p.key ? "（現在）" : ""),
        k,
      ),
    );
  }
  function resetPreview() {
    stopPlay();
    cursor = original;
    position();
  }
  choice.onclose = () => {
    choice.onclose = null;
    resetPreview();
  };
  let draft;
  function update() {
    resetPreview();
    const key = +candidate.value,
      chords = diatonic(key);
    const presets =
      key < 12
        ? [
            [0, 4, 5, 3],
            [3, 4, 2, 5],
            [5, 3, 0, 4],
          ]
        : [
            [2, 6, 0, 5],
            [0, 5, 2, 6],
            [5, 6, 4, 0],
          ];
    let last;
    const template = presets[pattern.selectedIndex - (p.notes.length ? 1 : 0)];
    draft = {
      ...p,
      key,
      chords: mapBars(p.chords, (_, start, duration, i) =>
        template
          ? chords[template[i % 4]]
          : (last = suggest(p.notes, key, start / 16, last, duration)),
      ),
    };
    $("sequence").textContent = draft.chords
      .map((bar) => slots(bar).map(labelOf).join(" → "))
      .join(" ｜ ");
  }
  function refresh() {
    pattern.replaceChildren();
    if (p.notes.length) pattern.add(new Option("メロディ重視"));
    for (const mood of ["明るい", "切ない", "穏やか"])
      pattern.add(new Option(mood));
    update();
  }
  candidate.onchange = pattern.onchange = update;
  function preview(button, project) {
    if (button === previewButton) return resetPreview();
    stopPlay();
    previewButton = button;
    button.dataset.label = button.textContent;
    button.textContent = "試聴を停止";
    start(project, true);
  }
  listen.before(document.querySelector("main .mix").cloneNode(true));
  syncMix();
  listen.disabled = !p.notes.length;
  listen.onclick = () => preview(listen, draft);
  const chordsOnly = $("listenChords");
  chordsOnly.onclick = () => preview(chordsOnly, { ...draft, notes: [] });
  $("apply").onclick = () => {
    choice.onclose = null;
    choice.close();
    change(() => {
      p.key = draft.key;
      p.chords = draft.chords;
    });
  };
  refresh();
}
const colors = [
  ["#cff1e5", "#116e59"],
  ["#dbe8ff", "#345d9e"],
  ["#ece1fc", "#7450a1"],
  ["#ffebce", "#995a21"],
];
const lengthOf = () => 16 * p.chords.length;
const step = () => +grid.value;
function render() {
  takeStatus.textContent = "演奏のみ";
  syncMix();
  undo.disabled = !past.length;
  redo.disabled = !future.length;
  titleInput.value = p.title;
  titleInput.oninput();
  tempo.value = p.bpm;
  keyPick.value = p.key;
  bars.textContent = p.chords.length + " 小節";
  chords.innerHTML = ruler.innerHTML = "";
  p.chords.forEach((c, i) => {
    const [bg, ink] = colors[i % 4];
    const wave = Array.from({ length: 24 }, (_, j) => {
      const h =
        3 +
        33 *
          Math.sin((j / 23) * Math.PI) *
          (0.55 + 0.45 * Math.sin(j * 1.57 + i + j * j * 0.04));
      return (
        '<rect x="' +
        j * 4 +
        '" y="' +
        (20 - h / 2) +
        '" width="2.6" height="' +
        h +
        '" rx="1.3"/>'
      );
    }).join("");
    const values = slots(c);
    chords.insertAdjacentHTML(
      "beforeend",
      `
    <div class="measure" style="--bg:${bg};--ink:${ink}">
    <div class="measure-head"><strong>${pad(i + 1)}</strong><span class="push"></span>コード数
    ${[1, 2, 4].map((count) => `<button aria-label="${i + 1}小節目を${count}コードにする" aria-pressed="${values.length === count}" onclick="setCount(${i},${count})">${count}</button>`).join("")}</div>
    <div class="parts count${values.length}">
    ${values
      .map(
        (ch, j) => `<button class="card" onclick="choose(${i},${j})">
    ${values.length === 1 ? `<svg class="wave" fill="currentColor" viewBox="0 0 96 40">${wave}</svg>` : `<em>${1 + (j * 4) / values.length}拍目</em>`}
    <b>${labelOf(ch)}</b></button>`,
      )
      .join("")}</div></div>`,
    );
    ruler.insertAdjacentHTML(
      "beforeend",
      '<button onclick="seek(' + 16 * i + ')">' + (i + 1) + "</button>",
    );
  });
  sheet.style.minWidth = 70 + Math.max(576, (lengthOf() / step()) * 18) + "px";
  roll.style.backgroundSize = [16, 4, step()]
    .map((n) => (100 * n) / lengthOf() + "% 100%")
    .join(",");
  keys.innerHTML = roll.innerHTML = "";
  for (let n = 127; n >= 0; n--) {
    keys.insertAdjacentHTML(
      "beforeend",
      '<button class="' +
        (names[n % 12].includes("#") ? "black" : "") +
        '" onclick="sound(' +
        n +
        ',.4)">' +
        pitch(n) +
        "</button>",
    );
    roll.insertAdjacentHTML(
      "beforeend",
      '<div class="lane ' + (inKey(n, p.key) ? "" : "off") + '"></div>',
    );
  }
  paint();
  position();
}
function paint() {
  roll.querySelectorAll(".note").forEach((el) => el.remove());
  p.notes.forEach(([t, n, d], i) => {
    const el = document.createElement("div");
    el.className = "note";
    el.dataset.index = i;
    el.style.cssText =
      "left:" +
      (100 * t) / lengthOf() +
      "%;width:calc(" +
      (100 * d) / lengthOf() +
      "% - 2px);top:" +
      ((127 - n) * 26 + 1) +
      "px";
    el.textContent = pitch(n);
    roll.append(el);
  });
}
grid.onchange = render;
function tool(remove) {
  erase.classList.toggle("active", remove);
  draw.classList.toggle("active", !remove);
}
draw.onclick = () => tool(false);
erase.onclick = () => tool(true);
roll.oncontextmenu = (e) => e.preventDefault();
roll.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  if (e.pointerType === "touch" && e.target === roll) {
    const x = e.clientX,
      y = e.clientY;
    roll.onpointerup = (ev) => {
      roll.onpointerup = null;
      if (
        Math.hypot(ev.clientX - x, ev.clientY - y) < 8 &&
        !erase.classList.contains("active")
      ) {
        const rect = roll.getBoundingClientRect(),
          n = 127 - Math.floor((y - rect.top) / 26);
        change(() =>
          p.notes.push([
            Math.floor(((x - rect.left) * lengthOf()) / rect.width / step()) *
              step(),
            n,
            step(),
          ]),
        );
        sound(n, 0.2);
      }
    };
    roll.onpointercancel = () => (roll.onpointerup = null);
    return;
  }
  const rect = roll.getBoundingClientRect(),
    unit = rect.width / lengthOf();
  const y = (ev) =>
    clamp(127 - Math.floor((ev.clientY - rect.top) / 26), 0, 127);
  const idx = e.target.dataset.index;
  if (e.button === 2 || erase.classList.contains("active")) {
    if (idx !== undefined) change(() => p.notes.splice(+idx, 1));
    return;
  }
  before();
  const isNew = idx === undefined;
  const note = isNew
    ? [
        Math.floor((e.clientX - rect.left) / unit / step()) * step(),
        y(e),
        step(),
      ]
    : p.notes[idx];
  if (isNew) p.notes.push(note);
  const [t, n, d] = note;
  const stretch =
    isNew || e.target.getBoundingClientRect().right - e.clientX < 9;
  sound(n, 0.22);
  paint();
  roll.setPointerCapture(e.pointerId);
  roll.onpointermove = (ev) => {
    const dx = Math.round((ev.clientX - e.clientX) / unit / step()) * step();
    if (stretch) note[2] = clamp(d + dx, 1, lengthOf() - t);
    else {
      note[0] = clamp(t + dx, 0, lengthOf() - d);
      if (note[1] !== y(ev)) sound((note[1] = y(ev)), 0.2);
    }
    paint();
  };
  roll.onlostpointercapture = () => {
    roll.onpointermove = null;
    undo.disabled = false;
    redo.disabled = true;
  };
};
let ctx,
  master,
  voices = new Set(),
  outputPort,
  inputPort,
  previewButton = null,
  playing = false,
  cursor = 0,
  timer;
// Each part has a shared gain so adjustments also affect sustained notes.
const chordLevel = 0.072;
const partGains = [];
function syncMix() {
  const levels = p.mix ?? [100, 100];
  document.querySelectorAll(".mix input").forEach((slider) => {
    const value = levels[slider.dataset.part];
    slider.value = value;
    slider.nextElementSibling.textContent = value + "%";
    slider.setAttribute("aria-valuetext", value + "%");
  });
  partGains.forEach((node, i) => {
    node.gain.setTargetAtTime(levels[i] / 100, ctx.currentTime, 0.005);
  });
}
document.addEventListener("input", ({ target }) => {
  if (!target.matches(".mix input")) return;
  p.mix ??= [100, 100];
  p.mix[target.dataset.part] = Number(target.value);
  syncMix();
});
function ensureAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    for (const value of p.mix ?? [100, 100]) {
      const node = ctx.createGain();
      node.gain.value = value / 100;
      node.connect(master);
      partGains.push(node);
    }
  }
  ctx.resume();
  master.gain.value = vol.value / 100;
}
function sound(n, duration, level = 0.12, part = 0) {
  ensureAudio();
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = "triangle";
  o.frequency.value = 440 * 2 ** ((n - 69) / 12);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.01);
  // Sustain until note-off, with a shorter tail for fast passages.
  const end = t + duration;
  const release = Math.min(0.18, duration * 0.45);
  g.gain.linearRampToValueAtTime(level * 0.72, t + Math.min(0.1, duration * 0.5));
  g.gain.setValueAtTime(level * 0.72, end);
  g.gain.exponentialRampToValueAtTime(0.0001, end + release);
  o.connect(g).connect(partGains[part]);
  o.start();
  o.stop(end + release + 0.01);
  voices.add(o);
  o.onended = () => voices.delete(o);
  if (outputPort) {
    outputPort.send([144, n, 88]);
    outputPort.send([128, n, 0], performance.now() + duration * 1000);
  }
}
vol.oninput = () => {
  if (master) master.gain.value = vol.value / 100;
};
function position() {
  if (take && take.started) updateRecording();
  line.style.left = "calc(70px + (100% - 70px) * " + cursor / lengthOf() + ")";
  clock.textContent =
    pad(1 + Math.floor(cursor / 16)) +
    " : " +
    pad(1 + Math.floor((cursor % 16) / 4));
  const state = playing ? "pause" : "play";
  if (play.dataset.state !== state) {
    audition.textContent = playing ? "Ⅱ 休止" : "▶ 再生";
    play.dataset.state = state;
    play.innerHTML = icon(state);
    play.setAttribute("aria-label", playing ? "一時停止" : "再生");
  }
}
function stopPlay(reset = true) {
  clearTimeout(timer);
  if (take) finishTake();
  if (previewButton) {
    previewButton.textContent = previewButton.dataset.label;
    previewButton = null;
  }
  playing = false;
  if (reset) cursor = 0;
  voices.forEach((o) => o.stop());
  if (outputPort) {
    outputPort.clear();
    outputPort.send([176, 123, 0]);
  }
  position();
}
function seek(t) {
  const resume = playing;
  stopPlay();
  cursor = t;
  position();
  if (resume) start();
}
function start(project = p, preview = false, epoch = performance.now()) {
  playing = true;
  const list = events(project),
    duration = 15 / p.bpm;
  let next = epoch,
    first = true;
  function tick() {
    position();
    if (take && metro.checked && cursor % 4 === 0) clickBeat(cursor % 16 === 0);
    for (const [t, n, d, ch] of list)
      if (t === cursor || (first && t < cursor && t + d > cursor))
        sound(n, (t + d - cursor) * duration, ch ? chordLevel : 0.14, ch);
    first = false;
    next += 1000 * duration;
    timer = setTimeout(
      () => {
        if (++cursor >= lengthOf()) {
          if (take || preview || !loop.classList.contains("active"))
            return stopPlay();
          cursor = 0;
        }
        tick();
      },
      Math.max(0, next - performance.now()),
    );
  }
  tick();
}
play.onclick = () => (playing ? stopPlay(false) : start());
loop.onclick = () => loop.classList.toggle("active");
document.onkeydown = (e) => {
  if (take) {
    if (e.code === "Space" || e.code === "Escape") {
      e.preventDefault();
      if (!e.repeat) stopPlay();
    }
    return;
  }
  if (
    document.querySelector("dialog[open]") ||
    ["INPUT", "SELECT"].includes(e.target.tagName)
  )
    return;
  if (e.target.closest("#studio") && e.target.tagName === "BUTTON") return;
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) play.click();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    e.preventDefault();
    (e.shiftKey ? redo : undo).click();
  }
};
function download(data, ext, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = p.title + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function save() {
  download(JSON.stringify(p), ".json", "application/json");
}
function exportMidi() {
  download(encode(p), ".mid", "audio/midi");
  midi.close();
}
const valid = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
fileInput.onchange = async () => {
  const f = fileInput.files[0];
  if (!f) return;
  fileInput.value = "";
  try {
    if (f.size > 5000000) throw Error();
    const project = /\.json$/i.test(f.name)
      ? JSON.parse(await f.text())
      : decode(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, ""));
    const { key, title, bpm, chords, notes } = project;
    if (
      typeof title !== "string" ||
      (project.mix !== undefined &&
        (!Array.isArray(project.mix) ||
          project.mix.length !== 2 ||
          !project.mix.every((value) => valid(value, 0, 150)))) ||
      !valid(key, 0, 23) ||
      !valid(bpm, 40, 240) ||
      !Array.isArray(chords) ||
      !valid(chords.length, 1, 64) ||
      !chords.every(
        (bar) =>
          [1, 2, 4].includes(slots(bar).length) &&
          slots(bar).every((c) => valid(c, -1, 35)),
      ) ||
      !Array.isArray(notes) ||
      notes.length > 10000 ||
      !notes.every(
        (a) =>
          Array.isArray(a) &&
          a.length === 3 &&
          valid(a[0], 0, chords.length * 16 - 1) &&
          valid(a[1], 0, 127) &&
          valid(a[2], 1, chords.length * 16 - a[0]),
      )
    )
      throw Error();
    change(() => (p = project));
    midi.close();
    $("scroll").scrollTop =
      (127 - Math.min(127, Math.max(73, ...notes.map((a) => a[1] + 1)))) * 26;
  } catch (e) {
    alert(
      e.message.includes("。")
        ? e.message
        : "読み込めません。形式、テンポ、曲の長さを確認してください。",
    );
  }
};
async function connect() {
  try {
    const access = await navigator.requestMIDIAccess();
    devices.replaceChildren();
    for (const [ports, label] of [
      [access.inputs, "入力"],
      [access.outputs, "出力"],
    ]) {
      const s = document.createElement("select");
      s.add(new Option(label + " なし", ""));
      ports.forEach((port) => s.add(new Option(port.name, port.id)));
      s.value = (ports === access.inputs ? inputPort : outputPort)?.id || "";
      s.onchange = () => {
        stopPlay();
        if (ports === access.outputs) {
          outputPort = ports.get(s.value);
          return;
        }
        if (inputPort) inputPort.onmidimessage = null;
        inputPort = ports.get(s.value);
        if (inputPort)
          inputPort.onmidimessage = ({ data: [status, n, v] }) => {
            if (status >> 4 !== 9 || !v) return;
            if (take) return;
            if (playing) return sound(n, 0.3);
            const t = cursor;
            change(() =>
              p.notes.push([t, n, Math.min(step(), lengthOf() - t)]),
            );
            cursor = (t + step()) % lengthOf();
            position();
            sound(n, 0.3);
          };
      };
      devices.append(s);
    }
  } catch {
    devices.textContent =
      "MIDI にアクセスできません。対応ブラウザで接続許可を確認してください。";
  }
}

// The live keyboard has independent voices so backing playback can start
// and stop without retriggering a held key.
const held = new Map();
const compactKeys = matchMedia("(max-width:760px)");
let octaveNumber = 4,
  take = null;
function buildKeyboard() {
  releaseAll();
  const whiteCount = compactKeys.matches ? 8 : 15;
  keyboard.replaceChildren();
  octave.textContent = "C" + octaveNumber;
  lower.disabled = octaveNumber === 0;
  higher.disabled = octaveNumber === 7;
  let white = 0;
  for (let n = 12 * (octaveNumber + 1); white < whiteCount; n++) {
    const key = document.createElement("button");
    key.dataset.note = n;
    key.setAttribute("aria-label", pitch(n));
    if (names[n % 12].includes("#")) {
      key.className = "sharp";
      key.style.left = (100 * white) / whiteCount + "%";
    } else {
      key.textContent = pitch(n);
      white++;
    }
    keyboard.append(key);
  }
}
lower.onclick = () => {
  octaveNumber--;
  buildKeyboard();
};
higher.onclick = () => {
  octaveNumber++;
  buildKeyboard();
};
compactKeys.onchange = buildKeyboard;
keyboard.oncontextmenu = (e) => e.preventDefault();
function pressKey(key, id) {
  if (held.has(id)) return;
  ensureAudio();
  const n = Number(key.dataset.note);
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.008);
  osc.connect(gain).connect(partGains[0]);
  osc.start();
  const voice = { key, n, osc, gain };
  held.set(id, voice);
  key.classList.add("pressed");
  if (take?.started) beginNote(voice);
}
function releaseKey(id) {
  const v = held.get(id);
  if (!v) return;
  held.delete(id);
  if (![...held.values()].some((other) => other.key === v.key))
    v.key.classList.remove("pressed");
  const now = ctx.currentTime;
  v.gain.gain.cancelScheduledValues(now);
  v.gain.gain.setTargetAtTime(0, now, 0.012);
  v.osc.stop(now + 0.08);
  if (v.el) {
    const note = drawLive(v);
    take.notes.push(note);
  }
}
function releaseAll() {
  for (const id of held.keys()) releaseKey(id);
}
keyboard.onpointerdown = (e) => {
  if (e.button !== 0 || !e.target.dataset.note) return;
  e.preventDefault();
  e.target.setPointerCapture(e.pointerId);
  pressKey(e.target, e.pointerId);
};
keyboard.onpointerup =
  keyboard.onpointercancel =
  keyboard.onlostpointercapture =
    (e) => releaseKey(e.pointerId);
keyboard.onkeydown = (e) => {
  if (e.code !== "Space" && e.code !== "Enter") return;
  e.preventDefault();
  e.stopPropagation();
  if (!e.repeat) pressKey(e.target, e.code);
};
keyboard.onkeyup = (e) => releaseKey(e.code);
keyboard.onfocusout = () => {
  releaseKey("Space");
  releaseKey("Enter");
};
function clickBeat(accent) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.frequency.value = accent ? 1350 : 900;
  g.gain.setValueAtTime(0.13, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
  o.connect(g).connect(master);
  o.start();
  o.stop(ctx.currentTime + 0.07);
}
function beginNote(v) {
  if (take.notes.length + p.notes.length + held.size > 10000) return;
  v.down = performance.now() - take.epoch;
  v.el = document.createElement("div");
  v.el.className = "note live";
  v.el.textContent = pitch(v.n);
  roll.append(v.el);
  drawLive(v);
  const top = (127 - v.n) * 26;
  const pane = $("scroll");
  if (top < pane.scrollTop || top + 60 > pane.scrollTop + pane.clientHeight)
    pane.scrollTop = top - pane.clientHeight / 2;
}
function drawLive(v) {
  const note = recordedNote(v.n, v.down, performance.now() - take.epoch, take);
  const [t, n, d] = note;
  v.el.style.cssText = `top:${(127 - n) * 26 + 1}px;left:${(100 * t) / take.end}%;width:calc(${(100 * d) / take.end}% - 2px)`;
  return note;
}
function updateRecording() {
  for (const v of held.values()) if (v.el) drawLive(v);
  if (cursor % 4 === 0 || cursor === take.origin)
    takeStatus.textContent =
      "録音中 " +
      (1 + Math.floor(cursor / 16)) +
      "・" +
      (1 + Math.floor((cursor % 16) / 4));
  const pane = $("scroll"),
    x = (cursor * roll.clientWidth) / take.end;
  if (x < pane.scrollLeft || x > pane.scrollLeft + pane.clientWidth - 100)
    pane.scrollLeft = x;
}
const lockedDuringTake = document.querySelectorAll(
  "header, #hero, #transport, .heading, #chords, .toolbar, #scroll, #leadIn, #latency, #snap, #audition, #rewind",
);
function recordingMode(active) {
  for (const el of lockedDuringTake) el.inert = active;
  audition.hidden = rewind.hidden = active;
  record.setAttribute("aria-pressed", active);
  record.textContent = active ? "■ 停止" : "● 録音";
}
function startTake() {
  stopPlay(false);
  ensureAudio();
  const grid = +snap.value,
    unitMs = 15000 / p.bpm;
  const count = leadIn.checked ? 4 : 0;
  const origin = Math.floor(cursor / grid) * grid;
  take = {
    grid,
    unitMs,
    origin,
    end: lengthOf(),
    offset: clamp(+latency.value, -300, 300),
    notes: [],
    epoch: performance.now() + count * 4 * unitMs,
  };
  latency.value = take.offset;
  recordingMode(true);
  cursor = origin;
  position();
  function countDown(left) {
    if (left === 0) {
      take.started = true;
      for (const v of held.values()) beginNote(v);
      start(p, false, take.epoch);
      return;
    }
    takeStatus.textContent = "あと " + left + " 拍";
    clickBeat(left === 4);
    timer = setTimeout(
      () => countDown(left - 1),
      Math.max(0, take.epoch - (left - 1) * 4 * unitMs - performance.now()),
    );
  }
  countDown(count);
}
function finishTake() {
  releaseAll();
  const notes = take.notes;
  take = null;
  recordingMode(false);
  if (notes.length) {
    rememberProject();
    p.notes.push(...notes);
    undo.disabled = false;
    redo.disabled = true;
    paint();
  }
  takeStatus.textContent = notes.length
    ? notes.length + "音を追加"
    : "録音なし";
}
record.onclick = () => (take ? stopPlay() : startTake());
audition.onclick = () => play.click();
rewind.onclick = () => stopPlay();
function interruptTake() {
  if (take) stopPlay();
  releaseAll();
}
window.addEventListener("blur", interruptTake);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interruptTake();
});
buildKeyboard();
render();
$("scroll").scrollTop = 54 * 26;
