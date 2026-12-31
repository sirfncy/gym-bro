import { exercises } from './exercises.js';

const STORAGE_KEY = 'gym-bro';
const DAY = 86400000;
const $ = (selector, root = document) => root.querySelector(selector);

// --- Data: { [övning]: { [måndagens datum]: { kg, reps } } } ---

const load = () => JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
const save = (data) => localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

let log = load();
let week = mondayOf(new Date());

function mondayOf(date) {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  utc.setUTCDate(utc.getUTCDate() - ((utc.getUTCDay() + 6) % 7));
  return utc.toISOString().slice(0, 10);
}

// ISO-vecka: veckan tillhör det år där torsdagen ligger.
function weekNumber(monday) {
  const thursday = new Date(Date.parse(monday) + 3 * DAY);
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.floor((thursday - yearStart) / DAY / 7) + 1;
}

function setsFor(id) {
  return Object.entries(log[id] || {})
    .map(([monday, set]) => ({ monday, ...set }))
    .sort((a, b) => a.monday.localeCompare(b.monday));
}

// Tyngst vinner. Vid samma vikt vinner flest reps.
const beats = (a, b) => a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
const best = (sets) => sets.reduce((top, set) => (!top || beats(set, top) ? set : top), null);

const number = (n) => n.toLocaleString('sv-SE', { maximumFractionDigits: 2 });
const format = (set) => `${number(set.kg)} kg × ${set.reps}`;

// --- Veckan ---

const weekView = $('#week');
const PLUS = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12H18M12 6V18"/></svg>';
const CHECK = '<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';

function renderWeek() {
  weekView.replaceChildren(...exercises.map((exercise) => {
    const sets = setsFor(exercise.id);
    const current = log[exercise.id]?.[week];
    const top = best(sets);
    const isNew = isNewBest(exercise.id, current);

    let note = '';
    if (isNew) note = 'Nytt PB';
    else if (current && beats(top, current)) note = `${number(current.kg)} × ${current.reps}`;

    const row = document.createElement('button');
    row.type = 'button';
    row.className = `row${current ? ' done' : ''}${isNew ? ' new' : ''}`;
    row.setAttribute('aria-label', [
      exercise.name,
      top ? `personbästa ${format(top)}` : 'inget personbästa än',
      current ? `veckans set ${format(current)}` : 'logga veckans set',
    ].join(', '));
    row.innerHTML = `
      <span class="picture">${exercise.image}</span>
      <span class="info">
        <span class="name">${exercise.name}${top ? ' <small>PB</small>' : ''}</span>
        <span class="pb">${top ? `<b>${number(top.kg)}</b> kg × ${top.reps}` : 'Inget PB än'}</span>
      </span>
      <span class="state">${current ? CHECK : PLUS}${note && `<span class="note">${note}</span>`}</span>`;
    row.addEventListener('click', () => openSheet(exercise));
    return row;
  }));
  renderHeader();
}

function isNewBest(id, set) {
  const previous = best(setsFor(id).filter(({ monday }) => monday !== week));
  return Boolean(set && previous && beats(set, previous));
}

// En viktskiva per övning, laddas på när setet är loggat.
function renderHeader() {
  const done = exercises.map(({ id }) => Boolean(log[id]?.[week]));
  $('#week-label').textContent = `Vecka ${weekNumber(week)}`;
  const plates = $('#plates');
  plates.innerHTML = done.map((isDone) => `<i${isDone ? ' class="on"' : ''}></i>`).join('');
  plates.setAttribute('aria-label', `${done.filter(Boolean).length} av ${done.length} övningar klara`);
}

// --- Logga set ---

const sheet = $('#sheet');
const fields = { kg: $('[name=kg]', sheet), reps: $('[name=reps]', sheet) };
let open = null;

function openSheet(exercise) {
  open = exercise;
  const sets = setsFor(exercise.id);
  const top = best(sets);
  // Börja på veckans set, annars det senaste, annars tom stång.
  const start = log[exercise.id]?.[week] || sets.at(-1) || { kg: 20, reps: 5 };

  $('#sheet-name').textContent = exercise.name;
  $('#sheet-pb').textContent = top ? `Personbästa ${format(top)}` : 'Första gången. Kör!';
  $('#remove').hidden = !log[exercise.id]?.[week];
  fields.kg.value = number(start.kg);
  fields.reps.value = start.reps;
  updateSheet();
  sheet.showModal();
}

function readSheet() {
  const kg = fields.kg.value.replace(/\s/g, '').replace(',', '.');
  const reps = fields.reps.value.trim();
  if (!/^\d+(\.\d*)?$/.test(kg) || !/^[1-9]\d*$/.test(reps)) return null;
  return { kg: Number(kg), reps: Number(reps) };
}

function updateSheet() {
  const set = readSheet();
  $('#save').disabled = !set;
  const isNew = isNewBest(open.id, set);
  $('#save').textContent = isNew ? 'Spara nytt PB' : 'Spara';
  $('#save').classList.toggle('record', isNew);
}

function store(id, set) {
  log[id] ??= {};
  if (set) log[id][week] = set;
  else delete log[id][week];
  save(log);
  sheet.close();
  renderWeek();
}

sheet.addEventListener('input', updateSheet);
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) return sheet.close();
  const button = event.target.closest('[data-step]');
  if (!button) return;
  const { step, by } = button.dataset;
  const value = Number(fields[step].value.replace(/\s/g, '').replace(',', '.')) || 0;
  fields[step].value = number(Math.min(999, Math.max(step === 'reps' ? 1 : 0, value + Number(by))));
  updateSheet();
});
Object.values(fields).forEach((field) => field.addEventListener('focus', () => field.select()));
$('#remove').addEventListener('click', () => store(open.id, null));
$('form', sheet).addEventListener('submit', (event) => {
  event.preventDefault();
  const set = readSheet();
  if (set) store(open.id, set);
});

// Håll rutan ovanför tangentbordet.
window.visualViewport?.addEventListener('resize', () => {
  const covered = innerHeight - visualViewport.height - visualViewport.offsetTop;
  sheet.style.bottom = `${Math.max(0, covered)}px`;
});

// --- Utveckling ---

const progressView = $('#progress');

function renderProgress() {
  progressView.replaceChildren(...exercises.map((exercise) => {
    const sets = setsFor(exercise.id);
    const item = document.createElement('article');
    item.className = 'chart';
    item.innerHTML = `<h2>${exercise.name}</h2><p class="readout"></p>`;
    const readout = $('.readout', item);

    if (!sets.length) {
      item.classList.add('empty');
      readout.textContent = 'Inga set än';
      return item;
    }
    const gain = sets.at(-1).kg - sets[0].kg;
    const sign = gain > 0 ? '+' : gain < 0 ? '−' : '±';
    const summary = sets.length === 1
      ? format(sets[0])
      : `<b>${sign}${number(Math.abs(gain))}</b> kg`;
    readout.innerHTML = summary;
    if (sets.length > 1) item.append(chart(exercise, sets, readout, summary));
    return item;
  }));
}

function chart(exercise, sets, readout, summary) {
  const W = 340, H = 124, left = 6, right = 6, top = 16, bottom = 30;
  const times = sets.map((set) => Date.parse(set.monday));
  const weights = sets.map((set) => set.kg);
  // Skalan visar minst 10 kg, så att små svängningar ser små ut.
  const min = Math.min(...weights), max = Math.max(...weights);
  const span = Math.max(max - min, 10);
  const low = (min + max - span) / 2;
  const x = (t) => left + ((t - times[0]) / (times.at(-1) - times[0])) * (W - left - right);
  const y = (kg) => H - bottom - 6 - ((kg - low) / span) * (H - top - bottom - 6);
  const points = sets.map((set, i) => [x(times[i]), y(set.kg)]);
  const lastPoint = points.at(-1);
  const label = (set) => `v. ${weekNumber(set.monday)}: ${number(set.kg)} kg`;

  const holder = document.createElement('div');
  holder.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${exercise.name}: ${
      sets.map((set) => `vecka ${weekNumber(set.monday)} ${format(set)}`).join(', ')}">
      <path class="axis" d="M0 ${H - bottom + 4}H${W}"/>
      <polyline class="line" points="${points.map((p) => p.join()).join(' ')}"/>
      <path class="cursor" d=""/>
      <circle class="dot" r="5" cx="${lastPoint[0]}" cy="${lastPoint[1]}"/>
      <text x="0" y="${H - 6}">${label(sets[0])}</text>
      <text class="last" x="${W}" y="${H - 6}" text-anchor="end">${label(sets.at(-1))}</text>
    </svg>`;
  const svg = holder.firstElementChild;
  const dot = $('.dot', svg);
  const cursor = $('.cursor', svg);

  // Dra fingret över grafen för att se en enskild vecka.
  const show = (event) => {
    const box = svg.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    const i = points.reduce((near, p, j) =>
      (Math.abs(p[0] - at) < Math.abs(points[near][0] - at) ? j : near), 0);
    dot.setAttribute('cx', points[i][0]);
    dot.setAttribute('cy', points[i][1]);
    cursor.setAttribute('d', `M${points[i][0]} ${top - 6}V${H - bottom + 4}`);
    readout.innerHTML = `v. ${weekNumber(sets[i].monday)} <b>${number(sets[i].kg)}</b> kg × ${sets[i].reps}`;
  };
  const reset = () => {
    dot.setAttribute('cx', lastPoint[0]);
    dot.setAttribute('cy', lastPoint[1]);
    cursor.setAttribute('d', '');
    readout.innerHTML = summary;
  };
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerleave', reset);
  svg.addEventListener('pointercancel', reset);
  return svg;
}

// --- Navigering ---

document.querySelectorAll('nav button').forEach((button) => {
  button.addEventListener('click', () => {
    const { view } = button.dataset;
    if (view === 'progress') renderProgress();
    weekView.hidden = view !== 'week';
    progressView.hidden = view !== 'progress';
    document.querySelectorAll('nav button').forEach((other) => {
      if (other === button) other.setAttribute('aria-current', 'page');
      else other.removeAttribute('aria-current');
    });
    scrollTo(0, 0);
  });
});

// Appen kan ligga öppen i bakgrunden över ett veckoskifte.
document.addEventListener('visibilitychange', () => {
  const now = mondayOf(new Date());
  if (document.hidden || now === week) return;
  week = now;
  if (sheet.open) sheet.close();
  renderWeek();
});

renderWeek();
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
