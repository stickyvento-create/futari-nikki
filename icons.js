// その人のアイコンを el の中に描く。写真がなければ、色つきの四角に名前の頭文字。
export function drawIcon(el, member) {
  el.classList.add('icon');
  el.classList.toggle('is-orange', member?.color === 'orange');
  el.classList.toggle('is-blue', member?.color === 'blue');
  if (member?.photo?.startsWith('data:image/')) {
    const img = document.createElement('img');
    img.alt = '';
    img.src = member.photo;
    el.replaceChildren(img);
  } else {
    const letter = document.createElement('span');
    letter.textContent = [...(member?.name ?? '')][0] ?? '';
    el.replaceChildren(letter);
  }
}
