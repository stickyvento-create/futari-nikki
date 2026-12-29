import { title, firebaseConfig } from './config.js';
import { drawIcon } from './icons.js';

const { createStore } = await import(firebaseConfig.apiKey ? './store.js' : './demo.js');
const store = createStore(firebaseConfig);

const $ = (id) => document.getElementById(id);
const PAGE = { home: 20, person: 60 };   // 一度に読む件数
const MAX_SIDE = 1280;                   // 写真の長辺（px）
const MAX_BYTES = 300 * 1024;            // 1枚の上限。無料枠に3,000枚くらい入る

let user = null;                 // { uid }
let me = null;                   // 自分の席。'first' か 'second'（登録した順）
let members = null;              // { first: { name, color, photo }, second: … }
let joining = null;              // 登録の途中だけ { taken: 相手の色 }
let view = 'home';               // 'home' | 'me' | 'partner'
let posts = null;                // 新しい順。null は読み込み中
let shown = PAGE.home;
let stopMembers = () => {};
let stopPosts = () => {};
let draft = null;                // { blob, w, h, url, text }
let opened = null;               // 一覧から開いている投稿のID
let removing = null;
let stick = true;                // 一番下（最新）を見ているあいだは true
let addingOlder = false;         // 「もっと前を見る」の読み込み中
const nodes = new Map();         // 投稿ID → ホームの部品
const photoUrls = new Map();     // 投稿ID → 写真のURL

document.title = title;
document.querySelectorAll('.js-title').forEach((el) => { el.textContent = title; });

const other = (color) => (color === 'orange' ? 'blue' : 'orange');
const colorName = (color) => (color === 'orange' ? 'オレンジ' : '青');
const partnerSeat = () => (me === 'first' ? 'second' : 'first');
const seatOf = (which) => (which === 'me' ? me : partnerSeat());
const colorOf = (seat) => members[seat]?.color ?? other(members[me].color);

function setColor(el, color) {
  el.classList.toggle('is-orange', color === 'orange');
  el.classList.toggle('is-blue', color === 'blue');
}

/* ---------- 入り口：ログインと新規登録 ---------- */

let mode = 'login';

function setMode(next) {
  mode = next;
  const isNew = mode === 'signup';
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  $('account-go').textContent = isNew ? 'アカウントをつくる' : 'ログインする';
  $('password').autocomplete = isNew ? 'new-password' : 'current-password';
  for (const id of ['id-hint', 'password-hint']) $(id).hidden = !isNew;
  $('keep-note').hidden = !isNew || store.isDemo;
  $('account-error').textContent = '';
}
document.querySelectorAll('[data-mode]').forEach((button) => {
  button.addEventListener('click', () => setMode(button.dataset.mode));
});
setMode('login');

// part: 'form'（入力）| 'message'（案内文）| null（見出しだけ）
function showGate(part, message = '') {
  $('diary').hidden = true;
  $('gate').hidden = false;
  $('account').hidden = part !== 'form';
  $('gate-message').hidden = part !== 'message';
  $('gate-text').textContent = message;
  setColor(document.body, null);
  document.body.classList.remove('is-person');
}

store.onUser((next) => {
  stopMembers(); stopPosts();
  user = next; me = null; members = null; posts = null; joining = null;
  nodes.clear();
  document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
  if (user) enter(); else showGate('form');
});

// ログインした人の席を確かめて、日記・登録・案内のどれかを開く
async function enter() {
  const entering = user;
  if ($('diary').hidden) showGate(null);
  let seats;
  try {
    seats = await store.seats();
  } catch {
    if (user === entering) showGate('message', '読み込めませんでした。電波を確認してください。');
    return;
  }
  if (user !== entering) return;
  if (seats.mine) {
    me = seats.mine;
    openDiary();
  } else if (seats.open) {
    joining = { taken: seats.taken };
    openProfile();
  } else {
    showGate('message', 'この日記は、もう二人そろっています。\n登録したときのアカウントでログインしてください。');
  }
}

const accountErrors = {
  'auth/network-request-failed': '通信できませんでした。電波を確認してください。',
  'auth/email-already-in-use': 'このIDはもう使われています。\n自分のIDなら「ログイン」から、ちがうなら別のIDにしてください。',
  'auth/weak-password': 'パスワードは6文字以上にしてください。',
  'auth/too-many-requests': '続けて失敗したため止められています。少し待ってから試してください。',
  'auth/operation-not-allowed': 'Firebaseで「メール/パスワード」のログインを有効にしてください。',
  'auth/configuration-not-found': 'Firebaseで Authentication を始めてください。',
};

$('account').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('account-error').textContent = '';
  const id = $('account-id').value.trim().toLowerCase();   // 大文字と小文字は区別しない
  if (!/^[a-z0-9_-]{3,20}$/.test(id)) {
    $('account-error').textContent = 'IDは半角の英数字で、3〜20文字にしてください。';
    return;
  }
  $('account-go').disabled = true;
  try {
    await (mode === 'signup' ? store.signUp : store.login)(id, $('password').value);
    $('password').value = '';
  } catch (error) {
    $('account-error').textContent = accountErrors[error.code]
      ?? (mode === 'signup' ? '登録できませんでした。もう一度試してください。' : 'IDかパスワードが違います。');
  }
  $('account-go').disabled = false;
});

function logout() {
  stopMembers(); stopPosts();
  store.logout();
}
$('logout').addEventListener('click', logout);
$('gate-logout').addEventListener('click', logout);
$('gate-retry').addEventListener('click', enter);

function openDiary() {
  let first = true;
  stopMembers();
  stopMembers = store.watchMembers((map) => {
    if (!map[me]) return;
    members = map;
    renderMembers();
    if (!first) { render(); return; }
    first = false;
    $('gate').hidden = true;
    $('diary').hidden = false;
    openView();
  }, showWatchError);
}

/* ---------- プロフィール ---------- */

function renderMembers() {
  const mine = members[me];
  const partner = members[partnerSeat()];
  for (const id of ['write', 'composer', 'profile', 'confirm']) setColor($(id), mine.color);
  for (const [tab, color, member] of [[$('tab-me'), mine.color, mine], [$('tab-partner'), other(mine.color), partner]]) {
    setColor(tab, color);
    drawIcon(tab.firstElementChild, member ?? { color });
    tab.firstElementChild.classList.toggle('absent', !member);
  }
  $('tab-partner').lastElementChild.textContent = partner?.name ?? '相手';
}

let crop = null;                 // 選び直したアイコン写真 { img, zoom, x, y }

// joining があれば最初の登録、なければ編集
function openProfile() {
  const mine = members?.[me];
  const { name, color } = $('profile-form').elements;
  const current = mine?.color ?? (joining.taken && other(joining.taken));
  name.value = mine?.name ?? '';
  for (const radio of color) radio.checked = radio.value === current;
  $('profile-title').textContent = joining ? 'プロフィールをつくる' : 'プロフィールを編集';
  $('profile-go').textContent = joining ? 'はじめる' : '保存する';
  $('profile-cancel').hidden = Boolean(joining);
  $('profile-error').textContent = '';
  crop = null;
  renderIconEdit();
  $('profile').showModal();
}

function renderIconEdit() {
  const { name, color } = $('profile-form').elements;
  const photo = members?.[me]?.photo;
  setColor($('profile'), color.value);
  drawIcon($('profile-face'), { name: name.value, color: color.value, photo });
  $('profile-face').hidden = Boolean(crop);
  for (const id of ['crop', 'zoom-row', 'crop-note']) $(id).hidden = !crop;
  $('icon-pick').textContent = crop || photo ? '写真を変える' : 'アイコンの写真を選ぶ';
  if (crop) drawCrop();

  // 色は2つだけなので、相手の色を選ぶと入れかわる
  const partner = joining ? { name: '相手', color: joining.taken } : members[partnerSeat()];
  $('color-note').textContent = !partner?.color ? ''
    : color.value === partner.color ? `${partner.name}の色は${colorName(other(partner.color))}に変わります`
      : `${colorName(partner.color)}は${partner.name}の色です。選ぶと入れかわります`;
}
$('profile-form').addEventListener('input', renderIconEdit);

// 正方形の枠に写真を描く。枠からはみ出して余白が出ないように位置を止める
function drawCrop() {
  const canvas = $('crop');
  const size = canvas.width;
  const { img } = crop;
  const scale = (size / Math.min(img.naturalWidth, img.naturalHeight)) * crop.zoom;
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const clamp = (value, room) => Math.max(-room, Math.min(room, value));
  crop.x = clamp(crop.x, (w - size) / 2);
  crop.y = clamp(crop.y, (h - size) / 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, (size - w) / 2 + crop.x, (size - h) / 2 + crop.y, w, h);
}

$('icon-pick').addEventListener('click', () => $('icon-file').click());
$('icon-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    crop = { img, zoom: 1, x: 0, y: 0 };
    $('zoom').value = 1;
    $('profile-error').textContent = '';
    renderIconEdit();
  } catch {
    $('profile-error').textContent = 'この写真は読み込めませんでした。別の写真を選んでください。';
  }
});

$('zoom').addEventListener('input', () => {
  const zoom = Number($('zoom').value);
  crop.x *= zoom / crop.zoom;
  crop.y *= zoom / crop.zoom;
  crop.zoom = zoom;
});
let grip = null;                 // 指の位置
$('crop').addEventListener('pointerdown', (event) => {
  event.target.setPointerCapture(event.pointerId);
  grip = { x: event.clientX, y: event.clientY };
});
$('crop').addEventListener('pointermove', (event) => {
  const canvas = event.target;
  if (!crop || !canvas.hasPointerCapture(event.pointerId)) return;
  const ratio = canvas.width / canvas.clientWidth;
  crop.x += (event.clientX - grip.x) * ratio;
  crop.y += (event.clientY - grip.y) * ratio;
  grip = { x: event.clientX, y: event.clientY };
  drawCrop();
});


$('edit').addEventListener('click', openProfile);
$('profile').addEventListener('cancel', (event) => { if (joining) event.preventDefault(); });

$('profile-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const { name, color } = event.target.elements;
  if (!name.value.trim()) return;
  const member = {
    name: name.value.trim(),
    color: color.value,
    photo: crop ? $('crop').toDataURL('image/jpeg', 0.82) : members?.[me]?.photo ?? '',
  };
  $('profile-go').disabled = true;
  try {
    if (joining) {
      me = await store.join(member);
      joining = null;
      $('profile').close();
      openDiary();
    } else {
      await store.saveMember(member);
      $('profile').close();
    }
  } catch (error) {
    if (joining && error.code === 'permission-denied') {
      $('profile').close();
      enter();
    } else {
      $('profile-error').textContent = '保存できませんでした。もう一度押してください。';
    }
  }
  $('profile-go').disabled = false;
});

/* ---------- 画面の切り替え ---------- */

window.addEventListener('hashchange', () => { if (members) openView(); });
$('tab-home').addEventListener('click', () => { if (view === 'home') toBottom(); });

function openView() {
  const wanted = location.hash.slice(1);
  view = ['me', 'partner'].includes(wanted) ? wanted : 'home';
  const isPerson = view !== 'home';
  posts = null;
  shown = isPerson ? PAGE.person : PAGE.home;
  document.body.classList.toggle('is-person', isPerson);
  $('home-head').hidden = isPerson;
  $('person-head').hidden = !isPerson;
  $('person-count').textContent = '';
  for (const id of ['tab-home', 'tab-me', 'tab-partner']) {
    if (id === `tab-${view}`) $(id).setAttribute('aria-current', 'page');
    else $(id).removeAttribute('aria-current');
  }
  $('feed').replaceChildren();
  stick = true;
  render();
  watchPosts();
}

function watchPosts() {
  stopPosts();
  const by = view === 'home' ? null : seatOf(view);
  stopPosts = store.watchPosts({ count: shown, by }, (list) => {
    posts = list;
    render();
    if (by) renderCount(by);
  }, showWatchError);
}

$('more').addEventListener('click', () => {
  stick = false;
  addingOlder = true;
  shown += PAGE[view] ?? PAGE.person;
  watchPosts();
});

function showWatchError() {
  $('notice').hidden = false;
  $('notice').textContent = '読み込めませんでした。\n電波を確認して、開き直してください。';
}

function render() {
  if (!members) return;
  const fromBottom = root.scrollHeight - scrollY;
  const isPerson = view !== 'home';
  const person = isPerson ? members[seatOf(view)] : null;
  const isMine = view === 'me';
  setColor(document.body, isPerson ? colorOf(seatOf(view)) : null);
  if (isPerson) {
    drawIcon($('person-face'), person ?? { color: colorOf(seatOf(view)) });
    $('person-face').classList.toggle('absent', !person);
    $('person-name').textContent = person?.name ?? '相手';
    $('edit').hidden = !isMine;
  }

  const list = posts ?? [];
  $('notice').hidden = isPerson && !person ? false : !posts || list.length > 0;
  $('notice').textContent = isPerson && !person
    ? 'まだ登録していません。\nこのページのアドレスを送って、\n「新規登録」してもらってください。'
    : isPerson && !isMine ? 'まだ投稿がありません。'
      : 'まだ投稿がありません。\n「投稿する」から最初の1枚をどうぞ。';
  $('more').hidden = list.length < shown;

  const oldestFirst = [...list].reverse();
  if (isPerson) renderGrid(oldestFirst); else renderHome(oldestFirst);
  if (stick) toBottom();
  else if (addingOlder) scrollTo(0, root.scrollHeight - fromBottom);   // 見ていた場所を保つ
  addingOlder = false;
}

/* ---------- 一番下が最新 ---------- */

const root = document.documentElement;
const toBottom = () => scrollTo(0, root.scrollHeight);
window.addEventListener('scroll', () => {
  const below = root.scrollHeight - innerHeight - scrollY;
  stick = below < 80;
  $('latest').hidden = view !== 'home' || below < innerHeight;
}, { passive: true });
new ResizeObserver(() => { if (stick) toBottom(); }).observe($('feed'));
$('latest').addEventListener('click', toBottom);

/* ---------- ホーム ---------- */

const dayKey = (date) => date.toLocaleDateString('sv');
const yearLabel = (date) => (date.getFullYear() === new Date().getFullYear() ? '' : `${date.getFullYear()}年`);
const weekday = new Intl.DateTimeFormat('ja-JP', { weekday: 'short' });
const clock = new Intl.DateTimeFormat('ja-JP', { hour: 'numeric', minute: '2-digit' });
const dateLabel = (date) => `${yearLabel(date)}${date.getMonth() + 1}月${date.getDate()}日（${weekday.format(date)}）`;

function renderHome(list) {
  const parts = [];
  let last = '';
  for (const post of list) {
    const key = dayKey(post.createdAt);
    if (key !== last) { parts.push(dayHeading(post.createdAt)); last = key; }
    if (!nodes.has(post.id)) nodes.set(post.id, buildPost(post));
    parts.push(updatePost(nodes.get(post.id), post));
  }
  $('feed').replaceChildren(...parts);
}

function dayHeading(date) {
  const heading = document.createElement('h2');
  heading.className = 'day';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const near = { [dayKey(yesterday)]: 'きのう', [dayKey(new Date())]: 'きょう' }[dayKey(date)];
  if (!near) { heading.textContent = dateLabel(date); return heading; }
  const small = document.createElement('small');
  small.textContent = dateLabel(date);
  heading.append(near, small);
  return heading;
}

function buildPost(post) {
  const node = document.createElement('article');
  node.innerHTML = `
    <div class="who"><span class="face" aria-hidden="true"></span><span class="name"></span><span class="time"></span></div>
    <img class="photo">
    <p class="text"></p>`;
  node.className = 'post';
  node.dataset.id = post.id;
  const img = node.querySelector('.photo');
  img.width = post.w;
  img.height = post.h;
  img.style.aspectRatio = `${post.w} / ${post.h}`;
  img.style.width = `min(100%, calc(58svh * ${post.w / post.h}))`;   // 縦長でも1画面に収める
  if (post.by === me) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '消す';
    remove.addEventListener('click', () => { removing = post.id; $('confirm').showModal(); });
    node.querySelector('.who').append(remove);
  }
  return node;
}

function updatePost(node, post) {
  const author = members[post.by] ?? { name: '', color: colorOf(post.by) };
  setColor(node, author.color);
  drawIcon(node.querySelector('.face'), author);
  node.querySelector('.photo').alt = post.text || `${author.name}の写真`;
  node.querySelector('.text').textContent = post.text;
  node.querySelector('.name').textContent = author.name;
  node.querySelector('.time').textContent = post.pending ? '送信中…' : clock.format(post.createdAt);
  if (!node.querySelector('.photo').src) lazy.observe(node);
  return node;
}

/* ---------- それぞれのページ ---------- */

async function renderCount(by) {
  const count = await store.countPosts(by).catch(() => null);
  if (count !== null && view !== 'home' && seatOf(view) === by) $('person-count').textContent = `投稿 ${count}件`;
}

function renderGrid(list) {
  const old = new Map([...$('feed').querySelectorAll('.tile')].map((tile) => [tile.dataset.id, tile]));
  const parts = [];
  let last = '';
  let grid;
  for (const post of list) {
    const label = `${yearLabel(post.createdAt)}${post.createdAt.getMonth() + 1}月`;
    if (label !== last) {
      last = label;
      const heading = document.createElement('h2');
      heading.className = 'month';
      heading.textContent = label;
      grid = document.createElement('div');
      grid.className = 'grid';
      parts.push(heading, grid);
    }
    grid.append(old.get(post.id) ?? buildTile(post));
  }
  $('feed').replaceChildren(...parts);
}

function buildTile(post) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'tile';
  tile.dataset.id = post.id;
  tile.setAttribute('aria-label', `${dateLabel(post.createdAt)} ${post.text}`);
  tile.innerHTML = '<img class="photo" alt="">';
  tile.addEventListener('click', () => openDetail(post));
  lazy.observe(tile);
  return tile;
}

function openDetail(post) {
  opened = post.id;
  const node = updatePost(buildPost(post), post);
  node.querySelector('.time').textContent = `${dateLabel(post.createdAt)} ${clock.format(post.createdAt)}`;
  lazy.unobserve(node);
  showPhoto(node);
  $('detail-post').replaceChildren(node);
  $('detail').showModal();
}

/* ---------- 写真の読み込み（画面に近づいたものから） ---------- */

const lazy = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    lazy.unobserve(target);
    showPhoto(target);
  }
}, { rootMargin: '800px' });

async function showPhoto(node) {
  const { id } = node.dataset;
  try {
    if (!photoUrls.has(id)) photoUrls.set(id, URL.createObjectURL(await store.loadPhoto(id)));
    node.querySelector('.photo').src = photoUrls.get(id);
  } catch {
    if (node.isConnected) setTimeout(() => lazy.observe(node), 5000);
  }
}

/* ---------- 投稿 ---------- */

$('write').addEventListener('click', () => $('file').click());

$('file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    openComposer({ ...(await shrink(file)), text: '' });
  } catch {
    toast('この写真は読み込めませんでした。別の写真を選んでください。');
  }
});

function openComposer(next, message = '') {
  if (draft && draft !== next) URL.revokeObjectURL(draft.url);
  draft = next;
  $('preview').src = draft.url;
  $('text').value = draft.text;
  $('composer-error').textContent = message;
  $('composer').showModal();
}

$('composer-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!draft) return;
  const sending = draft;
  draft = null;
  sending.text = $('text').value.trim();
  $('composer').close();
  stick = true;
  if (view !== 'home') location.hash = 'home';
  try {
    await store.addPost(sending);
    URL.revokeObjectURL(sending.url);
  } catch {
    openComposer(sending, '投稿できませんでした。もう一度押してください。');
  }
});

// 縮小してJPEGにし直す。撮影場所などの情報もここで消える
async function shrink(file) {
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode();
    let side = MAX_SIDE;
    let quality = 0.82;
    for (;;) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', quality));
      if (!blob) throw new Error('encode failed');
      if (blob.size <= MAX_BYTES) {
        return { blob, w: canvas.width, h: canvas.height, url: URL.createObjectURL(blob) };
      }
      if (quality > 0.6) quality -= 0.1; else side *= 0.85;
    }
  } finally {
    URL.revokeObjectURL(source);
  }
}

/* ---------- 消す・共通 ---------- */

$('confirm-yes').addEventListener('click', async () => {
  $('confirm').close();
  if (opened === removing) $('detail').close();
  try {
    await store.removePost(removing);
  } catch {
    toast('消せませんでした。もう一度試してください。');
  }
});

$('detail').addEventListener('close', () => { opened = null; });

document.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 4000);
}

if (store.isDemo) {
  $('demo-switch').hidden = false;
  $('demo-note').hidden = false;
  $('account-id').value = 'haru';
  $('password').value = 'otameshi';
  $('demo-switch').addEventListener('click', () => { store.switchUser(); });
  store.onSwitchLabel((label) => { $('demo-switch').textContent = label; });
}
