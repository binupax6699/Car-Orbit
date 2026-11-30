import { MAT_NAMES, getCarMaterials } from './car.js';

const btn = document.getElementById('custom-btn');
const panel = document.getElementById('custom-panel');
const list = document.getElementById('custom-list');
const closeBtn = document.getElementById('custom-close');

//  only get a color
const COLOR_ONLY = ['LETHER_1', 'LETHER_2'];

function makeColor(mats) {
  const row = document.createElement('div');
  row.className = 'custom-row';
  const input = document.createElement('input');
  input.type = 'color';
  input.value = '#' + mats[0].color.getHexString();
  input.addEventListener('input', () => mats.forEach((m) => m.color.set(input.value)));
  row.append(input);
  return row;
}

function makeSlider(mats, key, label) {
  const row = document.createElement('label');
  row.className = 'custom-row';
  const text = document.createElement('span');
  text.textContent = label;
  const input = document.createElement('input');
  input.type = 'range';
  input.min = 0;
  input.max = 1;
  input.step = 0.01;
  input.value = mats[0][key];
  input.addEventListener('input', () => {
    const v = +input.value;
    mats.forEach((m) => {
        
      if (key === 'clearcoat' && (m[key] > 0) !== (v > 0)) m.needsUpdate = true;
      m[key] = v;
    });
  });
  row.append(text, input);
  return row;
}

function build() {
  list.innerHTML = '';
  const found = getCarMaterials();
  if (!found) return;

  MAT_NAMES.filter((n) => found[n]).forEach((name) => {
    const mats = found[name];
    const item = document.createElement('div');
    item.className = 'custom-item';

    const title = document.createElement('div');
    title.className = 'custom-title';
    title.textContent = name;
    item.append(title, makeColor(mats));

    if (!COLOR_ONLY.includes(name)) {
      item.append(makeSlider(mats, 'metalness', 'Metallic'));
      item.append(makeSlider(mats, 'roughness', 'Roughness'));
      if (mats[0].isMeshPhysicalMaterial) item.append(makeSlider(mats, 'clearcoat', 'ClearCoat'));
    }
    list.appendChild(item);
  });
}

function setPanel(open) {
  if (open) build();
  panel.classList.toggle('open', open);
  panel.setAttribute('aria-hidden', !open);
  btn.classList.toggle('active', open);
}

btn.addEventListener('click', () => setPanel(!panel.classList.contains('open')));
closeBtn.addEventListener('click', () => setPanel(false));

document.addEventListener('pointerdown', (e) => {
  if (!panel.classList.contains('open')) return;
  if (panel.contains(e.target) || btn.contains(e.target)) return;
  setPanel(false);
});

window.addEventListener('sectionchange', () => setPanel(false));

window.addEventListener('carchange', () => {
  if (panel.classList.contains('open')) build();
});