/* Small ink drawings for the "how it works" diagrams, one for each kind of step.
   The label of a step picks its drawing. A label that is not here gets its own first letter, so any new step works.
   Each is drawn in a 96 by 96 box: k is an ink line, t is ink on the project's colour, s is solid ink. */
const k = (d) => `<path class="k" d="${d}"/>`, t = (d) => `<path class="t" d="${d}"/>`, s = (d) => `<path class="s" d="${d}"/>`;
const dot = (x, y, r = 2.4) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const box = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z`;
const D = {
  arrive: k(box(40, 14, 42, 68)) + t(box(48, 22, 34, 60)) + k('M8 50h30M28 38l12 12-12 12') + s(dot(56, 52)),
  draft: k(box(14, 12, 48, 70)) + k('M24 28h28M24 40h28M24 52h16') + t('M44 66l30-34 10 9-30 34-13 3z') + k('M44 66l30-34 10 9-30 34-13 3z'),
  check: t(box(16, 16, 64, 64, 6)) + k(box(16, 16, 64, 64, 6)) + k('M32 50l12 12 22-28'),
  approve: t('M34 44l14-28c9 0 10 7 8 14l-3 10h22c5 0 7 4 6 9l-6 23c-1 5-4 7-9 7H34z') + k('M34 44l14-28c9 0 10 7 8 14l-3 10h22c5 0 7 4 6 9l-6 23c-1 5-4 7-9 7H34zM14 42h20v38H14z'),
  book: k(box(12, 18, 72, 64)) + k('M12 36h72M30 10v16M66 10v16') + t('M52 48h18v18H52z') + s(dot(28, 50) + dot(42, 50) + dot(28, 66) + dot(42, 66)),
  paint: k(box(12, 16, 58, 50)) + t('M17 60l15-21 10 12 8-9 15 18z') + k('M83 22L57 60') + s('M57 58c-7 1-7 9-13 10 7 4 17 1 17-6z'),
  trace: k('M14 66C14 34 34 22 48 34s30-6 34 20-24 30-40 22-28 6-28-10z') + t(dot(14, 66, 4) + dot(48, 34, 4) + dot(82, 54, 4) + dot(42, 76, 4)) + k('M86 14L62 38M86 14l-4-5-23 23-2 8 8-3z'),
  bend: k('M20 80C20 56 30 40 52 32M34 80c0-18 8-30 28-38M48 80c0-12 6-22 26-28M62 80c0-8 4-12 18-18') + k('M12 24h34M12 34h20') + t(dot(52, 32, 4) + dot(62, 42, 4) + dot(74, 52, 4)),
  sample: t('M26 12h22v24H26z') + t('M48 60h22v24H48z') + k('M26 12h44v72H26zM48 12v72M26 36h44M26 60h44') + s(dot(37, 24) + dot(59, 24) + dot(37, 48) + dot(59, 48) + dot(37, 72) + dot(59, 72)),
  match: t('M10 28h15v14H10zM25 42h15v14H25z') + k('M10 28h30v42H10zM25 28v42M10 42h30M10 56h30') + k('M48 44h8M48 52h8') + k('M62 28h24v42H62z') + k('M66 32l16 34'),
  print: k('M22 10h40l14 14v62H22z') + k('M62 10v14h14') + k('M30 36l5 6-5 6M40 36l-3 12M46 36v12M54 36l5 6-5 6M66 36v12M30 58h8M44 54l8 8M52 54l-8 8M60 58h8') + t('M30 70h38v6H30z'),
  direct: k(box(14, 38, 68, 44)) + t('M14 38l4-16 66-9 2 12z') + k('M32 20l6 15M50 17l6 15M68 15l6 14') + s('M42 52v18l16-9z'),
  swim: t('M14 50c12-20 36-22 50-4 6-8 12-12 20-12-4 10-4 22 0 32-8 0-14-4-20-12-14 18-38 16-50-4z') + s(dot(28, 46, 3)) + k('M44 38c4 8 4 16 0 24M10 22c4-4 8-4 12 0s8 4 12 0M58 82c4-4 8-4 12 0s8 4 12 0'),
  'break up': k('M14 48C22 28 44 24 56 34') + s(dot(60, 38) + dot(68, 46) + dot(60, 50) + dot(52, 44) + dot(76, 38) + dot(84, 30) + dot(84, 58) + dot(76, 52) + dot(68, 58) + dot(58, 62) + dot(48, 56) + dot(48, 68) + dot(38, 60)) + k('M14 48c4 8 10 14 18 17') + t(dot(27, 44, 4)),
  drop: s(dot(30, 14) + dot(50, 22) + dot(66, 12) + dot(40, 32) + dot(60, 34)) + t('M34 44h14v14H34zM62 58h14v14H62z') + k('M20 44h56v42H20zM34 44v42M48 44v42M62 44v42M20 58h56M20 72h56'),
  pick: t('M36 36h24v24H36z') + k('M12 12h72v72H12zM36 12v72M60 12v72M12 36h72M12 60h72') + k('M18 24h12M44 30l8-12M72 17v14M19 54l10-12M44 42l8 12M66 48h12M24 65v14M42 72h12M66 78l12-12'),
  light: t(dot(26, 26, 11)) + k('M26 6v5M26 41v5M6 26h5M41 26h5M12 12l4 4M40 12l-4 4M12 40l4-4M40 40l10 10') + k('M54 78V54h18v24zM10 78h76') + s('M72 66l16 12H72z'),
  read: t('M10 30h14l5 6h20v24H10z') + k('M10 30h14l5 6h20v24H10z') + k('M58 20h18l8 8v28H58zM76 20v8h8M63 36h15M63 44h15') + k('M10 72h28M58 72h22M10 80h18M58 80h14'),
  raise: t('M8 74c14-2 16-24 38-24s26 22 42 24z') + k('M8 74c14-2 16-24 38-24s26 22 42 24z') + k(box(36, 28, 20, 20)) + k('M76 44V18M68 26l8-8 8 8') + k('M8 84c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0 10-4 14 0'),
  plant: k('M48 84V52M48 62C34 60 28 50 28 34M48 56c14-2 20-12 20-28M28 46c-8-2-12-8-12-16M68 42c8-2 12-6 12-14M48 52V22') + t(dot(28, 32, 5) + dot(68, 26, 5) + dot(16, 28, 5) + dot(80, 26, 5) + dot(48, 20, 5)) + k('M26 84h44'),
  draw: t('M48 46l36 16-36 16-36-16z') + k('M48 46l36 16-36 16-36-16zM12 48l36 16 36-16M12 48l10-4.500M84 48l-10-4.5') + k('M48 18l36 16-36 16-36-16z'),
  flood: t('M8 46c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 20 0v38H8z') + k('M8 46c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 20 0M8 60c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 20 0M8 74c7-6 13-6 20 0s13 6 20 0 13-6 20 0 13 6 20 0') + k('M48 34V12M40 26l8 8 8-8'),
  fill: k('M30 38h36l-7 12H37zM48 38V12l16 20H48') + k('M8 50c5-4 9-4 14 0M74 50c5-4 9-4 14 0') + t('M22 72c8-12 22-12 30-2 4-4 7-6 11-6-2 5-2 11 0 16-4 0-7-2-11-6-8 10-22 10-30-2z') + s(dot(31, 70, 2)) + k('M74 66l4 4-4 4M84 66l4 4-4 4'),
  look: k(box(8, 14, 50, 38)) + k('M8 24h50') + t(box(34, 38, 52, 42)) + k(box(34, 38, 52, 42)) + k('M34 48h52') + s(dot(41, 43, 1.6) + dot(47, 43, 1.6) + dot(15, 19, 1.6) + dot(21, 19, 1.6)),
  cut: k('M10 58h32') + '<path class="k" stroke-dasharray="4 6" d="M42 58h20"/>' + k('M62 58h24') + t('M10 58h32v26H10z') + t('M62 58h24v26H62z') + k('M46 46L30 14M58 46l16-32') + k(dot(27, 12, 5) + dot(77, 12, 5)) + s(dot(52, 58, 2)),
  move: k('M8 70h28v14H8zM58 54h30v30H58z') + '<path class="k" stroke-dasharray="4 5" d="M22 48C28 20 56 12 70 34"/>' + k('M62 30l9 5 3-10') + t('M14 68c-3-16 19-16 16 0z') + s(dot(19, 62, 1.6) + dot(25, 62, 1.6)),
  decide: t('M50 34l28 8-8 28-28-8z') + k('M50 34l28 8-8 28-28-8z') + s(dot(56, 42) + dot(60, 52) + dot(64, 62)) + k(box(12, 18, 30, 30, 5)) + s(dot(20, 26) + dot(34, 40) + dot(34, 26) + dot(20, 40)) + k('M14 78h68'),
  click: t('M38 34l34 16-14 5 10 15-8 5-10-15-9 10z') + k('M38 34l34 16-14 5 10 15-8 5-10-15-9 10z') + k('M30 12v12M12 30h12M17 17l8 8M46 17l-5 7M17 46l7-5'),
  ask: k(box(12, 18, 72, 52, 5)) + k('M12 30h72') + k('M40 44c0-10 16-10 16 0 0 6-8 5-8 11') + s(dot(48, 62, 2.2) + dot(20, 24, 1.6) + dot(26, 24, 1.6)) + t('M36 70h24l4 12H32z'),
  'add up': t('M8 70c10 0 12-34 28-34s16 22 26 22 10-10 14 0 6 12 12 12z') + k('M8 70c10 0 12-34 28-34s16 22 26 22 10-10 14 0 6 12 12 12') + '<path class="k" stroke-dasharray="3 5" d="M8 70c8 0 10-22 22-22s14 22 22 22M44 70c8 0 10-18 18-18s10 18 20 18"/>' + k('M48 14v14M41 21h14M8 80h80'),
  outline: k('M20 56c-8-22 14-40 34-36s30 22 26 36-20 26-36 22-20-10-24-22z') + k('M30 54c-4-14 10-24 22-22s20 14 16 24-14 14-24 12-12-6-14-14z') + t('M41 50c-2-6 4-10 10-8s8 6 6 10-14 6-16-2z'),
  ripple: t(dot(48, 48, 7)) + k(dot(48, 48, 7) + dot(48, 48, 19) + dot(48, 48, 32)) + '<path class="k" stroke-dasharray="4 7" d="' + dot(48, 48, 42) + '"/>',
  build: t('M14 44l26-22 26 22z') + k('M14 44l26-22 26 22zM20 44v36h40V44M34 80V60h12v20M54 26v-10h7v16') + k('M78 80V62M78 62c-10-2-9-20 0-24 9 4 10 22 0 24z'),
  notice: k('M8 48c20-30 60-30 80 0-20 30-60 30-80 0z') + t(dot(48, 48, 14)) + k(dot(48, 48, 14)) + s(dot(48, 48, 5)),
  react: k('M48 10v76M15 29l66 38M81 29L15 67') + k('M38 16l10 8 10-8M38 80l10-8 10 8M18 41l11-5-1-13M78 55l-11 5 1 13M78 41l-11-5 1-13M18 55l11 5-1 13') + t(dot(48, 48, 8)),
  find: k('M10 22h40M10 34h24M10 46h20M10 58h26M10 70h40') + t(dot(56, 46, 20)) + k(dot(56, 46, 20) + 'M70 61l16 18') + k('M46 42h20M46 50h13'),
  step: k('M8 70h16M66 70h22M8 82h40M56 82h32') + t(box(28, 60, 34, 16, 2)) + k(box(28, 60, 34, 16, 2)) + k('M45 60L56 34 34 12M56 34l20-8') + k(dot(56, 34, 4)) + k('M34 68h22'),
  mark: k('M12 20h22M44 20h38M12 40h18M12 76h30M52 76h30') + t(box(38, 30, 40, 19, 2)) + k(box(38, 30, 40, 19, 2)) + k('M44 40h28M12 58h34M12 64h34M58 49v11'),
  bend_glass: t(dot(48, 46, 26)) + k(dot(48, 46, 26)) + k('M6 32h20c8-6 36-6 44 0h20M6 46h16c10 5 42 5 52 0h16M6 60h20c8 6 36 6 44 0h20') + k('M34 30c4-5 8-7 14-7'),
  eat: '<g transform="translate(9 0)">' + t('M30 48L52 26a31 31 0 1 0 0 44z') + k('M30 48L52 26a31 31 0 1 0 0 44z') + s(dot(32, 30, 3)) + k('M56 41l7 14M63 41l-7 14M72 41v14M79 44h8M79 52h8') + '</g>',
  heal: k('M20 10h40l14 14v62H20z') + k('M60 10v14h14M30 34h28M30 44h34M30 54h20') + t(dot(66, 68, 16)) + k(dot(66, 68, 16) + 'M58 68l6 7 11-13'),
  choose: k('M12 26h72M12 48h72M12 70h72') + t(dot(34, 26, 8) + dot(64, 48, 8) + dot(26, 70, 8)) + k(dot(34, 26, 8) + dot(64, 48, 8) + dot(26, 70, 8)),
  record: k(box(10, 20, 76, 54, 6)) + t(dot(48, 47, 15)) + k(dot(48, 47, 15)) + s(dot(48, 47, 6)) + k('M18 28h6M18 36h6M18 58h6M18 66h6M72 28h6M72 36h6M72 58h6M72 66h6'),
  keep: t('M12 58h20l6 10h20l6-10h20v26H12z') + k('M12 58h20l6 10h20l6-10h20v26H12zM48 10v36M34 34l14 14 14-14')
};
/* the same word can mean two things: bending grass or bending glass, dropping letters or dropping a file */
D['bend glass'] = D.bend_glass;
D['drop file'] = k(box(14, 34, 68, 50, 4)) + t('M20 76l16-20 12 12 10-10 18 18z') + t(dot(64, 48, 5)) + k(dot(64, 48, 5)) + k('M48 8v30M38 28l10 10 10-10');
D['draw window'] = k(box(10, 14, 76, 56, 4)) + k('M34 82h28M48 70v12') + t('M10 58h12l6-8h8l6 8h10l8-12 10 12h16v12H10z') + k('M10 58h12l6-8h8l6 8h10l8-12 10 12h16') + '<path class="k" stroke-dasharray="3 5" d="M22 26h26v16H22zM56 24h20v12H56z"/>';
module.exports = function drawing(label, i, text) {
  const word = String(label).toLowerCase().trim();
  const key = word === 'bend' && /glass/i.test(text) ? 'bend glass' : word === 'drop' && /clip|photo|file/i.test(text) ? 'drop file' : word === 'draw' && /window/i.test(text) ? 'draw window' : word, d = D[key];
  const inner = d || t(box(20, 16, 56, 64, 6)) + k(box(20, 16, 56, 64, 6)) + `<text class="d-letter" x="48" y="62" text-anchor="middle">${String(label).trim().charAt(0).replace(/[<&]/g, '').toUpperCase()}</text>`;
  return `<svg class="draw" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">${inner}</svg>`;
};
