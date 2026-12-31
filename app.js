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

function renderWeek() {
  weekView.replaceChildren(...exercises.map((exercise) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="picture ${exercise.color}">${exercise.image}</div>
      <div class="info">
        <h2>${exercise.name}</h2>
        <p class="pb"></p>
        <div class="set">
          <input name="kg" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="kg" aria-label="${exercise.name}, kilo">
          <span aria-hidden="true">×</span>
          <input name="reps" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="reps" aria-label="${exercise.name}, reps">
          <svg class="check" viewBox="0 0 24 24" role="img" aria-label="Sparat"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
        </div>
      </div>`;

    const kg = $('[name=kg]', card);
    const reps = $('[name=reps]', card);
    const current = log[exercise.id]?.[week];
    if (current) {
      kg.value = number(current.kg);
      reps.value = current.reps;
    }
    card.addEventListener('input', () => {
      store(exercise.id, kg.value, reps.value);
      updateCard(card, exercise.id);
      updateStatus();
    });
    updateCard(card, exercise.id);
    return card;
  }));
  updateStatus();
}

function store(id, kgText, repsText) {
  const kgClean = kgText.replace(/\s/g, '').replace(',', '.');
  const repsClean = repsText.trim();
  const valid = /^\d+(\.\d*)?$/.test(kgClean) && /^[1-9]\d*$/.test(repsClean);

  log[id] ??= {};
  if (valid) log[id][week] = { kg: Number(kgClean), reps: Number(repsClean) };
  else delete log[id][week];
  save(log);
}

function updateCard(card, id) {
  const sets = setsFor(id);
  const current = log[id]?.[week];
  const previous = best(sets.filter((set) => set.monday !== week));
  const top = best(sets);
  const isNew = Boolean(current && previous && beats(current, previous));

  $('.pb', card).innerHTML = top
    ? `<span>${isNew ? 'Nytt personbästa' : 'Personbästa'}</span> <strong>${format(top)}</strong>`
    : '<span>Inget personbästa än</span>';
  card.classList.toggle('new-pb', isNew);
  card.classList.toggle('saved', Boolean(current));
}

function updateStatus() {
  const done = exercises.filter(({ id }) => log[id]?.[week]).length;
  $('#status').textContent = `Vecka ${weekNumber(week)} · ${done} av ${exercises.length}`;
}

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
      readout.textContent = 'Inga set än';
      return item;
    }
    const gain = sets.at(-1).kg - sets[0].kg;
    const summary = sets.length === 1
      ? 'Första veckan loggad'
      : `${gain > 0 ? '+' : gain < 0 ? '−' : '±'}${number(Math.abs(gain))} kg sedan start`;
    readout.textContent = summary;
    if (sets.length > 1) item.append(chart(exercise, sets, readout, summary));
    return item;
  }));
}

function chart(exercise, sets, readout, summary) {
  const W = 340, H = 124, left = 8, right = 8, top = 16, bottom = 30;
  const times = sets.map((set) => Date.parse(set.monday));
  const weights = sets.map((set) => set.kg);
  const low = Math.min(...weights), high = Math.max(...weights);
  const span = high - low || 1;
  const x = (t) => left + ((t - times[0]) / (times.at(-1) - times[0])) * (W - left - right);
  const y = (kg) => (high === low
    ? (top + H - bottom) / 2
    : H - bottom - 6 - ((kg - low) / span) * (H - top - bottom - 6));
  const points = sets.map((set, i) => [x(times[i]), y(set.kg)]);
  const lastPoint = points.at(-1);
  const label = (set) => `v. ${weekNumber(set.monday)}: ${number(set.kg)} kg`;

  const holder = document.createElement('div');
  holder.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${exercise.name}: ${
      sets.map((set) => `vecka ${weekNumber(set.monday)} ${format(set)}`).join(', ')}">
      <path class="axis" d="M${left} ${H - bottom + 4}H${W - right}"/>
      <polyline class="line" points="${points.map((p) => p.join()).join(' ')}"/>
      <path class="cursor" d=""/>
      <circle class="dot" r="5" cx="${lastPoint[0]}" cy="${lastPoint[1]}"/>
      <text x="${left}" y="${H - 6}">${label(sets[0])}</text>
      <text class="last" x="${W - right}" y="${H - 6}" text-anchor="end">${label(sets.at(-1))}</text>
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
    readout.textContent = `v. ${weekNumber(sets[i].monday)}: ${format(sets[i])}`;
  };
  const reset = () => {
    dot.setAttribute('cx', lastPoint[0]);
    dot.setAttribute('cy', lastPoint[1]);
    cursor.setAttribute('d', '');
    readout.textContent = summary;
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
  renderWeek();
});

renderWeek();
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
