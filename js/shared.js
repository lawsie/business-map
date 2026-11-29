/* Small helpers shared by the public map, the submit form and the admin page. */

/** Build a DOM element safely (text is never parsed as HTML). */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function addTiles(map) {
  // Standard OpenStreetMap tiles (free, no key). They're softened to match the palette in styles.css.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
}

export function pinIcon({ active = false } = {}) {
  const fill = active ? '#A86A55' : '#C4806A';
  return L.divIcon({
    className: 'pin' + (active ? ' pin--active' : ''),
    html: `<svg viewBox="0 0 32 42" width="32" height="42" aria-hidden="true">
      <path d="M16 40.5S29.5 27.6 29.5 17A13.5 13.5 0 0 0 2.5 17C2.5 27.6 16 40.5 16 40.5z" fill="${fill}" stroke="#FDFAF7" stroke-width="2.5"/>
      <circle cx="16" cy="16.5" r="5.2" fill="#FDFAF7"/></svg>`,
    iconSize: [32, 42],
    iconAnchor: [16, 41],
    popupAnchor: [0, -38],
  });
}

/** Turn "@handle", "example.com" or a full URL into a proper https URL.
 *  Returns null if empty, undefined if it can't be understood. */
export function normaliseWebsite(raw) {
  let value = (raw || '').trim();
  if (!value) return null;
  if (value.startsWith('@')) value = 'https://instagram.com/' + value.slice(1);
  if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
  try {
    const url = new URL(value);
    if (!url.hostname.includes('.')) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

/** A short, readable label for a link, e.g. "instagram.com/thebakehouse". */
export function linkLabel(href) {
  try {
    const url = new URL(href);
    const path = url.pathname.replace(/\/$/, '');
    return (url.hostname.replace(/^www\./, '') + path).slice(0, 40);
  } catch {
    return href;
  }
}

/** Only allow http(s) links into the page. */
export function safeHref(href) {
  return /^https?:\/\//i.test(href || '') ? href : null;
}
