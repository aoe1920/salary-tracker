import { hash } from './geometry.js';
import { hatHidesAll, hatKeepsHair } from './pieces.js';
import { moodEyes, moodMouth, mouthShapes } from './rig.js';

const NAMED = 0.7;
const DEFAULT = 0.55;
const START = 0.12;

export function initialState(lang = 'it') {
  return {
    lang,
    brand: null,
    seed: null,
    beardColor: null,
    itemColors: {},
    hair: { style: null, color: null },
    hat: { type: null, color: null },
    clothes: { type: null, color: null },
    beard: null,
    moustache: null,
    eyewear: null,
    smoke: null,
    details: [],
    removed: [],
    mood: null,
    mouth: null,
    eyeSize: null,
    eyeColor: null,
    skin: null,
    age: null,
    face: null,
    nose: null,
    ears: null,
    eyeShape: null,
    pattern: null,
    print: null,
    gender: null,
    background: null,
    brows: null,
    lipstick: false,
    conf: {},
    started: false,
    confirmed: false,
  };
}

const hairHex = { black: '#2b2a30', brown: '#6b4430', blond: '#e8c15a', red: '#c4542c', white: '#ecebe6', grey: '#9a9aa2', pink: '#f29bc0', blue: '#4f7fd1', green: '#4fa36a', purple: '#8b5cc4', orange: '#e07a2e', yellow: '#f2cf4a' };
const stuffHex = { black: '#34343c', white: '#f2efe8', grey: '#9a9aa2', brown: '#7a4e33', red: '#c84b3c', orange: '#f08c1e', yellow: '#f2c53d', green: '#4f9a5f', blue: '#4f6fb3', purple: '#8255b8', pink: '#ef9ac0', blond: '#e8c15a' };
const eyeHex = { blue: '#3d78c9', green: '#3f8f57', brown: '#6b4430', black: '#1b1b1f', grey: '#7d8590' };
const skinHex = { default: '#f4cda8', pale: '#fbe3cf', tan: '#d9a777', dark: '#8d5a3b', green: '#9cc97f', blue: '#7fa7e0', grey: '#b3b8ad', purple: '#b8a0d8' };
const hatDefault = { fedora: 'black', helmet: 'yellow', bowler: 'black', graduation: 'black', veil: 'black', beanie: 'orange', cap: 'orange', tophat: 'black', cowboy: 'brown', crown: 'yellow', generic: 'brown', bandana: 'red', hood: null, pompom: 'red', capBack: 'blue', hijab: 'green', turban: 'orange', bunnyEars: 'white', foxEars: 'orange', alice: 'pink', beret: 'black', pointy: 'purple', catEars: 'black' };
const clothesDefault = { clerical: 'black', tracksuit: 'blue', tshirt: 'blue', hoodie: 'grey', jacket: 'black', suit: 'black', shirt: 'white', sweater: 'green', coat: 'brown', uniform: 'white', dress: 'red', armor: 'grey', turtleneck: 'black', tank: 'white', overalls: 'red', puffer: 'orange', polo: 'green', vest: 'grey', apron: 'blue', varsity: 'red', openShirt: 'white' };

function mix(a, b, t) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// Accessory colours: the one the user gave, otherwise a per-piece default.
const itemDefaults = { scarf: 'red', tie: 'red', bowtie: 'red', bow: 'pink', earmuffs: 'pink', headphones: 'orange', headset: 'orange', cape: null, mask: 'white', choker: 'black' };
function itemPalette(chosen, hatColor) {
  const palette = {};
  for (const [item, fallback] of Object.entries(itemDefaults)) {
    const name = chosen[item] ?? fallback;
    const hex = name ? stuffHex[name] : '#7a1424';
    palette[item] = item === 'headphones' && !chosen[item] ? hatColor : hex;
    palette[`${item}Dark`] = mix(palette[item], '#1b1b1f', 0.3);
  }
  return palette;
}

// Unmentioned traits are picked from these lists with the description seed, so avatars differ
// from each other but stay stable while the user keeps typing. Repeated entries weigh more.
const variety = {
  hair: ['short', 'short', 'messy', 'curly', 'sidepart', 'quiff', 'buzz', 'spiky', 'middlePart'],
  hairFemale: ['long', 'long', 'wavyLong', 'bob', 'ponytail', 'bun', 'highPonytail', 'pixie'],
  hairColor: ['black', 'black', 'brown', 'brown', 'blond', 'red'],
  clothes: ['tshirt', 'tshirt', 'hoodie', 'sweater', 'shirt', 'jacket', 'polo', 'turtleneck'],
  clothesColor: ['blue', 'grey', 'green', 'red', 'black', 'white', 'orange', 'purple', 'yellow', 'brown'],
  face: ['oval', 'oval', 'round', 'square', 'long', 'wide'],
  faceFemale: ['pointy', 'heart', 'oval', 'round'],
  nose: ['hook', 'hook', 'button', 'long', 'big', 'pointy'],
  skin: ['default', 'default', 'tan', 'dark', 'pale'],
};

export function sceneFor(state) {
  const started = state.started;
  const final = state.confirmed;
  const confOf = (slot, named) => (final ? 1 : started ? (named ? state.conf[slot] ?? NAMED : DEFAULT) : START);
  const inkOf = () => (started ? 1 : 0);
  const slot = (key, variant, named) => ({ variant, c: confOf(key, named), ink: inkOf() });

  const female = state.gender === 'female';
  const seed = state.seed ?? 0;
  const choose = (list, salt) => (state.seed === null || state.seed === undefined ? list[0] : list[hash(`${seed}:${salt}`) % list.length]);
  const hairStyle = state.hair.style ?? choose(female ? variety.hairFemale : variety.hair, 'hair');
  const hatType = state.hat.type;
  const hairVariant = hatHidesAll.has(hatType) ? 'none'
    : hatType && !hatKeepsHair.has(hatType) ? (hairStyle === 'bald' || hairStyle === 'mohawk' ? 'none' : 'under') : hairStyle;
  const clothesType = state.clothes.type ?? (hatType === 'hood' ? 'hoodie' : choose(variety.clothes, 'clothes'));
  const hairName = state.hair.color ?? (state.age === 'old' ? 'white' : choose(variety.hairColor, 'hairColor'));
  const hairColor = hairHex[hairName] ?? hairHex.black;
  const hatColor = stuffHex[state.hat.color ?? hatDefault[hatType] ?? 'orange'];
  const clothesColor = stuffHex[state.clothes.color ?? (state.clothes.type ? clothesDefault[clothesType] : choose(variety.clothesColor, 'clothesColor')) ?? 'blue'];
  const skin = skinHex[state.skin ?? choose(variety.skin, 'skin')];
  const faceShape = state.face ?? choose(female ? variety.faceFemale : variety.face, 'face');
  const details = new Set(state.details);
  if (state.age === 'old' && !state.removed.includes('detail:wrinkles')) details.add('wrinkles');

  const slots = {
    head: slot('head', faceShape, state.conf.head),
    nose: slot('nose', state.nose ?? choose(variety.nose, 'nose'), state.conf.nose ?? state.conf.head),
    clothes: slot('clothes', clothesType, state.conf.clothes),
    hair: slot('hair', hairVariant, state.conf.hair),
    hat: slot('hat', hatType ?? 'none', state.conf.hat),
    ears: slot('ears', hatType === 'hijab' || hatType === 'veil' ? 'none' : state.ears ?? 'normal', state.conf.ears ?? state.conf.head),
    print: slot('print', state.print ?? 'none', state.conf.clothes),
    pattern: slot('pattern', state.pattern ?? 'none', state.conf.clothes),
    beard: slot('beard', state.beard === 'beard' || state.beard === 'longBeard' ? `${state.beard}-${faceShape}` : state.beard ?? 'none', state.conf.beard),
    moustache: slot('moustache', state.moustache ?? 'none', state.conf.moustache),
    eyewear: slot('eyewear', state.eyewear ?? 'none', state.conf.eyewear),
    smoke: slot('smoke', state.smoke ?? 'none', state.conf.smoke),
  };
  // A suit comes with a tie, unless there is already a bow tie.
  if (clothesType === 'suit' && !details.has('bowtie') && !state.removed.includes('detail:tie')) details.add('tie');
  for (const name of DETAILS) slots[`detail:${name}`] = slot(`detail:${name}`, details.has(name) ? 'on' : 'none', state.conf[`detail:${name}`]);

  const mood = state.mood ?? 'neutral';
  const mouth = state.mouth ? mouthShapes[state.mouth] : moodMouth[mood];
  const size = state.eyeSize === 'big' ? 1.2 : state.eyeSize === 'small' ? 0.8 : state.age === 'child' ? 1.15 : 1;
  const shape = state.eyeShape === 'almond' ? [1.08, 0.7] : state.eyeShape === 'round' ? [1, 1.3] : [1, 1];
  const soft = female ? 1.08 : 1;
  const scale = [size * shape[0] * soft, size * shape[1] * soft];
  return {
    slots,
    colors: {
      ink: '#1b1b1f',
      paper: '#fbf6ec',
      skin,
      skinShadow: mix(skin, '#7a3f2a', 0.28),
      blush: mix(skin, '#e8604f', 0.4),
      hair: hairColor,
      hairLight: mix(hairColor, '#ffffff', 0.3),
      hat: hatColor,
      hatDark: mix(hatColor, '#1b1b1f', 0.28),
      clothes: clothesColor,
      clothesDark: mix(clothesColor, '#1b1b1f', 0.25),
      clothesDeep: mix(clothesColor, '#1b1b1f', 0.55),
      eye: eyeHex[state.eyeColor] ?? '#1b1b1f',
      brandName: state.brand ?? 'ZORP',
      beard: state.beardColor ? hairHex[state.beardColor] ?? hairColor : hairColor,
      beardLight: mix(state.beardColor ? hairHex[state.beardColor] ?? hairColor : hairColor, '#ffffff', 0.3),
      ...itemPalette(state.itemColors ?? {}, hatColor),
      ...(state.background ? { background: mix(stuffHex[state.background], '#fbf6ec', 0.35) } : {}),
    },
    face: {
      eyes: moodEyes[mood],
      mouth,
      scale,
      browWidth: state.brows === 'thick' ? 11 : state.brows === 'thin' || (female && (!state.brows || state.brows === 'raised')) ? 5 : 7,
      lips: state.lipstick ? '#b8283c' : state.gender === 'female' ? '#a84a5a' : null,
      lashes: details.has('lashes') || (state.gender === 'female' && !state.removed.includes('detail:lashes')),
      eyeshadow: details.has('eyeshadow') ? mix(hatColor, '#8255b8', 0.5) : null,
      fangs: details.has('fangs'),
      browRaise: state.brows === 'raised' || (mood === 'smug' && state.brows !== 'thick'),
      eyeC: confOf('eyes', state.conf.eyes),
      mouthC: confOf('mouth', state.conf.mouth),
    },
    accent: state.clothes.color || !hatType ? clothesColor : hatColor,
  };
}
