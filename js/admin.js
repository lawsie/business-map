import { supabase, isConfigured } from './supabase.js';
import { el, linkLabel, safeHref } from './shared.js';

const messageEl = document.getElementById('admin-message');
const loginView = document.getElementById('login-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const dashboard = document.getElementById('dashboard');
const signOutBtn = document.getElementById('sign-out');
const listEl = document.getElementById('review-list');
const tabs = [...document.querySelectorAll('.tab')];

let rows = [];
let activeStatus = 'pending';

function showMessage(text) {
  messageEl.textContent = text;
  messageEl.hidden = !text;
}

function showView(view) {
  loginView.hidden = view !== 'login';
  dashboard.hidden = view !== 'dashboard';
  signOutBtn.hidden = view === 'login';
}

async function start() {
  if (!isConfigured) {
    showMessage('This site isn’t connected to Supabase yet. Add your project URL and anon key to js/config.js (see README).');
    return;
  }
  const { data } = await supabase.auth.getSession();
  if (data.session) await enterDashboard();
  else showView('login');
}

async function enterDashboard() {
  const { data: isAdmin, error } = await supabase.rpc('is_admin');
  if (error || !isAdmin) {
    showView('dashboard');
    dashboard.hidden = true;
    showMessage('You’re signed in, but this account isn’t set up as an approver yet. See “Add an approver” in the README.');
    return;
  }
  showMessage('');
  showView('dashboard');
  await loadRows();
}

async function loadRows() {
  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error(error);
    showMessage('Couldn’t load submissions. Please refresh the page.');
    return;
  }
  rows = data;
  render();
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function setStatus(row, status) {
  const { error } = await supabase
    .from('businesses')
    .update({ status, reviewed_at: status === 'pending' ? null : new Date().toISOString() })
    .eq('id', row.id);
  if (error) {
    console.error(error);
    showMessage('That didn’t save. Please try again.');
    return;
  }
  row.status = status;
  showMessage('');
  render();
}

async function remove(row) {
  if (!confirm(`Permanently delete “${row.name}”? This can’t be undone.`)) return;
  const { error } = await supabase.from('businesses').delete().eq('id', row.id);
  if (error) {
    console.error(error);
    showMessage('Couldn’t delete that. Please try again.');
    return;
  }
  rows = rows.filter((r) => r.id !== row.id);
  render();
}

function actionsFor(row) {
  const btn = (label, cls, fn) => el('button', { type: 'button', class: `btn btn-sm ${cls}`, onclick: fn }, label);
  switch (row.status) {
    case 'pending':
      return [
        btn('Approve', 'btn-primary', () => setStatus(row, 'approved')),
        btn('Reject', 'btn-outline', () => setStatus(row, 'rejected')),
      ];
    case 'approved':
      return [
        btn('Unpublish', 'btn-outline', () => setStatus(row, 'pending')),
        btn('Delete', 'btn-danger', () => remove(row)),
      ];
    default:
      return [
        btn('Move back to pending', 'btn-outline', () => setStatus(row, 'pending')),
        btn('Delete', 'btn-danger', () => remove(row)),
      ];
  }
}

function card(row) {
  const href = safeHref(row.website);
  const mapHref = `https://www.openstreetmap.org/?mlat=${row.lat}&mlon=${row.lng}#map=17/${row.lat}/${row.lng}`;
  return el(
    'article',
    { class: 'review-card' },
    el('span', { class: 'tag' }, row.category),
    el('h3', {}, row.name),
    el('p', {}, row.description),
    el(
      'dl',
      { class: 'review-meta' },
      el('dt', {}, 'Website'),
      el('dd', {}, href ? el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, linkLabel(href)) : '—'),
      el('dt', {}, 'Email'),
      el('dd', {}, el('a', { href: `mailto:${row.contact_email}` }, row.contact_email)),
      el('dt', {}, 'Address'),
      el('dd', {}, row.address, ' · ', el('a', { href: mapHref, target: '_blank', rel: 'noopener noreferrer' }, 'check pin ↗')),
      el('dt', {}, 'Submitted'),
      el('dd', {}, formatDate(row.created_at)),
    ),
    el('div', { class: 'review-actions' }, actionsFor(row)),
  );
}

const emptyText = {
  pending: 'All caught up! No submissions waiting for review.',
  approved: 'No businesses are live on the map yet.',
  rejected: 'Nothing rejected.',
};

function render() {
  for (const status of ['pending', 'approved', 'rejected']) {
    document.querySelector(`[data-count="${status}"]`).textContent = rows.filter((r) => r.status === status).length;
  }
  for (const tab of tabs) tab.setAttribute('aria-selected', String(tab.dataset.status === activeStatus));

  const visible = rows.filter((r) => r.status === activeStatus);
  listEl.replaceChildren(
    ...(visible.length ? visible.map(card) : [el('div', { class: 'admin-empty' }, emptyText[activeStatus])]),
  );
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    activeStatus = tab.dataset.status;
    render();
  });
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  const submit = loginForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  const { error } = await supabase.auth.signInWithPassword({
    email: loginForm.elements.email.value.trim(),
    password: loginForm.elements.password.value,
  });
  submit.disabled = false;
  if (error) {
    loginError.textContent = 'That email and password didn’t work.';
    loginError.hidden = false;
    return;
  }
  loginForm.reset();
  await enterDashboard();
});

signOutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  rows = [];
  listEl.replaceChildren();
  showMessage('');
  showView('login');
});

start();
