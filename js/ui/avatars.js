import { createStage } from '../vendor/describble/stage.js';
import { initialState, sceneFor } from '../vendor/describble/dialogue.js';

const PRESET_SEEDS = [
  { id: 'describble_1', name: 'Describble 1', seed: 104729 },
  { id: 'describble_2', name: 'Describble 2', seed: 224737 },
  { id: 'describble_3', name: 'Describble 3', seed: 350377 },
  { id: 'describble_4', name: 'Describble 4', seed: 479909 },
  { id: 'describble_5', name: 'Describble 5', seed: 611953 },
  { id: 'describble_6', name: 'Describble 6', seed: 746773 }
];

const svgCache = new Map();

const hashSeedString = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 999983 + 1;
};

export const renderDescribbleSvg = (idOrSeed) => {
  const key = String(idOrSeed || 'describble_1');
  if (svgCache.has(key)) return svgCache.get(key);

  const preset = PRESET_SEEDS.find((p) => p.id === key);
  const numericSeed = preset
    ? preset.seed
    : (typeof idOrSeed === 'number' ? idOrSeed : hashSeedString(key));

  if (typeof document === 'undefined') return '';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 512 512');
  svg.setAttribute('width', '40');
  svg.setAttribute('height', '40');
  svg.setAttribute('aria-hidden', 'true');
  const stage = createStage(svg, { instant: true });
  const charState = {
    ...initialState('en'),
    started: true,
    confirmed: true,
    seed: numericSeed
  };
  stage.update(sceneFor(charState), -1e9);
  const html = svg.outerHTML;
  svgCache.set(key, html);
  return html;
};

export const AVATARS = PRESET_SEEDS.map((p) => ({
  id: p.id,
  name: p.name,
  get svg() {
    return renderDescribbleSvg(p.id);
  }
}));

export const getRandomAvatar = () => {
  const id = `describble_${Math.random().toString(36).slice(2, 10)}`;
  return {
    id,
    name: 'Describble',
    svg: renderDescribbleSvg(id)
  };
};

export const getAvatarById = (id) => {
  if (!id || id === 'default' || String(id).startsWith('vibrent_')) {
    return AVATARS[0];
  }
  const preset = AVATARS.find((a) => a.id === id);
  if (preset) return preset;
  if (String(id).startsWith('describble_')) {
    return {
      id,
      name: 'Describble',
      svg: renderDescribbleSvg(id)
    };
  }
  return AVATARS[0];
};

export const getAvatarSvg = (id) => {
  return getAvatarById(id).svg;
};
