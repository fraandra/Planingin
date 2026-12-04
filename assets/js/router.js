export function readRoute() {
  const raw = location.hash.startsWith('#') ? location.hash.slice(1) : '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = `/${pathPart.replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '/');
  return { path, query: new URLSearchParams(queryPart) };
}
export function navigate(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  location.hash = `#${normalized}`;
}
export function href(path = '/') { return `#${path.startsWith('/') ? path : `/${path}`}`; }
export function onRouteChange(callback) { window.addEventListener('hashchange', callback); }
