const KEY = 'gf-language';
const ATTRIBUTES = ['aria-label', 'placeholder', 'alt', 'title', 'data-panel-title', 'data-updated-message', 'data-error-message'];
const SKIP = 'script, style, noscript, textarea, svg text, svg g, [data-no-translate]';
const root = document.documentElement;
const saved = new WeakMap();
const squeeze = (text) => text.replace(/[\s\u00a0]+/g, ' ').replace(/[\u2018\u2019]/g, "'").trim();
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let exact;
let patterns;

function compile(pairs) {
  exact = new Map();
  patterns = [];
  for (const [en, es] of pairs) {
    const key = squeeze(en);
    if (!key.includes('{{')) {
      exact.set(key, es);
      continue;
    }
    const names = [];
    const source = key.split(/(\{\{.*?\}\})/).map((part) => {
      if (!part.startsWith('{{')) return escapeRegex(part);
      const name = part.slice(2, -2).trim();
      names.push(name);
      return name === 'phone' ? '(\\+?[\\d()\\s.-]{7,})' : '(.+?)';
    }).join('');
    patterns.push({ regex: new RegExp(`^${source}$`), names, es, size: key.replace(/\{\{.*?\}\}/g, '').length });
  }
  patterns.sort((a, b) => b.size - a.size);
}

function translate(text) {
  const key = squeeze(text);
  if (!key) return null;
  if (exact.has(key)) return exact.get(key);
  for (const { regex, names, es } of patterns) {
    const match = key.match(regex);
    if (!match) continue;
    return es.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name) => {
      const value = match[names.indexOf(name) + 1] ?? '';
      return translate(value) ?? value;
    });
  }
  return null;
}

function swap(node, slot, current, write, override) {
  const slots = saved.get(node) ?? new Map();
  if (slots.get(slot)?.es === current) return;
  const es = override ?? translate(current);
  if (es == null) return;
  const value = slot === '#text' ? current.match(/^\s*/)[0] + es + current.match(/\s*$/)[0] : es;
  if (value === current) return;
  slots.set(slot, { en: current, es: value });
  saved.set(node, slots);
  write(value);
}

function visit(node, action) {
  const start = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  if (!start?.closest) return;
  if (start.closest(SKIP)) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (item) =>
    item.nodeType === Node.ELEMENT_NODE && item.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for (let item = node; item; item = walker.nextNode()) action(item);
}

function toSpanish(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!node.data.trim()) return;
    swap(node, '#text', node.data, (value) => { node.data = value; }, node.parentElement?.dataset?.es);
    return;
  }
  for (const name of ATTRIBUTES) {
    if (node.hasAttribute(name)) swap(node, name, node.getAttribute(name), (value) => node.setAttribute(name, value));
  }
}

function toEnglish(node) {
  const slots = saved.get(node);
  if (!slots) return;
  for (const [slot, { en, es }] of slots) {
    if (slot === '#text') {
      if (node.data === es) node.data = en;
    } else if (node.getAttribute(slot) === es) {
      node.setAttribute(slot, en);
    }
  }
  saved.delete(node);
}

const observer = new MutationObserver((changes) => {
  for (const change of changes) {
    if (change.type === 'childList') {
      change.addedNodes.forEach((node) => {
        if ([Node.ELEMENT_NODE, Node.TEXT_NODE].includes(node.nodeType)) visit(node, toSpanish);
      });
      continue;
    }
    const element = change.target.nodeType === Node.TEXT_NODE ? change.target.parentElement : change.target;
    if (element && !element.closest(SKIP)) toSpanish(change.target);
  }
});

async function show(language) {
  const button = document.querySelector('[data-language-toggle]');
  if (language === 'es') {
    if (!exact) compile((await import(button.dataset.dictionary)).default);
    visit(root, toSpanish);
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });
  } else {
    observer.disconnect();
    if (exact) visit(root, toEnglish);
  }
  root.lang = language;
  document.querySelectorAll('[data-language-field]').forEach((field) => { field.value = language === 'es' ? 'Spanish' : 'English'; });
  button.textContent = language === 'es' ? 'English' : 'Español';
  button.lang = language === 'es' ? 'en' : 'es';
  button.hidden = false;
}

function stored() {
  try {
    return localStorage.getItem(KEY) === 'es' ? 'es' : 'en';
  } catch {
    return root.classList.contains('gf-lang-pending') ? 'es' : 'en';
  }
}

document.querySelector('[data-language-toggle]')?.addEventListener('click', async () => {
  const next = root.lang === 'es' ? 'en' : 'es';
  try {
    localStorage.setItem(KEY, next);
  } catch { /* Storage blocked: the choice lasts for this page. */ }
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    history.replaceState(history.state, '', url);
  }
  await show(next);
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted && stored() !== root.lang) show(stored());
});

show(stored()).catch(() => {
  root.lang = 'en';
  const button = document.querySelector('[data-language-toggle]');
  if (button) button.hidden = false;
}).finally(() => root.classList.remove('gf-lang-pending'));
