// Utilidades compartidas por todas las páginas.
async function api(method, url, body, headers = {}) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return { status: res.status, data };
}

function soles(n) { return `S/ ${Number(n).toFixed(2)}`; }

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'testid') node.dataset.testid = v;
    else if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v !== undefined && v !== null) node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) {
    if (c === null || c === undefined) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c))); // siempre texto: evita XSS
  }
  return node;
}

function showMessage(container, text, kind = 'error') {
  container.textContent = text;
  container.className = `msg ${kind}`;
}

function toast(text) {
  let t = document.getElementById('toast');
  if (!t) { t = el('div', { id: 'toast', testid: 'toast' }); document.body.append(t); }
  t.textContent = text;
  t.classList.remove('hidden');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.add('hidden'), 2500);
}

async function renderHeader() {
  const header = document.querySelector('header');
  const me = await api('GET', '/api/auth/me');
  const user = me.status === 200 ? me.data : null;
  header.innerHTML = '';
  header.append(
    el('a', { href: '/', class: 'brand', testid: 'brand' }, 'SRPQ ', el('span', {}, 'Fit'), ' Store'),
    el('nav', {},
      el('a', { href: '/', testid: 'nav-catalogo' }, 'Catálogo'),
      user ? el('a', { href: '/carrito', testid: 'nav-carrito' }, 'Carrito') : null,
      user ? el('a', { href: '/pedidos', testid: 'nav-pedidos' }, 'Mis pedidos') : null,
      user && user.role === 'Administrador' ? el('a', { href: '/admin', testid: 'nav-admin' }, 'Administración') : null,
    ),
    el('div', { class: 'user' },
      user
        ? el('span', { testid: 'greeting' }, `Hola, ${user.name.split(' ')[0]}`)
        : el('a', { href: '/login', testid: 'nav-login' }, 'Iniciar sesión'),
      user
        ? el('button', { class: 'secondary', testid: 'logout-button', onclick: async () => { await api('POST', '/api/auth/logout'); location.href = '/login'; } }, 'Cerrar sesión')
        : el('a', { href: '/registro', testid: 'nav-registro' }, 'Crear cuenta'),
    ),
  );
  return user;
}
