// The player's page: joining, getting back in, and then the phone (phone.js).
import { api, errorText, h, saved, t } from './common.js';
import { selfieField } from './media.js';
import { openPhone } from './phone.js';

const app = document.getElementById('app');
const link = new URLSearchParams(location.search);
const linkCode = link.get('game')?.toUpperCase() ?? '';
let me = saved.get('player');
if (me && linkCode && me.code !== linkCode) me = null; // scanned the code of another game

if (link.get('back')) comeBack(link.get('back'));
else if (me) play();
else showJoin();

// The personal QR code on the main screen brings a player back in.
async function comeBack(back) {
  app.className = 'center';
  app.replaceChildren(h('h1', {}, t('comingBack')));
  try {
    me = await api('comeBack', { code: linkCode, back, token: me?.token });
    saved.set('player', me);
    // Without the key in the address a reload keeps this phone signed in, but
    // only if the browser really saved the player.
    if (saved.get('player')?.token === me.token) history.replaceState(null, '', `/?game=${me.code}`);
    play();
  } catch (error) {
    if (error.code === 'offline') {
      app.append(h('p', {}, t('offline')), h('button', { onclick: () => comeBack(back) }, t('try_again')));
    } else if (me) play();
    else showJoin(errorText(error));
  }
}

function play() {
  openPhone(app, me, (error) => {
    // Another tab in this browser may have signed the player in again.
    const other = saved.get('player');
    if (other && other.token !== me.token) { me = other; play(); return; }
    saved.clear('player');
    const gone = error.code === 'no_such_game';
    showJoin(gone ? t('gameGone') : errorText(error), !gone);
  });
}

function showJoin(message = '', useLink = true) {
  const code = h('input', { value: useLink ? linkCode : '', maxLength: 5, autocomplete: 'off', autocapitalize: 'characters', required: true });
  const name = h('input', { maxLength: 24, autocomplete: 'given-name', required: true });
  const note = h('p', { className: 'note', role: 'alert' }, message);
  const button = h('button', {}, t('join'));

  const selfie = selfieField(note);

  async function join(rejoin) {
    button.disabled = true;
    try {
      me = await api('join', { code: code.value, name: name.value, image: selfie.image, rejoin });
      saved.set('player', me);
      play();
    } catch (error) {
      button.disabled = false;
      if (error.code === 'name_taken') {
        note.replaceChildren(t('isThisYou'), ' ', h('button', { type: 'button', className: 'small', onclick: () => join(true) }, t('yesMe')));
      } else note.textContent = errorText(error);
    }
  }

  app.className = 'center';
  app.replaceChildren(
    h('h1', {}, 'A Christmas Mystery'),
    h('form', { onsubmit: (e) => { e.preventDefault(); join(false); } },
      h('label', {}, t('gameCode'), code), h('label', {}, t('yourName'), name),
      selfie.label, h('small', {}, t('photoNote')), button, note),
  );
}
