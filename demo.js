// お試しモード。保存はせず、画面の動きだけ確かめられる。

const scenes = {
  sea: [900, 1100, `<rect width="900" height="1100" fill="#f3b48b"/><rect width="900" height="330" fill="#7f8fb8"/>
    <rect y="250" width="900" height="170" fill="#c49aa6"/><rect y="400" width="900" height="150" fill="#eda983"/>
    <circle cx="560" cy="610" r="92" fill="#fff0cf"/><rect y="650" width="900" height="450" fill="#3f5878"/>
    <g fill="#f7cfa6"><rect x="450" y="668" width="220" height="10" rx="5"/><rect x="485" y="706" width="150" height="9" rx="4"/><rect x="430" y="748" width="190" height="8" rx="4"/><rect x="510" y="796" width="110" height="7" rx="3"/></g>
    <path d="M0 950 Q240 880 480 960 T900 930 V1100 H0Z" fill="#26344a"/>
    <path d="M205 640 l58-190 v190z M255 640 v-150 l52 150z" fill="#f6ece0"/><path d="M180 650h150l-26 32H208z" fill="#26344a"/>`],
  toast: [1000, 750, `<rect width="1000" height="750" fill="#8fa9a3"/><rect y="560" width="1000" height="190" fill="#7b958f"/>
    <circle cx="420" cy="390" r="285" fill="#f7f6f1"/><circle cx="420" cy="390" r="215" fill="#ebeae2"/>
    <path d="M285 300q-30-90 65-95h145q90 5 62 95v205q0 24-24 24H309q-24 0-24-24z" fill="#a96a33"/>
    <path d="M305 305q-22-78 50-80h135q70 2 48 80v185q0 18-18 18H323q-18 0-18-18z" fill="#eebf7a"/>
    <rect x="372" y="312" width="98" height="78" rx="12" fill="#fff0a8" transform="rotate(-9 420 350)"/>
    <circle cx="820" cy="215" r="125" fill="#f7f6f1"/><circle cx="820" cy="215" r="98" fill="#5a3522"/><path d="M930 175h38q40 40 0 80h-38" fill="none" stroke="#f7f6f1" stroke-width="22"/>`],
  snow: [1000, 1000, `<rect width="1000" height="1000" fill="#4c617f"/><rect y="640" width="1000" height="360" fill="#e7eef5"/>
    <path d="M0 700Q250 600 520 680T1000 640V1000H0Z" fill="#f7fafc"/>
    <path d="M150 690V430L330 300L510 430V690Z" fill="#7a4a3a"/><path d="M110 455L330 285L550 455L525 485L330 335L135 485Z" fill="#f7fafc"/>
    <rect x="215" y="500" width="95" height="85" fill="#ffd98a"/><rect x="365" y="500" width="85" height="190" fill="#5b352a"/>
    <path d="M760 250L870 480H820L910 660H610L700 480H650Z" fill="#2c4a4a"/><rect x="742" y="660" width="36" height="60" fill="#5b352a"/>
    <g fill="#fff"><circle cx="90" cy="130" r="13"/><circle cx="240" cy="210" r="9"/><circle cx="420" cy="110" r="14"/><circle cx="590" cy="200" r="10"/><circle cx="680" cy="80" r="12"/><circle cx="900" cy="150" r="14"/><circle cx="60" cy="350" r="10"/><circle cx="570" cy="370" r="13"/><circle cx="940" cy="380" r="9"/><circle cx="350" cy="40" r="8"/></g>`],
  onigiri: [900, 900, `<rect width="900" height="900" fill="#d9b48a"/><g stroke="#cba475" stroke-width="10"><path d="M0 150h900M0 360h900M0 570h900M0 780h900"/></g>
    <rect x="90" y="250" width="720" height="430" rx="60" fill="#4a5a52"/><rect x="120" y="280" width="660" height="370" rx="44" fill="#5d7066"/>
    <g id="o"><path d="M300 330q28 0 48 34l74 150q22 56-40 60H218q-62-4-40-60l74-150q20-34 48-34z" fill="#fbfaf5"/><path d="M245 470h110v104H245z" fill="#25312c"/></g>
    <path d="M590 330q28 0 48 34l74 150q22 56-40 60H508q-62-4-40-60l74-150q20-34 48-34z" fill="#fbfaf5"/><path d="M535 470h110v104H535z" fill="#25312c"/>
    <circle cx="446" cy="600" r="30" fill="#e8c23f"/>`],
  cat: [900, 1100, `<rect width="900" height="1100" fill="#e9dcd0"/><rect x="110" y="90" width="680" height="640" fill="#a9d0e6"/><path d="M110 560q180-120 340-20t340-60v250H110z" fill="#8fbf86"/>
    <path d="M430 90h40v640h-40zM110 380h680v34H110z" fill="#fbf7f1"/><rect x="60" y="730" width="780" height="60" fill="#fbf7f1"/>
    <path d="M330 730q-40-210 50-300l-14-104 74 52h60l74-52-14 104q100 90 60 300z" fill="#4b4550"/>
    <path d="M610 700q130 20 120 170t-70 120" fill="none" stroke="#4b4550" stroke-width="44" stroke-linecap="round"/>
    <g fill="#f5d46b"><circle cx="428" cy="452" r="17"/><circle cx="512" cy="452" r="17"/></g><path d="M458 486h24l-12 14z" fill="#e79aa0"/>`],
  flower: [900, 900, `<rect width="900" height="900" fill="#cfe3d2"/><path d="M450 880V430M450 700q-120-20-150-120 130 0 150 120M450 760q120-20 150-120-130 0-150 120" fill="#6fa06a" stroke="#5a8d58" stroke-width="16"/>
    <g fill="#fff"><ellipse cx="450" cy="210" rx="66" ry="120"/><ellipse cx="450" cy="210" rx="66" ry="120" transform="rotate(60 450 340)"/><ellipse cx="450" cy="210" rx="66" ry="120" transform="rotate(120 450 340)"/><ellipse cx="450" cy="210" rx="66" ry="120" transform="rotate(180 450 340)"/><ellipse cx="450" cy="210" rx="66" ry="120" transform="rotate(240 450 340)"/><ellipse cx="450" cy="210" rx="66" ry="120" transform="rotate(300 450 340)"/></g><circle cx="450" cy="340" r="72" fill="#f2bf3d"/>`],
  mountain: [1100, 800, `<rect width="1100" height="800" fill="#bfe0ee"/><circle cx="880" cy="170" r="70" fill="#fff6cf"/><path d="M80 640L460 170L840 640z" fill="#5f7fa3"/><path d="M460 170L575 312l-55 40-60-46-58 50-56-46z" fill="#fff"/><path d="M560 640L830 330L1100 640z" fill="#7c98b5"/><path d="M0 620q300-90 560 0t540-20v200H0z" fill="#6fa06a"/><path d="M0 720q300-70 620 0t480 0v80H0z" fill="#4e8055"/>`],
  moon: [800, 1000, `<rect width="800" height="1000" fill="#2a3560"/><circle cx="470" cy="330" r="150" fill="#ffe9a8"/><circle cx="410" cy="290" r="26" fill="#f3d588"/><circle cx="520" cy="390" r="36" fill="#f3d588"/>
    <g fill="#fff"><circle cx="120" cy="160" r="6"/><circle cx="220" cy="420" r="5"/><circle cx="680" cy="120" r="7"/><circle cx="700" cy="560" r="5"/><circle cx="90" cy="620" r="6"/></g>
    <path d="M0 760h130v-90h120v60h110V600h140v170h110v-80h190v310H0z" fill="#161d3a"/><g fill="#ffd877"><rect x="160" y="700" width="26" height="30"/><rect x="400" y="650" width="26" height="30"/><rect x="450" y="710" width="26" height="30"/><rect x="660" y="730" width="26" height="30"/><rect x="50" y="810" width="26" height="30"/></g>`],
};

function sample(by, scene, text, daysAgo, hour, minute) {
  const [w, h, art] = scenes[scene];
  const createdAt = new Date();
  createdAt.setDate(createdAt.getDate() - daysAgo);
  createdAt.setHours(hour, minute, 0, 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`;
  return { id: `sample-${scene}-${by}`, by, text, w, h, createdAt, blob: new Blob([svg], { type: 'image/svg+xml' }) };
}

function samplePhoto(scene) {
  const [w, h, art] = scenes[scene];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`)}`;
}

export function createStore() {
  // 相手（そら）だけが先に登録済み。ここで登録した人が、もう一人の席に座る
  const members = { first: { name: 'そら', photo: samplePhoto('mountain') } };
  let firstColor = 'blue';
  let posts = [
    sample('first', 'toast', 'バター多めが正解だった', 1, 8, 12),
    sample('second', 'sea', '帰り道、遠回りしてよかった', 2, 16, 41),
    sample('first', 'snow', '初雪。まだ誰も歩いてない', 2, 7, 3),
    sample('second', 'onigiri', '早起きしてにぎった', 4, 6, 50),
    sample('second', 'cat', 'こっち見てる', 6, 14, 22),
    sample('first', 'moon', '月が大きい', 7, 18, 5),
    sample('first', 'mountain', 'てっぺん着いた', 34, 11, 30),
    sample('second', 'flower', '名前わかる？', 35, 10, 8),
    sample('second', 'mountain', '', 36, 12, 0),
    sample('first', 'cat', 'またいた', 38, 9, 15),
  ];
  let mine = null;
  let onUser = () => {}, onMembers = () => {}, onLabel = () => {}, emitPosts = () => {};
  const other = (color) => (color === 'orange' ? 'blue' : 'orange');
  const partner = () => (mine === 'first' ? 'second' : 'first');
  const colorOf = (seat) => (seat === 'first' ? firstColor : other(firstColor));
  const everyone = () => Object.fromEntries(Object.entries(members).map(([seat, member]) => [seat, { ...member, color: colorOf(seat) }]));
  const save = ({ name, photo, color }) => {
    members[mine] = { name, photo };
    firstColor = mine === 'first' ? color : other(color);
  };
  const label = () => { if (members[partner()]) onLabel(`お試し：${members[partner()].name}の画面へ`); };
  const enter = (seat) => { mine = seat; label(); onUser(seat && { uid: seat }); };

  return {
    isDemo: true,
    onSwitchLabel(callback) { onLabel = callback; },
    switchUser() { enter(partner()); },

    onUser(callback) { onUser = callback; queueMicrotask(() => callback(null)); },
    async signUp() { enter('second'); },
    async login() { enter('second'); },
    async logout() { enter(null); },
    async seats() { return { mine: members[mine] ? mine : null, open: true, taken: firstColor }; },
    async join(member) { save(member); label(); return mine; },
    async saveMember(member) { save(member); onMembers(everyone()); },
    watchMembers(callback) { onMembers = callback; callback(everyone()); return () => { onMembers = () => {}; }; },
    watchPosts({ count, by }, callback) {
      emitPosts = () => callback(posts.filter((post) => !by || post.by === by).slice(0, count));
      emitPosts();
      return () => { emitPosts = () => {}; };
    },
    async countPosts(by) { return posts.filter((post) => post.by === by).length; },
    async addPost({ blob, w, h, text }) {
      posts = [{ id: crypto.randomUUID(), by: mine, text, w, h, blob, createdAt: new Date() }, ...posts];
      emitPosts();
    },
    async removePost(id) { posts = posts.filter((post) => post.id !== id); emitPosts(); },
    async loadPhoto(id) { return posts.find((post) => post.id === id).blob; },
  };
}
