// Schemat. Ändra, ta bort eller lägg till övningar här.
//
// id     – får inte ändras när du börjat logga, historiken hänger på det
// name   – det som visas i appen
// color  – red, blue, yellow eller green (som viktskivorna)
// image  – en teckning nedan, eller en egen bild: '<img src="bilder/min-bild.jpg" alt="">'

const draw = (content) =>
  `<svg viewBox="0 0 200 160" aria-hidden="true">${content}</svg>`;

const plate = (x, y, r) =>
  `<circle class="plate" cx="${x}" cy="${y}" r="${r}"/><circle class="hub" cx="${x}" cy="${y}" r="${r * 0.55}"/>`;
const bar = (x, y) => `<circle class="bar-end" cx="${x}" cy="${y}" r="5"/>`;
const head = (x, y) => `<circle class="head" cx="${x}" cy="${y}" r="11"/>`;
const limb = (points) => `<polyline class="limb" points="${points}"/>`;
const torso = (points) => `<polyline class="torso" points="${points}"/>`;
const floor = '<path class="floor" d="M24 152H176"/>';

const images = {
  squat: draw(
    floor + plate(92, 62, 27) +
    limb('116,146 98,146 124,112 80,108') + torso('80,106 103,70') +
    limb('104,68 88,88 93,64') + head(118, 47) + bar(92, 62)
  ),
  bench: draw(
    floor + '<path class="gear" d="M38 110H126M54 112V150M112 112V150"/>' + plate(68, 42, 25) +
    limb('160,146 146,146 152,106 112,96') + torso('66,95 110,96') +
    limb('66,92 76,68 68,44') + head(43, 92) + bar(68, 42)
  ),
  deadlift: draw(
    floor + plate(112, 123, 26) +
    limb('112,146 94,146 106,110 64,96') + torso('65,94 98,62') +
    limb('101,62 106,92 112,122') + head(117, 45) + bar(112, 123)
  ),
  press: draw(
    floor + '<path class="gear" d="M22 26H178"/><path class="disc" d="M40 6V46M160 6V46"/><path class="disc small" d="M54 13V39M146 13V39"/>' +
    limb('91,100 86,124 84,146') + limb('109,100 114,124 116,146') +
    torso('94,72 95,98') + torso('106,72 105,98') +
    limb('88,69 72,54 76,27') + limb('112,69 128,54 124,27') + head(100, 45)
  ),
  row: draw(
    floor + plate(110, 104, 24) +
    limb('110,146 92,146 104,114 66,98') + torso('67,95 108,74') +
    limb('110,74 84,60 109,103') + head(130, 62) + bar(110, 104)
  ),
  pulldown: draw(
    floor + '<path class="cable" d="M100 0V32"/><path class="gear" d="M38 46L56 32H144L162 46"/><path class="gear" d="M74 124H126M100 126V150"/>' +
    limb('92,114 78,122 76,146') + limb('108,114 122,122 124,146') +
    torso('94,82 95,112') + torso('106,82 105,112') +
    limb('88,79 62,70 58,33') + limb('112,79 138,70 142,33') + head(100, 55)
  ),
};

export const exercises = [
  { id: 'knaboj', name: 'Knäböj', color: 'red', image: images.squat },
  { id: 'bankpress', name: 'Bänkpress', color: 'blue', image: images.bench },
  { id: 'marklyft', name: 'Marklyft', color: 'yellow', image: images.deadlift },
  { id: 'militarpress', name: 'Militärpress', color: 'green', image: images.press },
  { id: 'skivstangsrodd', name: 'Skivstångsrodd', color: 'red', image: images.row },
  { id: 'latsdrag', name: 'Latsdrag', color: 'blue', image: images.pulldown },
];
