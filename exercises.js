// Schemat. Ändra, ta bort eller lägg till övningar här.
//
// id     – får inte ändras när du börjat logga, historiken hänger på det
// name   – det som visas i appen
// image  – en teckning nedan, eller en egen bild: '<img src="bilder/min-bild.jpg" alt="">'

// Alla figurer ritas i samma skala. x och y är figurens mitt, som hamnar mitt i cirkeln.
const draw = (x, y, content) =>
  `<svg viewBox="${x - 98} ${y - 98} 196 196" aria-hidden="true">${content}</svg>`;

const plate = (x, y, r) =>
  `<circle class="plate" cx="${x}" cy="${y}" r="${r}"/><circle class="hub" cx="${x}" cy="${y}" r="${r * 0.55}"/>`;
const bar = (x, y) => `<circle class="bar-end" cx="${x}" cy="${y}" r="5"/>`;
const head = (x, y) => `<circle class="head" cx="${x}" cy="${y}" r="11"/>`;
const limb = (points) => `<polyline class="limb" points="${points}"/>`;
const torso = (points) => `<polyline class="torso" points="${points}"/>`;

const images = {
  legpress: draw(104, 97,
    '<path class="gear" d="M28 92L70 140H100M84 140V156M36 156H164M112 156L170 66"/>' + plate(156, 62, 26) +
    limb('120,58 132,72 92,84 82,124') + torso('50,90 80,122') +
    '<path class="gear" d="M116 46L152 90"/>' + head(40, 68) + bar(156, 62)
  ),
  bench: draw(99, 86,
    '<path class="gear" d="M38 110H126M54 112V150M112 112V150"/>' + plate(68, 42, 25) +
    limb('160,146 146,146 152,106 112,96') + torso('66,95 110,96') +
    limb('66,92 76,68 68,44') + head(43, 92) + bar(68, 42)
  ),
  deadlift: draw(98, 93,
    plate(112, 123, 26) +
    limb('112,146 94,146 106,110 64,96') + torso('65,94 98,62') +
    limb('101,62 106,92 112,122') + head(117, 45) + bar(112, 123)
  ),
  press: draw(100, 80,
    '<path class="gear" d="M38 26H162"/><path class="disc" d="M51 10V42M149 10V42"/><path class="disc small" d="M63 16V36M137 16V36"/>' +
    limb('91,100 86,124 84,146') + limb('109,100 114,124 116,146') +
    torso('94,72 95,98') + torso('106,72 105,98') +
    limb('88,69 72,54 76,27') + limb('112,69 128,54 124,27') + head(100, 45)
  ),
  row: draw(101, 100,
    plate(110, 104, 24) +
    limb('110,146 92,146 104,114 66,98') + torso('67,95 108,74') +
    limb('110,74 84,60 109,103') + head(130, 62) + bar(110, 104)
  ),
  pulldown: draw(112, 90,
    '<path class="cable" d="M100 -200V32M180 -200V96"/><path class="disc" d="M168 98H192M168 114H192M168 130H192"/><path class="gear" d="M38 46L56 32H144L162 46"/><path class="gear" d="M74 124H126M100 126V150"/>' +
    limb('92,114 78,122 76,146') + limb('108,114 122,122 124,146') +
    torso('94,82 95,112') + torso('106,82 105,112') +
    limb('88,79 62,70 58,33') + limb('112,79 138,70 142,33') + head(100, 55)
  ),
};

export const exercises = [
  { id: 'marklyft', name: 'Marklyft', image: images.deadlift },
  { id: 'bankpress', name: 'Bänkpress', image: images.bench },
  { id: 'militarpress', name: 'Militärpress', image: images.press },
  { id: 'skivstangsrodd', name: 'Skivstångsrodd', image: images.row },
  { id: 'latsdrag', name: 'Latsdrag', image: images.pulldown },
  { id: 'knaboj', name: 'Knäböj', image: images.legpress },
];
