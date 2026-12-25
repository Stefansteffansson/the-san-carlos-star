// Draws the pictures that must be exact: two clocks and a floor plan. SPOILERS.
import { writeFileSync } from 'node:fs';
const out = (n, s) => writeFileSync(new URL(`../public/images/story/${n}`, import.meta.url), s);
const G = '#e3b75f', D = '#0c1f26', C = '#f6ecd6';

function clock(h, m) {
  const p = (deg, r) => `${(Math.sin(deg * Math.PI / 180) * r).toFixed(1)},${(-Math.cos(deg * Math.PI / 180) * r).toFixed(1)}`;
  const hand = (deg, r, w) => `<path d="M${p(deg + 180, 22)} L${p(deg, r)}" stroke="#2a1a10" stroke-width="${w}" stroke-linecap="round"/>`;
  let t = '';
  for (let i = 0; i < 60; i++) t += `<path d="M${p(i * 6, 138)} L${p(i * 6, i % 5 ? 132 : 124)}" stroke="#2a1a10" stroke-width="${i % 5 ? 1.5 : 4}"/>`;
  for (let i = 1; i <= 12; i++) { const [x, y] = p(i * 30, 102).split(','); t += `<text x="${x}" y="${+y + 11}" font-size="32" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" fill="#2a1a10">${i}</text>`; }
  return `<circle r="166" fill="#4a2a17"/><circle r="158" fill="none" stroke="${G}" stroke-width="5"/><circle r="144" fill="${C}"/>${t}${hand(h * 30 + m / 2, 66, 11)}${hand(m * 6, 116, 6)}<circle r="9" fill="#2a1a10"/>`;
}

function photo(h, m, mirrored, colours) {
  const spots = ['#ff6b6b', '#ffd166', '#7bed9f', '#70a1ff', '#c792ea', '#ff9f43'];
  let bg = '';
  if (colours) for (let i = 0; i < 46; i++) {
    const x = (i * 197) % 900, y = 30 + (i * 131) % 560;
    bg += `<ellipse cx="${x}" cy="${y}" rx="${10 + (i * 7) % 16}" ry="${6 + (i * 5) % 9}" transform="rotate(${i * 37} ${x} ${y})" fill="${spots[i % 6]}" opacity=".75"/>`;
  }
  let tree = '';
  for (let i = 0; i < 5; i++) tree += `<path d="M640 ${190 + i * 75} L${560 - i * 26} ${320 + i * 78} L${720 + i * 26} ${320 + i * 78}Z" fill="${i % 2 ? '#1d5a40' : '#17492f'}"/>`;
  for (let i = 0; i < 26; i++) { const y = 290 + (i * 53) % 320, w = (y - 200) * .3; tree += `<circle cx="${640 + Math.sin(i * 2.4) * w}" cy="${y}" r="5" fill="#ffe9a8"/><circle cx="${640 + Math.sin(i * 2.4) * w}" cy="${y}" r="13" fill="#ffd166" opacity=".25"/>`; }
  let star = '';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 20 : i % 4 ? 42 : 60; star += `${(640 + Math.sin(a) * r).toFixed(1)},${(140 - Math.cos(a) * r).toFixed(1)} `; }
  const people = colours ? '' : Array.from({ length: 9 }, (_, i) => `<g transform="translate(${50 + i * 102} ${690 + (i * 37) % 26})" fill="#1b1416"><circle r="25"/><path d="M-44 120 Q-44 30 0 30 Q44 30 44 120Z"/></g>`).join('');
  const scene = `<rect width="900" height="760" fill="${colours ? '#d9c8a5' : '#efe6d2'}"/>${bg}<rect y="640" width="900" height="120" fill="#6d4226"/>${tree}<path d="M640 0 V80" stroke="#a3262f" stroke-width="7"/><polygon points="${star}" fill="${colours ? '#ffffff' : '#dcebf0'}" stroke="${colours ? G : '#a9c4cd'}" stroke-width="3"/><path d="M130 330 h200 v330 h-200z" fill="#4a2a17"/><path d="M150 480 h160 v160 h-160z" fill="#2d1a10"/><path d="M230 470 v110" stroke="${G}" stroke-width="5"/><circle cx="230" cy="590" r="22" fill="${G}"/><g transform="translate(230 270)">${clock(h, m)}</g>${people}`;
  const frame = mirrored
    ? `<rect x="12" y="12" width="876" height="736" rx="60" fill="none" stroke="#8a6a2f" stroke-width="26"/><rect x="28" y="28" width="844" height="704" rx="48" fill="none" stroke="${G}" stroke-width="6"/>`
    : `<rect x="9" y="9" width="882" height="742" fill="none" stroke="#fffdf6" stroke-width="18"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 760"><g${mirrored ? ' transform="translate(900 0) scale(-1 1)"' : ''}>${scene}</g>${frame}</svg>`;
}
out('e3.svg', photo(17, 25, true, true));
out('e4.svg', photo(18, 0, false, false));

// Floor plan
const T = (x, y, s, size = 24, w = 'normal') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" text-anchor="middle" font-family="Georgia,serif" fill="#1d3a45">${s}</text>`;
const box = (x, y, w, h, a, b) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fbf4e2" stroke="#1d3a45" stroke-width="5"/>${T(x + w / 2, y + h / 2 - (b ? 6 : -8), a, 25, 'bold')}${b ? T(x + w / 2, y + h / 2 + 26, b, 22) : ''}`;
const balcony = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="56" fill="#cfe3ea" stroke="#1d3a45" stroke-width="3" stroke-dasharray="9 6"/>${T(x + w / 2, y + 36, 'balcony', 20)}`;
out('c6.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1180"><rect width="900" height="1180" fill="#efe2c4"/><rect x="18" y="18" width="864" height="1144" fill="none" stroke="${G}" stroke-width="5"/>${T(450, 82, 'THE HOUSE', 42, 'bold')}
${T(450, 140, 'Top floor', 26)}${balcony(60, 160, 240)}${balcony(330, 160, 240)}${balcony(600, 160, 240)}
${box(60, 216, 240, 150, 'First flat', 'Prof. A. Winter')}${box(330, 216, 240, 150, 'Second flat', 'Viktor Vale')}${box(600, 216, 240, 150, 'Third flat', 'Odette Frost')}
${box(60, 366, 780, 70, 'Stairs, lift and door to the gallery (locked)', '')}
${box(60, 436, 390, 240, 'Winter garden', 'tree, clock, mirror')}${box(450, 436, 195, 120, 'Music room', '')}${box(645, 436, 195, 120, 'Party kitchen', '')}${box(450, 556, 390, 120, 'Flat behind the kitchen', 'Bruno Berg')}
${T(450, 735, 'Other floors: not at the party tonight', 24)}
${T(450, 800, 'Basement', 26)}${box(60, 820, 390, 120, 'Small room', 'Pip Santos')}${box(450, 820, 390, 120, 'Caretaker&#39;s office', 'key cabinet')}
<rect x="60" y="970" width="780" height="70" fill="#ffffff" opacity=".7"/>${T(450, 1013, 'Snow, all around the house', 24)}
${T(450, 1095, 'Greta Holm (caretaker) does not live in the house.', 24)}</svg>`);
