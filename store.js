// 本番の保存先（Firebase）。アカウントは Authentication、日記は Firestore に入る。
//   members/first, members/second … 二人の席（登録した順。名前・アイコン）
//   settings/colors               … first の人の色。second の人はもう一方の色になる
//   posts/{id}                    … 一言と日時
//   photos/{id}                   … 写真そのもの（一覧を軽くするため分けている）
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence,
  collection, doc, query, orderBy, limit, onSnapshot, getDoc, getDocFromCache, getCountFromServer,
  setDoc, updateDoc, writeBatch, serverTimestamp, Bytes,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const SEATS = ['first', 'second'];
const other = (color) => (color === 'orange' ? 'blue' : 'orange');

export function createStore(firebaseConfig) {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  const seatDoc = (seat) => doc(db, 'members', seat);
  const colors = doc(db, 'settings', 'colors');
  const posts = collection(db, 'posts');
  let mySeat = null;
  let nextSeat = null;
  let firstColor = 'orange';
  const colorOf = (seat) => (seat === 'first' ? firstColor : other(firstColor));
  const setMyColor = async (color) => {
    if (color === colorOf(mySeat)) return;
    await setDoc(colors, { first: mySeat === 'first' ? color : other(color) });
  };
  // Firebaseのログインはメールアドレスの形が必要なので、IDをその形にして渡す（実在しない宛先）
  const address = (id) => `${id}@${firebaseConfig.projectId}.firebaseapp.com`;

  return {
    isDemo: false,

    onUser: (callback) => onAuthStateChanged(auth, (user) => callback(user && { uid: user.uid })),
    signUp: (id, password) => createUserWithEmailAndPassword(auth, address(id), password),
    login: (id, password) => signInWithEmailAndPassword(auth, address(id), password),

    // この端末に残した写真も消してからログアウトする
    async logout() {
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {});
      location.reload();
    },

    // 自分の席、空きがあるか、相手の色。埋まった席は二人以外には見えない（permission-denied）
    async seats() {
      const free = [];
      let failure = null;
      mySeat = null;
      const read = (ref) => getDoc(ref).catch((error) => {
        if (error.code !== 'permission-denied') failure = error;
        return null;
      });
      const [first, second, saved] = await Promise.all([...SEATS.map(seatDoc), colors].map(read));
      for (const [seat, snap] of [['first', first], ['second', second]]) {
        if (!snap) continue;
        if (!snap.exists()) free.push(seat);
        else if (snap.data().uid === auth.currentUser?.uid) mySeat = seat;
      }
      if (!mySeat && failure) throw failure;
      firstColor = saved?.data()?.first ?? 'orange';
      nextSeat = free[0] ?? null;
      return { mine: mySeat, open: free.length > 0, taken: free.length === 1 ? colorOf(free[0] === 'first' ? 'second' : 'first') : null };
    },

    // 空いている席に座る。先に登録した人が first
    async join({ name, photo, color }) {
      const seat = nextSeat;
      await setDoc(seatDoc(seat), { uid: auth.currentUser.uid, name, photo, joinedAt: serverTimestamp() });
      mySeat = seat;
      await setMyColor(color);
      return seat;
    },

    async saveMember({ name, photo, color }) {
      await updateDoc(seatDoc(mySeat), { name, photo });
      await setMyColor(color);
    },

    watchMembers(callback, onError) {
      const seen = {};
      const emit = () => {
        if (!('first' in seen && 'second' in seen && 'colors' in seen)) return;
        firstColor = seen.colors ?? 'orange';
        callback(Object.fromEntries(SEATS.filter((seat) => seen[seat])
          .map((seat) => [seat, { ...seen[seat], color: colorOf(seat) }])));
      };
      const stops = [
        ...SEATS.map((seat) => onSnapshot(seatDoc(seat), (snap) => { seen[seat] = snap.data() ?? null; emit(); }, onError)),
        onSnapshot(colors, (snap) => { seen.colors = snap.data()?.first ?? null; emit(); }, onError),
      ];
      return () => stops.forEach((stop) => stop());
    },

    // 投稿には書いた人の席と同じ名前の日時も入れてある。
    // その日時で並べると、索引を別に作らなくても一人分だけを新しい順に取り出せる
    watchPosts({ count, by }, callback, onError) {
      const newest = query(posts, orderBy(by ?? 'createdAt', 'desc'), limit(count));
      return onSnapshot(newest, { includeMetadataChanges: true }, (snap) => {
        callback(snap.docs.map((item) => {
          const { by: author, text, w, h, createdAt } = item.data({ serverTimestamps: 'estimate' });
          return { id: item.id, by: author, text, w, h, createdAt: createdAt.toDate(), pending: item.metadata.hasPendingWrites };
        }));
      }, onError);
    },

    countPosts: async (by) => (await getCountFromServer(query(posts, orderBy(by)))).data().count,

    async addPost({ blob, w, h, text }) {
      const ref = doc(posts);
      const batch = writeBatch(db);
      batch.set(ref, { by: mySeat, text, w, h, createdAt: serverTimestamp(), [mySeat]: serverTimestamp() });
      batch.set(doc(db, 'photos', ref.id), { by: mySeat, data: Bytes.fromUint8Array(new Uint8Array(await blob.arrayBuffer())) });
      await batch.commit();
    },

    removePost(id) {
      const batch = writeBatch(db);
      batch.delete(doc(posts, id));
      batch.delete(doc(db, 'photos', id));
      return batch.commit();
    },

    // 一度見た写真は端末に残っているので、まずそちらを探す
    async loadPhoto(id) {
      const ref = doc(db, 'photos', id);
      let snap = await getDocFromCache(ref).catch(() => null);
      if (!snap?.exists()) snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('photo not found');
      return new Blob([snap.data().data.toUint8Array()], { type: 'image/jpeg' });
    },
  };
}
