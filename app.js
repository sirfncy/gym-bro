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
function isoWeek(monday) {
  const thursday = new Date(Date.parse(monday) + 3 * DAY);
  const year = thursday.getUTCFullYear();
  return { year, number: Math.floor((thursday - Date.UTC(year, 0, 1)) / DAY / 7) + 1 };
}
const weekLabel = (monday) => `v. ${isoWeek(monday).number} ${isoWeek(monday).year}`;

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
    row.addEventListener('click', () => openSheet(exercise, week));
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
  $('#week-label').textContent = `Vecka ${isoWeek(week).number}`;
  const plates = $('#plates');
  plates.innerHTML = done.map((isDone) => `<i${isDone ? ' class="on"' : ''}></i>`).join('');
  plates.setAttribute('aria-label', `${done.filter(Boolean).length} av ${done.length} övningar klara`);
}

// --- Logga set ---

const LIMITS = { kg: [0, 500], reps: [1, 100] };
const sheet = $('#sheet');
const fields = { kg: $('[name=kg]', sheet), reps: $('[name=reps]', sheet) };
let editing = null; // { exercise, monday }

const parse = (field) => Number(field.value.replace(/\s/g, '').replace(',', '.') || NaN);

function openSheet(exercise, monday) {
  editing = { exercise, monday };
  const saved = log[exercise.id]?.[monday];
  // Börja på det sparade setet, annars det senaste, annars tom stång.
  const start = saved || setsFor(exercise.id).at(-1) || { kg: 20, reps: 5 };

  $('#sheet-name').textContent = exercise.name;
  $('#remove').hidden = !saved;
  fields.kg.value = number(start.kg);
  fields.reps.value = start.reps;
  updateSheet();
  sheet.showModal();
}

function readSheet() {
  const kg = parse(fields.kg), reps = parse(fields.reps);
  const within = (value, [min, max]) => value >= min && value <= max;
  return within(kg, LIMITS.kg) && within(reps, LIMITS.reps) && Number.isInteger(reps) ? { kg, reps } : null;
}

function updateSheet() {
  const { exercise, monday } = editing;
  const set = readSheet();
  const others = best(setsFor(exercise.id).filter((other) => other.monday !== monday));
  const isRecord = monday === week && isNewBest(exercise.id, set);

  // Raden under namnet varnar för troliga felskrivningar.
  let hint = others ? `Personbästa ${format(others)}` : 'Första gången. Kör!';
  if (monday !== week) hint = `Ändra ${weekLabel(monday)}`;
  const tooHeavy = parse(fields.kg) > LIMITS.kg[1];
  const suspicious = set && others && set.kg >= 20 && set.kg > others.kg * 1.5;
  if (tooHeavy) hint = `Max ${LIMITS.kg[1]} kg. Saknas ett komma?`;
  else if (suspicious) hint = `Stämmer det? Ditt bästa är ${number(others.kg)} kg`;

  $('#sheet-hint').textContent = hint;
  $('#sheet-hint').classList.toggle('warn', Boolean(tooHeavy || suspicious));
  $('#save').disabled = !set;
  $('#save').textContent = isRecord ? 'Spara nytt PB' : 'Spara';
  $('#save').classList.toggle('record', isRecord);
}

function store(set) {
  const { exercise: { id }, monday } = editing;
  log[id] ??= {};
  if (set) log[id][monday] = set;
  else delete log[id][monday];
  save(log);
  sheet.close();
  renderWeek();
  if (!progressView.hidden) renderProgress();
}

sheet.addEventListener('input', updateSheet);
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) return sheet.close();
  const button = event.target.closest('[data-step]');
  if (!button) return;
  const { step, by } = button.dataset;
  const [min, max] = LIMITS[step];
  const value = (parse(fields[step]) || 0) + Number(by);
  fields[step].value = number(Math.min(max, Math.max(min, value)));
  updateSheet();
});
Object.values(fields).forEach((field) => field.addEventListener('focus', () => field.select()));
$('#remove').addEventListener('click', () => store(null));
$('form', sheet).addEventListener('submit', (event) => {
  event.preventDefault();
  const set = readSheet();
  if (set) store(set);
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
    item.className = `chart${sets.length ? '' : ' empty'}`;
    item.innerHTML = `<h2>${exercise.name}</h2><p class="gain">${sets.length ? gain(sets) : 'Inga set än'}</p>`;
    if (!sets.length) return item;

    // Raden visar den valda veckan och öppnar den för ändring.
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = 'entry';
    let selected;
    const select = (set) => {
      selected = set;
      entry.innerHTML = `<span>${weekLabel(set.monday)}</span> <b>${format(set)}</b> <u>Ändra</u>`;
    };
    entry.addEventListener('click', () => openSheet(exercise, selected.monday));
    select(sets.at(-1));

    if (sets.length > 1) item.append(chart(exercise, sets, select));
    item.append(entry);
    return item;
  }));
}

// Ökningen sedan start. Är vikten densamma är det repsen som räknas.
function gain(sets) {
  if (sets.length === 1) return '';
  const first = sets[0], last = sets.at(-1);
  const inReps = last.kg === first.kg && last.reps !== first.reps;
  const change = inReps ? last.reps - first.reps : last.kg - first.kg;
  const sign = change > 0 ? '+' : change < 0 ? '−' : '±';
  return `<b>${sign}${number(Math.abs(change))}</b> ${inReps ? 'reps' : 'kg'}`;
}

function chart(exercise, sets, select) {
  const W = 340, H = 116, side = 6, top = 14, bottom = 30;
  const times = sets.map((set) => Date.parse(set.monday));
  // Har vikten aldrig ändrats visar grafen reps i stället.
  const sameWeight = sets.every((set) => set.kg === sets[0].kg);
  const values = sets.map((set) => (sameWeight ? set.reps : set.kg));
  // Skalan har ett minsta spann, så att små svängningar ser små ut.
  const min = Math.min(...values), max = Math.max(...values);
  const span = Math.max(max - min, sameWeight ? 4 : 10);
  const low = (min + max - span) / 2;
  const points = sets.map((set, i) => [
    side + ((times[i] - times[0]) / (times.at(-1) - times[0])) * (W - 2 * side),
    H - bottom - 6 - ((values[i] - low) / span) * (H - top - bottom - 6),
  ]);

  const holder = document.createElement('div');
  holder.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${exercise.name}, ${sameWeight ? 'reps' : 'kilo'} per vecka: ${
      sets.map((set) => `${weekLabel(set.monday)} ${format(set)}`).join(', ')}">
      <path class="axis" d="M0 ${H - bottom + 4}H${W}"/>
      <polyline class="line" points="${points.map((p) => p.join()).join(' ')}"/>
      <path class="cursor" d=""/>
      <circle class="dot" r="5"/>
      <text x="0" y="${H - 8}">${weekLabel(sets[0].monday)}</text>
      <text x="${W}" y="${H - 8}" text-anchor="end">${weekLabel(sets.at(-1).monday)}</text>
    </svg>`;
  const svg = holder.firstElementChild;

  const show = (i) => {
    const [x, y] = points[i];
    $('.dot', svg).setAttribute('cx', x);
    $('.dot', svg).setAttribute('cy', y);
    $('.cursor', svg).setAttribute('d', i === points.length - 1 ? '' : `M${x} ${top - 6}V${H - bottom + 4}`);
    select(sets[i]);
  };
  const showAt = (event) => {
    const box = svg.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    show(points.reduce((near, p, i) =>
      (Math.abs(p[0] - at) < Math.abs(points[near][0] - at) ? i : near), 0));
  };

  // Tryck eller dra i sidled för att välja vecka. Att scrolla förbi väljer inget.
  let from = null;
  svg.addEventListener('pointerdown', (event) => { from = event; });
  svg.addEventListener('pointermove', (event) => {
    if (!from || !event.buttons) return;
    const dx = Math.abs(event.clientX - from.clientX), dy = Math.abs(event.clientY - from.clientY);
    if (dx > 8 && dx > dy) showAt(event);
  });
  svg.addEventListener('click', showAt);
  show(sets.length - 1);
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

// --- Nytt när appen öppnas igen ---

// Appen kan ligga öppen i bakgrunden över ett veckoskifte.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  navigator.serviceWorker?.controller?.postMessage('check');
  const now = mondayOf(new Date());
  if (now === week) return;
  week = now;
  if (sheet.open) sheet.close();
  renderWeek();
  if (!progressView.hidden) renderProgress();
});

// Ladda om när en ny version har hämtats, men aldrig mitt i ett set
// och högst en gång i minuten.
function reload() {
  if (sheet.open) return sheet.addEventListener('close', reload, { once: true });
  if (Date.now() - Number(sessionStorage.getItem('reloaded')) < 60000) return;
  sessionStorage.setItem('reloaded', Date.now());
  location.reload();
}

if (navigator.serviceWorker) {
  const hadVersion = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('message', ({ data }) => data === 'updated' && reload());
  navigator.serviceWorker.addEventListener('controllerchange', () => hadVersion && reload());
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.controller?.postMessage('check');
}
navigator.storage?.persist?.();
renderWeek();
