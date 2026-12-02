/* Hand-drawn SVG icons in Mochi's style (thick ink outline, flat colours, small faces).
   NA.icon(name or emoji, extraClass) returns an <svg>; anything not in the set (an emoji) is shown as text,
   so new worlds and lessons can use either. NA.medal(emoji, kind) frames a lesson's badge. */
(function () {
  'use strict';
  var NA = (window.NA = window.NA || {});
  var K = '#3B2F4A';
  var S = ' stroke="' + K + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var S2 = ' stroke="' + K + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  function face(x, y, k) { k = k || 1; return '<circle cx="' + (x - 5 * k) + '" cy="' + y + '" r="' + 2.2 * k + '" fill="' + K + '"/><circle cx="' + (x + 5 * k) + '" cy="' + y + '" r="' + 2.2 * k + '" fill="' + K + '"/><path d="M' + (x - 2.5 * k) + ' ' + (y + 4 * k) + ' Q' + x + ' ' + (y + 6.5 * k) + ' ' + (x + 2.5 * k) + ' ' + (y + 4 * k) + '" stroke="' + K + '" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="' + (x - 9 * k) + '" cy="' + (y + 4 * k) + '" rx="' + 3 * k + '" ry="' + 1.8 * k + '" fill="#FF8FAB" opacity=".8"/><ellipse cx="' + (x + 9 * k) + '" cy="' + (y + 4 * k) + '" rx="' + 3 * k + '" ry="' + 1.8 * k + '" fill="#FF8FAB" opacity=".8"/>'; }
  function star(cx, cy, R, r) { var d = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + k * Math.cos(a)).toFixed(1) + ' ' + (cy + k * Math.sin(a)).toFixed(1); } return d + 'Z'; }

  var I = {
    // worlds
    pizza: '<path d="M13 20 Q32 9 51 20 L32 58 Z" fill="#F6D58E"' + S + '/><path d="M9 17 Q32 3 55 17 L52 23 Q32 11 12 23 Z" fill="#D9934A"' + S + '/><circle cx="24" cy="39" r="4" fill="#D9533B"/><circle cx="38" cy="24" r="3.5" fill="#D9533B"/><circle cx="33" cy="47" r="3" fill="#D9533B"/>' + face(32, 31, 0.8),
    reef: '<path d="M8 34 L2 24 L2 44 Z" fill="#FF9B3D"' + S + '/><ellipse cx="28" cy="34" rx="22" ry="15" fill="#FFB65C"' + S + '/><path d="M22 20 Q26 34 22 48 M32 19 Q36 34 32 49" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="40" cy="30" r="3" fill="' + K + '"/><circle cx="41" cy="29" r="1" fill="#fff"/><path d="M44 38 Q47 40 49 37" stroke="' + K + '" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="54" cy="16" r="4" fill="#BFE6FF"' + S2 + '/><circle cx="58" cy="6" r="2.6" fill="#BFE6FF"' + S2 + '/>',
    temple: '<path d="M6 22 L32 6 L58 22 Z" fill="#FFE7A8"' + S + '/><rect x="8" y="22" width="48" height="6" fill="#F5D58A"' + S + '/><path d="M14 28 V50 M26 28 V50 M38 28 V50 M50 28 V50" stroke="' + K + '" stroke-width="7" stroke-linecap="butt"/><path d="M14 28 V50 M26 28 V50 M38 28 V50 M50 28 V50" stroke="#FFF4E0" stroke-width="3.5"/><rect x="5" y="50" width="54" height="8" rx="2" fill="#F5D58A"' + S + '/>' + face(32, 16, 0.55),
    tree: '<rect x="28" y="38" width="8" height="18" rx="2" fill="#A86B3C"' + S + '/><circle cx="20" cy="28" r="12" fill="#5BC46A"' + S + '/><circle cx="44" cy="28" r="12" fill="#5BC46A"' + S + '/><circle cx="32" cy="20" r="14" fill="#6FD47E"' + S + '/>' + face(32, 22, 0.7) + '<path d="M4 54 H60 M10 48 V60 M22 48 V60 M42 48 V60 M54 48 V60" stroke="#C98B4E" stroke-width="3.5" stroke-linecap="round"/>',

    // navigation
    garden: '<path d="M14 36 H50 L45 58 H19 Z" fill="#E8743A"' + S + '/><rect x="11" y="32" width="42" height="7" rx="3" fill="#F08A50"' + S + '/><path d="M32 32 V18" stroke="#3B8C4A" stroke-width="3" stroke-linecap="round"/><path d="M32 24 C24 16 16 20 19 27 C25 30 30 28 32 24 Z" fill="#7ED37E"' + S2 + '/><circle cx="38" cy="13" r="5" fill="#FF8FAB"' + S2 + '/><circle cx="38" cy="13" r="2" fill="#FFD45E"/><path d="M32 22 Q35 17 38 18" stroke="#3B8C4A" stroke-width="2.5" fill="none"/>',
    notebook: '<rect x="13" y="7" width="40" height="50" rx="5" fill="#FFD45E"' + S + '/><rect x="13" y="7" width="9" height="50" rx="3" fill="#E0A100"' + S + '/><path d="M30 20 H45 M30 28 H45" stroke="' + K + '" stroke-width="2.5" stroke-linecap="round"/><path d="' + star(38, 42, 8, 3.5) + '" fill="#FF8FAB"' + S2 + '/>',
    grownups: '<circle cx="24" cy="22" r="12" fill="#FFE0C2"' + S + '/><path d="M8 58 C8 42 40 42 40 58 Z" fill="#7FA8F8"' + S + '/><circle cx="44" cy="32" r="9" fill="#FFE0C2"' + S + '/><path d="M32 58 C32 46 56 46 56 58 Z" fill="#FF8FAB"' + S + '/><circle cx="20" cy="21" r="1.7" fill="' + K + '"/><circle cx="28" cy="21" r="1.7" fill="' + K + '"/><circle cx="41" cy="31" r="1.5" fill="' + K + '"/><circle cx="47" cy="31" r="1.5" fill="' + K + '"/>',
    wardrobe: '<path d="M32 8 a5 5 0 1 1 5 5 L32 16" stroke="' + K + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 18 L32 15 L44 18 L58 28 L51 37 L46 33 V58 H18 V33 L13 37 L6 28 Z" fill="#FF8FAB"' + S + '/><path d="' + 'M32 44 C26 38 24 34 28 32 C30 31 32 33 32 35 C32 33 34 31 36 32 C40 34 38 38 32 44 Z' + '" fill="#fff"' + S2 + '/>',
    checkup: '<path d="M32 56 C10 42 4 30 8 20 C12 10 26 9 32 19 C38 9 52 10 56 20 C60 30 54 42 32 56 Z" fill="#FF6B8A"' + S + '/>' + face(32, 30, 0.8) + '<path d="' + star(52, 10, 7, 3) + '" fill="#FFD45E"' + S2 + '/>',
    quest: '<path d="M14 10 H46 Q52 10 52 16 V50 Q52 56 46 56 H18" fill="#FFF0C2"' + S + '/><path d="M14 10 Q8 10 8 16 Q8 22 14 22 H20 V50 Q20 56 14 56 Q8 56 8 50" fill="#F5D58A"' + S + '/><path d="M28 24 H44 M28 32 H40" stroke="' + K + '" stroke-width="2.5" stroke-linecap="round"/><path d="M34 42 L42 50 M42 42 L34 50" stroke="#E8413A" stroke-width="3.5" stroke-linecap="round"/>',

    // map stops
    lock: '<path d="M21 28 V20 a11 11 0 0 1 22 0 V28" stroke="' + K + '" stroke-width="5" fill="none"/><path d="M21 28 V20 a11 11 0 0 1 22 0 V28" stroke="#B9C2D8" stroke-width="2" fill="none"/><rect x="13" y="27" width="38" height="29" rx="7" fill="#C9D2E6"' + S + '/><circle cx="32" cy="39" r="4" fill="' + K + '"/><path d="M32 41 V48" stroke="' + K + '" stroke-width="3.5" stroke-linecap="round"/>',
    check: '<circle cx="32" cy="32" r="24" fill="#4CC38A"' + S + '/><path d="M20 33 L29 42 L45 24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="' + star(32, 34, 26, 12) + '" fill="#FFD45E"' + S + '/>' + face(32, 36, 0.7),
    crown: '<path d="M8 48 L6 18 L20 30 L32 12 L44 30 L58 18 L56 48 Z" fill="#FFD45E"' + S + '/><circle cx="32" cy="36" r="4" fill="#E84A6A"/><circle cx="18" cy="40" r="3" fill="#4FA3F7"/><circle cx="46" cy="40" r="3" fill="#4FA3F7"/>',
    gift: '<rect x="10" y="26" width="44" height="30" rx="4" fill="#B78CFF"' + S + '/><rect x="7" y="18" width="50" height="11" rx="3" fill="#C9A7FF"' + S + '/><path d="M32 18 V56" stroke="#FFD45E" stroke-width="6"/><path d="M32 18 C24 6 14 10 20 18 Z M32 18 C40 6 50 10 44 18 Z" fill="#FFD45E"' + S2 + '/>',
    worksheet: '<rect x="12" y="10" width="40" height="48" rx="5" fill="#fff"' + S + '/><rect x="23" y="6" width="18" height="9" rx="3" fill="#7FA8F8"' + S + '/><path d="M20 28 L24 32 L30 24 M20 42 L24 46 L30 38" stroke="#4CC38A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 29 H44 M34 43 H44" stroke="' + K + '" stroke-width="2.5" stroke-linecap="round"/>',
    pencil: '<g transform="rotate(40 32 32)"><rect x="25" y="6" width="14" height="40" fill="#FFD45E"' + S + '/><path d="M25 46 L32 58 L39 46 Z" fill="#F5D9B0"' + S + '/><path d="M30 54 L32 58 L34 54 Z" fill="' + K + '"/><rect x="25" y="2" width="14" height="7" rx="2" fill="#FF8FAB"' + S + '/></g>',

    // lesson stages
    bulb: '<path d="M32 6 C18 6 12 18 16 28 C19 35 24 37 24 44 H40 C40 37 45 35 48 28 C52 18 46 6 32 6 Z" fill="#FFE066"' + S + '/><rect x="24" y="44" width="16" height="10" rx="3" fill="#B9C2D8"' + S + '/>' + face(32, 24, 0.7),
    tv: '<rect x="6" y="14" width="52" height="38" rx="8" fill="#7FA8F8"' + S + '/><rect x="12" y="20" width="40" height="26" rx="4" fill="#fff"' + S2 + '/><path d="M28 26 L40 33 L28 40 Z" fill="#E8413A"/><path d="M22 6 L32 14 L42 6" stroke="' + K + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
    magnifier: '<circle cx="27" cy="27" r="17" fill="#CDEBFF"' + S + '/><path d="M40 40 L56 56" stroke="' + K + '" stroke-width="8" stroke-linecap="round"/><path d="M40 40 L56 56" stroke="#A86B3C" stroke-width="4" stroke-linecap="round"/>' + face(27, 26, 0.65),
    target: '<circle cx="32" cy="32" r="25" fill="#FF6B6B"' + S + '/><circle cx="32" cy="32" r="17" fill="#fff"' + S2 + '/><circle cx="32" cy="32" r="9" fill="#FF6B6B"' + S2 + '/><path d="M32 32 L54 10" stroke="' + K + '" stroke-width="3" stroke-linecap="round"/><path d="M50 8 L56 8 L56 14" stroke="' + K + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
    flame: '<path d="M32 58 C16 58 10 46 14 34 C17 26 24 22 24 12 C34 18 36 26 34 32 C38 30 40 26 40 22 C48 30 54 40 50 48 C47 55 40 58 32 58 Z" fill="#FF9B3D"' + S + '/><path d="M32 54 C25 54 22 48 25 42 C27 38 30 36 31 32 C37 37 40 43 38 48 C37 52 35 54 32 54 Z" fill="#FFD45E"/>',
    hand: '<path d="M22 56 C14 50 10 40 12 34 C13 31 17 31 19 34 L22 38 V14 a4 4 0 0 1 8 0 V30 V10 a4 4 0 0 1 8 0 V30 V14 a4 4 0 0 1 8 0 V32 V22 a4 4 0 0 1 8 0 V40 C54 50 48 58 38 58 Z" fill="#FFE0C2"' + S + '/>',

    // sound
    arcade: '<rect x="30" y="16" width="5" height="22" rx="2.5" fill="#B9C3D9"' + S2 + '/><circle cx="32.5" cy="14" r="8" fill="#FF6B6B"' + S + '/><circle cx="30" cy="11" r="2.5" fill="#FFFFFF" opacity=".7"/><path d="M8 40 Q8 34 14 34 H50 Q56 34 56 40 V50 Q56 56 50 56 H14 Q8 56 8 50 Z" fill="#9B7BFF"' + S + '/>' + face(32, 44, 0.9) + '<circle cx="16" cy="45" r="3.5" fill="#FFD45E"' + S2 + '/><circle cx="48" cy="45" r="3.5" fill="#4CC38A"' + S2 + '/>',
    worm: '<path d="M8 44 Q14 34 22 44 Q30 54 38 44" fill="none" stroke="' + K + '" stroke-width="15" stroke-linecap="round"/><path d="M8 44 Q14 34 22 44 Q30 54 38 44" fill="none" stroke="#8BD96B" stroke-width="10" stroke-linecap="round"/><path d="M40 30 L58 22 L54 40 Z" fill="#FF5A5F"' + S2 + '/><circle cx="44" cy="34" r="12" fill="#8BD96B"' + S + '/><path d="M33 31 Q44 26 55 31 L55 35 Q44 31 33 35 Z" fill="#6B4BD8"' + S2 + '/><circle cx="40" cy="33" r="2" fill="#fff"/><circle cx="48" cy="33" r="2" fill="#fff"/><path d="M41 39 Q44 42 47 39" stroke="' + K + '" stroke-width="2" fill="none" stroke-linecap="round"/>',
    soundOn: '<path d="M10 24 H20 L32 13 V51 L20 40 H10 Z" fill="#7FA8F8"' + S + '/><path d="M40 24 Q45 32 40 40 M46 18 Q55 32 46 46" stroke="' + K + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    soundOff: '<path d="M10 24 H20 L32 13 V51 L20 40 H10 Z" fill="#B9C2D8"' + S + '/><path d="M40 25 L54 39 M54 25 L40 39" stroke="#E8413A" stroke-width="4" stroke-linecap="round"/>'
  };

  NA.icon = function (name, cls) {
    if (I[name]) return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" aria-hidden="true">' + I[name] + '</svg>';
    return '<span class="ico emo' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + (name || '') + '</span>';
  };
  NA.hasIcon = function (name) { return !!I[name]; };
  NA.iconNames = Object.keys(I);
  // A badge medal: ribbon + metal ring, with the lesson's own badge picture in the middle (any emoji or icon name).
  NA.medal = function (inner, kind) {
    kind = kind || 'silver';
    var ring = kind === 'gold' ? ['#FFD45E', '#E0A100'] : kind === 'none' ? ['#D5DCEB', '#AEB8CF'] : ['#E4ECF7', '#9FB0CC'];
    var rib = kind === 'gold' ? ['#E8413A', '#C22F2A'] : kind === 'none' ? ['#C9D2E6', '#B0BAD0'] : ['#4FA3F7', '#2E7BD1'];
    return '<span class="medal ' + kind + '"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 2 L28 26 L20 30 L10 6 Z" fill="' + rib[0] + '"' + S2 + '/><path d="M46 2 L36 26 L44 30 L54 6 Z" fill="' + rib[1] + '"' + S2 + '/><circle cx="32" cy="40" r="22" fill="' + ring[0] + '"' + S + '/><circle cx="32" cy="40" r="16" fill="' + ring[1] + '" opacity=".35"/>' + (kind === 'gold' ? '<path d="' + star(50, 22, 5, 2) + '" fill="#fff"/>' : '') + '</svg><span class="mi">' + (kind === 'none' ? NA.icon('lock') : NA.icon(inner)) + '</span></span>';
  };
})();
