import { readRoute, navigate, onRouteChange } from './router.js';
import {
  initializeStore, getCurrentUser, hasSession, loginAccount, registerAccount, logoutAccount,
  setThemePreference, updateThemePreference, applyTheme, updateProfile, updatePassword, deleteAccount,
  saveTask, toggleTask, trashTask, restoreTask, permanentlyDeleteTask, emptyTrash,
  saveProject, deleteProject, findTask, findProject,
} from './store.js';
import {
  landingView, loginView, registerView, forgotPasswordView, appShell, dashboardView,
  tasksView, taskFormView, projectsView, projectFormView, projectDetailView,
  calendarView, trashView, analyticsView, settingsView, notFoundView,
} from './views.js';

const app = document.getElementById('app');
const toastRegion = document.getElementById('toast-region');
let renderToken = 0;
let photoPreviewUrl = null;

function toast(message, type = 'success') {
  const node = document.createElement('div');
  node.className = `toast-item ${type}`;
  node.textContent = message;
  toastRegion.append(node);
  window.setTimeout(() => node.remove(), 4200);
}
function renderIcons() {
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    const dark = document.documentElement.dataset.theme === 'dark';
    button.setAttribute('aria-label', dark ? 'Pakai mode terang' : 'Pakai mode gelap');
    button.setAttribute('title', dark ? 'Pakai mode terang' : 'Pakai mode gelap');
    button.innerHTML = `<i data-lucide="${dark ? 'sun' : 'moon'}"></i>`;
  });
  window.lucide?.createIcons?.({ attrs: { 'stroke-width': 1.8 } });
}
function setBusy(form, busy) {
  const submit = form.querySelector('button[type="submit"]');
  if (!submit) return;
  submit.disabled = busy;
  submit.setAttribute('aria-busy', String(busy));
  submit.classList.toggle('is-submitting', busy);
  if (busy) {
    submit.dataset.originalMarkup = submit.innerHTML;
    submit.innerHTML = '<span class="submit-spinner" aria-hidden="true"></span>Menyimpan…';
  } else if (submit.dataset.originalMarkup) {
    submit.innerHTML = submit.dataset.originalMarkup;
    delete submit.dataset.originalMarkup;
    renderIcons();
  }
}
function showFormError(form, message) {
  let alert = form.querySelector('[data-form-error]');
  if (!alert) {
    alert = document.createElement('div');
    alert.className = 'form-alert';
    alert.setAttribute('role', 'alert');
    alert.dataset.formError = 'true';
    form.prepend(alert);
  }
  alert.textContent = message;
}
function clearFormError(form) { form.querySelector('[data-form-error]')?.remove(); }
function activeTitle(route) {
  if (route.path === '/dashboard') return ['Ringkasan','dashboard'];
  if (route.path === '/tasks/today') return ['Hari ini','today'];
  if (route.path === '/tasks/upcoming') return ['Mendatang','upcoming'];
  if (route.path === '/tasks/completed') return ['Selesai','completed'];
  if (route.path.startsWith('/tasks')) return [route.path.includes('/new')?'Tugas baru':route.path.includes('/edit/')?'Ubah tugas':'Tugasku','tasks'];
  if (route.path.startsWith('/projects')) return [route.path.includes('/new')?'Proyek baru':route.path.includes('/edit/')?'Ubah proyek':'Proyek','projects'];
  if (route.path === '/calendar') return ['Kalender','calendar'];
  if (route.path === '/trash') return ['Tempat sampah','trash'];
  if (route.path === '/analytics') return ['Statistik','analytics'];
  if (route.path === '/settings') return ['Pengaturan','settings'];
  return ['Ruang kerja','dashboard'];
}

async function render() {
  const token = ++renderToken;
  const route = readRoute();
  let content = '';
  if (route.path === '/' || route.path === '/home') {
    content = await landingView();
    if (token !== renderToken) return;
    app.innerHTML = content;
    document.body.className = 'public-body';
    document.title = 'Planingin — Rencanakan • Kerjakan • Capai';
    renderIcons();
    return;
  }
  if (route.path === '/login') {
    if (hasSession()) { navigate('/dashboard'); return; }
    content = loginView();
    app.innerHTML = content;
    document.body.className = 'auth-body';
    document.title = 'Masuk · Planingin';
    renderIcons();
    return;
  }
  if (route.path === '/register') {
    if (hasSession()) { navigate('/dashboard'); return; }
    app.innerHTML = registerView();
    document.body.className = 'auth-body';
    document.title = 'Buat akun · Planingin';
    renderIcons();
    return;
  }
  if (route.path === '/forgot-password') {
    app.innerHTML = forgotPasswordView();
    document.body.className = 'auth-body';
    document.title = 'Pemulihan akun · Planingin';
    renderIcons();
    return;
  }
  if (route.path === '/logout') {
    logoutAccount();
    setThemePreference('system');
    navigate('/');
    toast('Kamu sudah keluar dari akun.');
    return;
  }
  const user = getCurrentUser();
  if (!user) { navigate('/login'); toast('Masuk terlebih dahulu untuk membuka ruang kerja.', 'error'); return; }
  const [title, active] = activeTitle(route);
  if (route.path === '/dashboard') content = dashboardView(user);
  else if (route.path === '/tasks' || route.path === '/tasks/today' || route.path === '/tasks/upcoming' || route.path === '/tasks/completed' || route.path === '/tasks/board') content = tasksView(route);
  else if (route.path === '/tasks/new') content = taskFormView();
  else if (route.path.startsWith('/tasks/edit/')) content = taskFormView(route.path.split('/').at(-1));
  else if (route.path === '/projects') content = projectsView();
  else if (route.path === '/projects/new') content = projectFormView();
  else if (route.path.startsWith('/projects/edit/')) content = projectFormView(route.path.split('/').at(-1));
  else if (/^\/projects\/[^/]+$/.test(route.path)) content = projectDetailView(route.path.split('/').at(-1));
  else if (route.path === '/calendar') content = calendarView(route);
  else if (route.path === '/trash') content = trashView();
  else if (route.path === '/analytics') content = analyticsView();
  else if (route.path === '/settings') content = settingsView(user);
  else content = notFoundView();
  if (token !== renderToken) return;
  app.innerHTML = appShell(user, title, active, content);
  document.body.className = 'app-body';
  document.title = `${title} · Planingin`;
  renderIcons();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function formValues(form) {
  const values = Object.fromEntries(new FormData(form).entries());
  return values;
}
function validateEmail(email) { return /^\S+@\S+\.\S+$/.test(String(email || '').trim()); }

async function compressProfilePhoto(file) {
  if (!file) return null;
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Gunakan file JPG, PNG, atau WEBP.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran foto maksimal 2 MB.');
  const image = await createImageBitmap(file);
  const maxDimension = 512;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Foto tidak dapat diproses oleh browser.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close?.();
  return canvas.toDataURL('image/webp', 0.84);
}

async function handleSubmit(event) {
  const form = event.target.closest('form[data-action]');
  if (!form) return;
  event.preventDefault();
  clearFormError(form);
  const action = form.dataset.action;
  const values = formValues(form);
  setBusy(form, true);
  try {
    if (action === 'login') {
      if (!validateEmail(values.email) || !values.password) throw new Error('Masukkan email dan kata sandi yang valid.');
      await loginAccount(values);
      navigate('/dashboard');
      toast('Kamu berhasil masuk.');
    } else if (action === 'register') {
      if (values.password !== values.passwordConfirm) throw new Error('Ulangi kata sandi dengan benar.');
      await registerAccount(values);
      navigate('/dashboard');
      toast('Akun berhasil dibuat.');
    } else if (action === 'save-task') {
      saveTask(values, form.dataset.taskId || null);
      navigate('/tasks');
      toast(form.dataset.taskId ? 'Perubahan tugas disimpan.' : 'Tugas baru ditambahkan.');
    } else if (action === 'save-project') {
      saveProject(values, form.dataset.projectId || null);
      navigate('/projects');
      toast(form.dataset.projectId ? 'Perubahan proyek disimpan.' : 'Proyek baru ditambahkan.');
    } else if (action === 'profile') {
      const photoInput = form.querySelector('[name="profilePhoto"]');
      const removePhoto = form.querySelector('[name="removePhoto"]')?.checked;
      let profilePhoto;
      if (removePhoto) profilePhoto = null;
      else if (photoInput?.files?.[0]) profilePhoto = await compressProfilePhoto(photoInput.files[0]);
      updateProfile({ name: values.name, timezone: values.timezone, ...(profilePhoto !== undefined ? { profilePhoto } : {}) });
      await render();
      if (photoPreviewUrl) { URL.revokeObjectURL(photoPreviewUrl); photoPreviewUrl = null; }
      toast('Profil berhasil disimpan.');
    } else if (action === 'theme') {
      updateThemePreference(values.themePreference || 'system');
      await render();
      toast('Preferensi tampilan disimpan.');
    } else if (action === 'password') {
      if (values.newPassword !== values.confirmPassword) throw new Error('Ulangi kata sandi baru dengan benar.');
      await updatePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      form.reset();
      toast('Kata sandi berhasil diubah.');
    } else if (action === 'delete-account') {
      if (!window.confirm('Akun, tugas, proyek, dan foto profil akan dihapus dari browser ini. Tindakan ini tidak dapat dibatalkan. Lanjutkan?')) { setBusy(form, false); return; }
      await deleteAccount({ password: values.password, confirmation: values.confirmation });
      setThemePreference('system');
      navigate('/');
      toast('Akun dan seluruh data lokal telah dihapus.');
    } else if (action === 'filter-tasks') {
      const params = new URLSearchParams();
      if (values.q) params.set('q', values.q);
      if (values.priority) params.set('priority', values.priority);
      if (values.status) params.set('status', values.status);
      navigate(`/tasks${params.size ? `?${params.toString()}` : ''}`);
    }
  } catch (error) {
    showFormError(form, error instanceof Error ? error.message : 'Terjadi kesalahan. Coba kembali.');
    setBusy(form, false);
  }
}

async function handleClick(event) {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !anchor.getAttribute('href').startsWith('#/')) {
    const targetId = anchor.getAttribute('href').slice(1);
    const target = targetId && document.getElementById(targetId);
    if (target) { event.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  const themeButton = event.target.closest('[data-theme-toggle]');
  if (themeButton) {
    event.preventDefault();
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    if (getCurrentUser()) updateThemePreference(next); else setThemePreference(next);
    return;
  }
  const toggle = event.target.closest('[data-toggle-task]');
  if (toggle) { try { toggleTask(toggle.dataset.toggleTask); await render(); toast('Status tugas diperbarui.'); } catch (error) { toast(error.message, 'error'); } return; }
  const cycle = event.target.closest('[data-cycle-status]');
  if (cycle) {
    const task = findTask(cycle.dataset.cycleStatus);
    if (task) { const next = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo'; saveTask({ ...task, status: next }, task.id); await render(); }
    return;
  }
  const moveToTrash = event.target.closest('[data-trash-task]');
  if (moveToTrash) {
    if (!window.confirm('Pindahkan tugas ini ke tempat sampah?')) return;
    try { trashTask(moveToTrash.dataset.trashTask); await render(); toast('Tugas dipindahkan ke tempat sampah.'); } catch (error) { toast(error.message,'error'); }
    return;
  }
  const restore = event.target.closest('[data-restore-task]');
  if (restore) { restoreTask(restore.dataset.restoreTask); await render(); toast('Tugas berhasil dipulihkan.'); return; }
  const permanent = event.target.closest('[data-delete-task-permanently]');
  if (permanent) { if (!window.confirm('Hapus tugas ini secara permanen?')) return; permanentlyDeleteTask(permanent.dataset.deleteTaskPermanently); await render(); toast('Tugas dihapus permanen.'); return; }
  const empty = event.target.closest('[data-empty-trash]');
  if (empty) { if (!window.confirm('Kosongkan seluruh isi tempat sampah?')) return; emptyTrash(); await render(); toast('Tempat sampah berhasil dikosongkan.'); return; }
  const deleteProjectButton = event.target.closest('[data-delete-project]');
  if (deleteProjectButton) { if (!window.confirm('Hapus proyek ini? Tugas terkait tetap tersimpan sebagai tugas pribadi.')) return; deleteProject(deleteProjectButton.dataset.deleteProject); await render(); toast('Proyek dihapus.'); return; }
  const actionButton = event.target.closest('[data-action-click]');
  if (actionButton) {
    const action = actionButton.dataset.actionClick;
    if (action === 'logout') {
      if (!window.confirm('Keluar dari ruang kerja sekarang?')) return;
      logoutAccount();
      navigate('/');
      toast('Kamu sudah keluar dari akun.');
    } else if (action === 'open-mobile-nav') {
      document.getElementById('mobile-sidebar')?.classList.add('is-open');
      document.querySelector('.mobile-sidebar-backdrop')?.classList.add('is-open');
    } else if (action === 'close-mobile-nav') {
      document.getElementById('mobile-sidebar')?.classList.remove('is-open');
      document.querySelector('.mobile-sidebar-backdrop')?.classList.remove('is-open');
    }
  }
}

function handleChange(event) {
  const input = event.target;
  if (input.matches('[data-profile-photo-input]')) {
    const file = input.files?.[0];
    if (!file) return;
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    photoPreviewUrl = URL.createObjectURL(file);
    const image = document.querySelector('[data-profile-avatar-image]');
    const fallback = document.querySelector('[data-profile-avatar-fallback]');
    if (image) { image.src = photoPreviewUrl; image.hidden = false; }
    if (fallback) fallback.hidden = true;
    const remove = document.querySelector('[data-profile-photo-remove]');
    if (remove) remove.checked = false;
  }
  if (input.matches('[data-profile-photo-remove]')) {
    const image = document.querySelector('[data-profile-avatar-image]');
    const fallback = document.querySelector('[data-profile-avatar-fallback]');
    if (input.checked) {
      if (image) image.hidden = true;
      if (fallback) fallback.hidden = false;
    } else {
      if (image) image.hidden = false;
      if (fallback) fallback.hidden = true;
    }
  }
}

function handleKeydown(event) {
  if (event.target.matches('[data-global-search]') && event.key === 'Enter') {
    event.preventDefault();
    const query = event.target.value.trim();
    navigate(`/tasks${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  }
  if (event.key === 'Escape') {
    document.getElementById('mobile-sidebar')?.classList.remove('is-open');
    document.querySelector('.mobile-sidebar-backdrop')?.classList.remove('is-open');
  }
}

document.addEventListener('submit', handleSubmit);
document.addEventListener('click', handleClick);
document.addEventListener('change', handleChange);
document.addEventListener('keydown', handleKeydown);
onRouteChange(() => { render(); });

try {
  await initializeStore();
  applyTheme(localStorage.getItem('planingin-theme-preference') || getCurrentUser()?.themePreference || 'system');
  await render();
} catch (error) {
  console.error(error);
  app.innerHTML = `<main class="error-page"><h1>Ruang kerja belum siap.</h1><p>${String(error.message || 'Terjadi kesalahan ketika memuat aplikasi.')}</p><button class="btn-primary-app" onclick="location.reload()">Coba lagi</button></main>`;
}
