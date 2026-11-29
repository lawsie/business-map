import { config } from './config.js';
import { supabase, isConfigured } from './supabase.js';
import { el, addTiles, pinIcon, linkLabel, safeHref } from './shared.js';
import { demoBusinesses } from './demo.js';
import './submit.js';

const listEl = document.getElementById('list');
const chipsEl = document.getElementById('chips');
const countEl = document.getElementById('count');
const searchEl = document.getElementById('search');
const noticeEl = document.getElementById('notice');

const map = L.map('map', { zoomControl: false, scrollWheelZoom: true })
  .setView(config.mapCenter, config.mapZoom);
L.control.zoom({ position: 'bottomright' }).addTo(map);
addTiles(map);
const markerLayer = L.layerGroup().addTo(map);

let businesses = [];
let activeCategory = 'All';
let query = '';
const markers = new Map(); // id -> marker

async function load() {
  if (!isConfigured) {
    businesses = demoBusinesses;
    showNotice('Preview mode: these are example businesses. Add your Supabase details in js/config.js to go live.');
  } else {
    const { data, error } = await supabase
      .from('approved_businesses')
      .select('*')
      .order('name');
    if (error) {
      console.error(error);
      showNotice('Sorry, we couldn’t load the map right now. Please try again shortly.');
      businesses = [];
    } else {
      businesses = data;
    }
  }
  renderChips();
  render({ fit: true });
}

function showNotice(text) {
  noticeEl.textContent = text;
  noticeEl.hidden = false;
}

function renderChips() {
  const used = new Set(businesses.map((b) => b.category));
  const categories = ['All', ...config.categories.filter((c) => used.has(c))];
  // Include any categories in the data that aren't in config (e.g. renamed later).
  for (const c of used) if (!categories.includes(c)) categories.push(c);

  chipsEl.replaceChildren(
    ...categories.map((cat) =>
      el(
        'button',
        {
          type: 'button',
          class: 'chip',
          'aria-pressed': String(cat === activeCategory),
          onclick: () => {
            activeCategory = cat;
            renderChips();
            render({ fit: true });
          },
        },
        cat,
      ),
    ),
  );
}

function matches(b) {
  if (activeCategory !== 'All' && b.category !== activeCategory) return false;
  if (!query) return true;
  const haystack = `${b.name} ${b.description} ${b.category} ${b.address}`.toLowerCase();
  return haystack.includes(query);
}

function popupContent(b) {
  const href = safeHref(b.website);
  return el(
    'div',
    { class: 'popup' },
    el('span', { class: 'tag' }, b.category),
    el('h3', {}, b.name),
    el('p', {}, b.description),
    href && el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, linkLabel(href), ' ↗'),
  );
}

function focusBusiness(b) {
  const marker = markers.get(b.id);
  if (!marker) return;
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.6 });
  map.once('moveend', () => marker.openPopup());
}

function render({ fit = false } = {}) {
  const visible = businesses.filter(matches);
  markerLayer.clearLayers();
  markers.clear();

  for (const b of visible) {
    const marker = L.marker([b.lat, b.lng], { icon: pinIcon(), title: b.name, alt: b.name, riseOnHover: true })
      .bindPopup(popupContent(b), { maxWidth: 280, minWidth: 220 });
    marker.on('popupopen', () => {
      marker.setIcon(pinIcon({ active: true }));
      highlightCard(b.id, true);
    });
    marker.on('popupclose', () => {
      marker.setIcon(pinIcon());
      highlightCard(b.id, false);
    });
    markerLayer.addLayer(marker);
    markers.set(b.id, marker);
  }

  listEl.replaceChildren(
    ...visible.map((b) =>
      el(
        'li',
        {},
        el(
          'button',
          { type: 'button', class: 'biz-card', 'data-id': b.id, onclick: () => focusBusiness(b) },
          el('span', { class: 'tag' }, b.category),
          el('span', { class: 'biz-name' }, b.name),
          el('span', { class: 'biz-desc' }, b.description),
          el('span', { class: 'biz-address' }, b.address),
        ),
      ),
    ),
  );

  if (!visible.length) {
    listEl.append(
      el(
        'li',
        { class: 'empty' },
        businesses.length
          ? 'No businesses match that search yet.'
          : 'No businesses on the map yet. Be the first!',
      ),
    );
  }

  const n = visible.length;
  countEl.textContent = `${n} ${n === 1 ? 'business' : 'businesses'}`;

  if (fit && visible.length) {
    const bounds = L.latLngBounds(visible.map((b) => [b.lat, b.lng]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }
}

function highlightCard(id, on) {
  const card = listEl.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (!card) return;
  card.classList.toggle('is-active', on);
  // Keep the highlighted card in view in the side list (desktop only, where list and map sit side by side).
  if (on && !window.matchMedia('(max-width: 860px)').matches) {
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

let searchTimer;
searchEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    query = searchEl.value.trim().toLowerCase();
    render({ fit: true });
  }, 150);
});

load();
