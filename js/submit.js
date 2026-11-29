import { config } from './config.js';
import { supabase, isConfigured } from './supabase.js';
import { el, addTiles, pinIcon, normaliseWebsite } from './shared.js';

const dialog = document.getElementById('submit-dialog');
const form = document.getElementById('submit-form');
const formView = document.getElementById('form-view');
const successView = document.getElementById('success-view');
const addressInput = form.elements.address;
const findBtn = document.getElementById('find-address');
const locationHint = document.getElementById('location-hint');
const errorEl = document.getElementById('form-error');
const submitBtn = form.querySelector('button[type="submit"]');
const descInput = form.elements.description;
const descCount = document.getElementById('desc-count');

// Fill the category dropdown from config.
const categorySelect = form.elements.category;
for (const c of config.categories) categorySelect.append(el('option', { value: c }, c));

let miniMap = null;
let pin = null;

function ensureMiniMap() {
  if (miniMap) {
    miniMap.invalidateSize();
    return;
  }
  miniMap = L.map('mini-map', { zoomControl: true, scrollWheelZoom: false })
    .setView(config.mapCenter, config.mapZoom);
  addTiles(miniMap);
  miniMap.on('click', (e) => placePin(e.latlng, { pan: false }));
}

function placePin(latlng, { pan = true, zoom } = {}) {
  if (!pin) {
    pin = L.marker(latlng, { icon: pinIcon({ active: true }), draggable: true, autoPan: true }).addTo(miniMap);
    pin.on('dragend', () => setHint('Pin moved. Looks good? Then you’re all set.', 'ok'));
  } else {
    pin.setLatLng(latlng);
  }
  if (pan) miniMap.setView(latlng, zoom ?? Math.max(miniMap.getZoom(), 16));
}

function setHint(text, tone = '') {
  locationHint.textContent = text;
  locationHint.dataset.tone = tone;
}

async function findAddress() {
  const q = addressInput.value.trim();
  if (!q) {
    setHint('Type your address or postcode first.', 'error');
    addressInput.focus();
    return;
  }
  findBtn.disabled = true;
  setHint('Searching…');
  try {
    const params = new URLSearchParams({ format: 'jsonv2', q, limit: '1', countrycodes: config.geocodeCountry });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'Accept-Language': 'en' },
    });
    if (!res.ok) throw new Error(`Geocoder responded ${res.status}`);
    const [hit] = await res.json();
    if (!hit) {
      setHint('We couldn’t find that address. Try a postcode, or just click the map to drop your pin.', 'error');
      return;
    }
    placePin(L.latLng(Number(hit.lat), Number(hit.lon)), { zoom: 17 });
    setHint('Found it! Drag the pin if it’s not quite in the right spot.', 'ok');
  } catch (err) {
    console.error(err);
    setHint('Address search isn’t working right now. You can click the map to drop your pin instead.', 'error');
  } finally {
    findBtn.disabled = false;
  }
}

findBtn.addEventListener('click', findAddress);
addressInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    findAddress();
  }
});

function updateCount() {
  const left = descInput.maxLength - descInput.value.length;
  descCount.textContent = `${left} characters left`;
}
descInput.addEventListener('input', updateCount);

function showError(text) {
  errorEl.textContent = text;
  errorEl.hidden = !text;
}

function resetForm() {
  form.reset();
  updateCount();
  showError('');
  setHint('Search for your address, then drag the pin to fine-tune. Or just click the map.');
  if (pin) {
    pin.remove();
    pin = null;
  }
  formView.hidden = false;
  successView.hidden = true;
}

function openDialog() {
  resetForm();
  dialog.showModal();
  // Leaflet needs the container to be visible before it can measure it.
  requestAnimationFrame(() => {
    ensureMiniMap();
    miniMap.setView(config.mapCenter, config.mapZoom);
  });
}

document.querySelectorAll('[data-open-submit]').forEach((btn) => btn.addEventListener('click', openDialog));
dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => dialog.close()));
// Close when clicking the dimmed backdrop.
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');

  if (!form.reportValidity()) return;

  // Honeypot: real people never see or fill this field.
  if (form.elements.company_fax.value) {
    formView.hidden = true;
    successView.hidden = false;
    return;
  }

  if (!pin) {
    showError('Please put your business on the map: search for your address or click the map.');
    addressInput.focus();
    return;
  }

  const website = normaliseWebsite(form.elements.website.value);
  if (website === undefined) {
    showError('That website link doesn’t look quite right. Try something like example.com or @yourinstagram.');
    form.elements.website.focus();
    return;
  }

  if (!isConfigured) {
    showError('This site isn’t connected to its database yet, so submissions can’t be saved. (Site owner: see README.)');
    return;
  }

  const { lat, lng } = pin.getLatLng();
  const row = {
    name: form.elements.name.value.trim(),
    category: categorySelect.value,
    description: descInput.value.trim(),
    website,
    contact_email: form.elements.email.value.trim(),
    address: addressInput.value.trim(),
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';
  const { error } = await supabase.from('businesses').insert(row);
  submitBtn.disabled = false;
  submitBtn.textContent = 'Submit for review';

  if (error) {
    console.error(error);
    showError('Something went wrong saving your details. Please check them and try again.');
    return;
  }
  formView.hidden = true;
  successView.hidden = false;
  successView.querySelector('button')?.focus();
});

updateCount();
