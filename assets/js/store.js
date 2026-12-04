const STORAGE_KEY = 'planingin-static-v1';
const THEME_KEY = 'planingin-theme-preference';

/** @typedef {'todo'|'in_progress'|'done'} TaskStatus */
/** @typedef {'urgent'|'high'|'medium'|'low'} Priority */
/** @typedef {{id:string,title:string,description:string,dueDate:string,dueTime:string,priority:Priority,status:TaskStatus,projectId:string|null,createdAt:string,updatedAt:string,deletedAt:string|null}} Task */
/** @typedef {{id:string,name:string,description:string,color:string,dueDate:string,status:'active'|'completed'|'archived',createdAt:string}} Project */
/** @typedef {{id:string,email:string,name:string,passwordHash:string,passwordSalt:string,profilePhoto:string|null,timezone:string,themePreference:'light'|'dark'|'system',createdAt:string}} User */
/** @typedef {{users:User[],currentUserId:string|null,workspaces:Record<string,{tasks:Task[],projects:Project[]}>}} AppState */

const uid = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
function dateKeyInTimezone(value, timezone = 'Asia/Jakarta') {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value instanceof Date ? value : new Date(value));
  const part = (type) => parts.find((item) => item.type === type)?.value || '00';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function addDaysToKey(key, offset) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset));
  return date.toISOString().slice(0, 10);
}
const today = (timezone = 'Asia/Jakarta') => dateKeyInTimezone(new Date(), timezone);
const shiftDate = (offset, timezone = 'Asia/Jakarta') => addDaysToKey(today(timezone), offset);
export function getTodayDate() { return today(getCurrentUser()?.timezone || 'Asia/Jakarta'); }
export function getOffsetDate(offset) { return shiftDate(offset, getCurrentUser()?.timezone || 'Asia/Jakarta'); }
export function getDateKeyInTimezone(value, timezone) { return dateKeyInTimezone(value, timezone || getCurrentUser()?.timezone || 'Asia/Jakarta'); }
const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { users: [], currentUserId: null, workspaces: {}, initialized: false };
    const value = JSON.parse(raw);
    if (!value || !Array.isArray(value.users) || typeof value.workspaces !== 'object') throw new Error('Format penyimpanan tidak valid.');
    return { users: value.users, currentUserId: value.currentUserId || null, workspaces: value.workspaces || {}, initialized: Boolean(value.initialized) };
  } catch (error) {
    console.warn('Planingin local data could not be read.', error);
    return { users: [], currentUserId: null, workspaces: {}, initialized: false };
  }
}

let state = readState();
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Planingin local data could not be saved.', error);
    throw new Error('Penyimpanan browser penuh atau tidak tersedia. Hapus foto yang terlalu besar atau bersihkan data browser.');
  }
}

async function hashPassword(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Browser ini tidak menyediakan Web Crypto. Buka melalui HTTPS atau localhost.');
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(String(salt)), iterations: 150000, hash: 'SHA-256' }, keyMaterial, 256);
  return [...new Uint8Array(derived)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function makeSeedWorkspace() {
  const projectA = uid();
  const projectB = uid();
  const projects = [
    { id: projectA, name: 'Pembaruan portofolio', description: 'Merapikan struktur, konten, dan tampilan portofolio.', color: 'blue', dueDate: shiftDate(8), status: 'active', createdAt: new Date().toISOString() },
    { id: projectB, name: 'Review mingguan', description: 'Mengevaluasi pekerjaan dan menyusun fokus berikutnya.', color: 'orange', dueDate: shiftDate(3), status: 'active', createdAt: new Date().toISOString() },
  ];
  const tasks = [
    { id: uid(), title: 'Finalisasi outline proyek', description: 'Periksa kembali urutan pekerjaan dan kebutuhan konten.', dueDate: today(), dueTime: '10:30', priority: 'high', status: 'in_progress', projectId: projectA, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null },
    { id: uid(), title: 'Kirim update progres', description: 'Siapkan ringkasan pekerjaan yang sudah diselesaikan.', dueDate: shiftDate(1), dueTime: '14:00', priority: 'urgent', status: 'todo', projectId: projectB, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null },
    { id: uid(), title: 'Susun fokus minggu depan', description: '', dueDate: shiftDate(4), dueTime: '', priority: 'medium', status: 'todo', projectId: projectB, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null },
    { id: uid(), title: 'Tinjau catatan proyek', description: '', dueDate: shiftDate(-1), dueTime: '09:30', priority: 'low', status: 'done', projectId: projectA, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null },
  ];
  return { projects, tasks };
}

async function ensureDemoAccount() {
  if (state.initialized) return;
  state.initialized = true;
  const salt = uid();
  const demo = {
    id: uid(), email: 'demo@planingin.id', name: 'Andra Frakuma',
    passwordSalt: salt, passwordHash: await hashPassword('Planingin2026!', salt),
    profilePhoto: null, timezone: 'Asia/Jakarta', themePreference: 'system', createdAt: new Date().toISOString(),
  };
  state.users.push(demo);
  state.workspaces[demo.id] = makeSeedWorkspace();
  persist();
}

export async function initializeStore() { await ensureDemoAccount(); }
export function getCurrentUser() { return state.users.find((user) => user.id === state.currentUserId) || null; }
export function hasSession() { return Boolean(getCurrentUser()); }
export function getWorkspace() {
  const user = getCurrentUser();
  if (!user) return { tasks: [], projects: [] };
  if (!state.workspaces[user.id]) state.workspaces[user.id] = { tasks: [], projects: [] };
  return state.workspaces[user.id];
}
export function getTasks() { return [...getWorkspace().tasks]; }
export function getProjects() { return [...getWorkspace().projects]; }

export async function registerAccount({ name, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (cleanName.length < 2 || cleanName.length > 100) throw new Error('Nama harus terdiri dari 2 sampai 100 karakter.');
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new Error('Masukkan alamat email yang valid.');
  if (String(password).length < 10) throw new Error('Kata sandi minimal 10 karakter.');
  if (state.users.some((user) => user.email === cleanEmail)) throw new Error('Email tersebut sudah terdaftar pada browser ini.');
  const salt = uid();
  const user = { id: uid(), email: cleanEmail, name: cleanName, passwordSalt: salt, passwordHash: await hashPassword(password, salt), profilePhoto: null, timezone: 'Asia/Jakarta', themePreference: 'system', createdAt: new Date().toISOString() };
  state.users.push(user);
  state.workspaces[user.id] = { tasks: [], projects: [] };
  state.currentUserId = user.id;
  persist();
  setThemePreference(user.themePreference);
  return user;
}

export async function loginAccount({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  const user = state.users.find((item) => item.email === cleanEmail);
  if (!user) throw new Error('Email atau kata sandi tidak sesuai.');
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) throw new Error('Email atau kata sandi tidak sesuai.');
  state.currentUserId = user.id;
  persist();
  setThemePreference(user.themePreference);
  return user;
}

export function logoutAccount() { state.currentUserId = null; persist(); }
export function updateProfile({ name, timezone, profilePhoto }) {
  const user = getCurrentUser();
  if (!user) throw new Error('Sesi akun tidak ditemukan. Silakan masuk kembali.');
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 100) throw new Error('Nama harus terdiri dari 2 sampai 100 karakter.');
  user.name = cleanName;
  user.timezone = timezone || user.timezone;
  if (profilePhoto !== undefined) user.profilePhoto = profilePhoto;
  persist();
  return user;
}
export function updateThemePreference(preference) {
  const user = getCurrentUser();
  const valid = ['light', 'dark', 'system'].includes(preference) ? preference : 'system';
  if (user) user.themePreference = valid;
  setThemePreference(valid);
  persist();
}
export function setThemePreference(preference) {
  try { localStorage.setItem(THEME_KEY, preference || 'system'); } catch (_) { /* local theme will remain in the current document */ }
  applyTheme(preference || 'system');
}
export function applyTheme(preference) {
  const theme = preference === 'light' || preference === 'dark'
    ? preference
    : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themePreference = preference || 'system';
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-label', theme === 'dark' ? 'Pakai mode terang' : 'Pakai mode gelap');
    button.setAttribute('title', theme === 'dark' ? 'Pakai mode terang' : 'Pakai mode gelap');
    button.innerHTML = `<i data-lucide="${theme === 'dark' ? 'sun' : 'moon'}"></i>`;
  });
  renderIcons();
}
function renderIcons() { window.lucide?.createIcons?.({ attrs: { 'stroke-width': 1.8 } }); }
export async function updatePassword({ currentPassword, newPassword }) {
  const user = getCurrentUser();
  if (!user) throw new Error('Sesi akun tidak ditemukan.');
  if (await hashPassword(currentPassword, user.passwordSalt) !== user.passwordHash) throw new Error('Kata sandi saat ini tidak sesuai.');
  if (String(newPassword).length < 10) throw new Error('Kata sandi baru minimal 10 karakter.');
  const salt = uid();
  user.passwordSalt = salt;
  user.passwordHash = await hashPassword(newPassword, salt);
  persist();
}
export async function deleteAccount({ password, confirmation }) {
  const user = getCurrentUser();
  if (!user) throw new Error('Sesi akun tidak ditemukan.');
  if (confirmation !== 'HAPUS') throw new Error('Ketik HAPUS untuk melanjutkan.');
  if (await hashPassword(password, user.passwordSalt) !== user.passwordHash) throw new Error('Kata sandi tidak sesuai. Akun tidak dihapus.');
  state.users = state.users.filter((item) => item.id !== user.id);
  delete state.workspaces[user.id];
  state.currentUserId = null;
  persist();
  return true;
}

export function saveTask(payload, taskId = null) {
  const workspace = getWorkspace();
  const title = String(payload.title || '').trim();
  if (!title || title.length > 160) throw new Error('Judul tugas wajib diisi dan maksimal 160 karakter.');
  if (payload.description && String(payload.description).length > 2000) throw new Error('Deskripsi maksimal 2.000 karakter.');
  const existing = taskId ? workspace.tasks.find((item) => item.id === taskId) : null;
  if (taskId && !existing) throw new Error('Tugas tidak ditemukan.');
  const values = {
    title, description: String(payload.description || '').trim(), dueDate: payload.dueDate || '', dueTime: payload.dueTime || '',
    priority: ['urgent', 'high', 'medium', 'low'].includes(payload.priority) ? payload.priority : 'medium',
    status: ['todo', 'in_progress', 'done'].includes(payload.status) ? payload.status : 'todo',
    projectId: workspace.projects.some((project) => project.id === payload.projectId) ? payload.projectId : null,
    updatedAt: new Date().toISOString(),
  };
  if (existing) Object.assign(existing, values);
  else workspace.tasks.unshift({ id: uid(), ...values, createdAt: new Date().toISOString(), deletedAt: null });
  persist();
}
export function toggleTask(taskId) {
  const task = getWorkspace().tasks.find((item) => item.id === taskId);
  if (!task) throw new Error('Tugas tidak ditemukan.');
  task.status = task.status === 'done' ? 'todo' : 'done';
  task.updatedAt = new Date().toISOString();
  persist();
}
export function trashTask(taskId) {
  const task = getWorkspace().tasks.find((item) => item.id === taskId);
  if (!task) throw new Error('Tugas tidak ditemukan.');
  task.deletedAt = new Date().toISOString();
  persist();
}
export function restoreTask(taskId) {
  const task = getWorkspace().tasks.find((item) => item.id === taskId);
  if (!task) throw new Error('Tugas tidak ditemukan.');
  task.deletedAt = null;
  persist();
}
export function permanentlyDeleteTask(taskId) {
  const workspace = getWorkspace();
  workspace.tasks = workspace.tasks.filter((item) => item.id !== taskId);
  persist();
}
export function emptyTrash() {
  const workspace = getWorkspace();
  workspace.tasks = workspace.tasks.filter((task) => !task.deletedAt);
  persist();
}
export function saveProject(payload, projectId = null) {
  const workspace = getWorkspace();
  const name = String(payload.name || '').trim();
  if (name.length < 2 || name.length > 90) throw new Error('Nama proyek harus terdiri dari 2 sampai 90 karakter.');
  const existing = projectId ? workspace.projects.find((item) => item.id === projectId) : null;
  if (projectId && !existing) throw new Error('Proyek tidak ditemukan.');
  const values = { name, description: String(payload.description || '').trim(), color: ['blue','orange','green','violet','rose'].includes(payload.color) ? payload.color : 'blue', dueDate: payload.dueDate || '', status: ['active','completed','archived'].includes(payload.status) ? payload.status : 'active' };
  if (existing) Object.assign(existing, values);
  else workspace.projects.unshift({ id: uid(), ...values, createdAt: new Date().toISOString() });
  persist();
}
export function deleteProject(projectId) {
  const workspace = getWorkspace();
  workspace.projects = workspace.projects.filter((project) => project.id !== projectId);
  workspace.tasks.forEach((task) => { if (task.projectId === projectId) task.projectId = null; });
  persist();
}
export function findTask(taskId) { return getWorkspace().tasks.find((task) => task.id === taskId) || null; }
export function findProject(projectId) { return getWorkspace().projects.find((project) => project.id === projectId) || null; }
export function getTaskProjectName(task) { return getProjects().find((project) => project.id === task.projectId)?.name || 'Pribadi'; }
export function resetLocalData() { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(THEME_KEY); state = { users: [], currentUserId: null, workspaces: {}, initialized: false }; }
