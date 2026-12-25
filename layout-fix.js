
;(() => { try {
  // Fixes for how the game draws English in its pixel font. Added to the English text file by the launcher.
  // Any 12px pixel font counts, so a renamed font still works.
  const PIXEL = /^12px "?[\w -]*pixel[\w -]*"?$/i, LETTER = /[a-z]/i, ZOOM = 8, UP = 13, DOWN = 5;
  const glyphs = new Map();
  let hits = 0, misses = 0;
  // Noted for the main-menu light: does the game still draw its labels in the way this fix handles?
  const note = hit => {
    hit ? hits++ : misses++;
    if (hit ? hits === 1 : misses === 400 && !hits) try { localStorage.setItem('english-fix.pixel', hit ? 'ok' : 'unused'); } catch {}
  };
  let pad, spacing = 1; // spacing: what the game last used when drawing English

  // The true pixel pattern of one character: drawn 8 times larger, then read at the middle of each font pixel.
  const glyph = (ch, font, measure, fill) => {
    const id = font + ch, big = font.replace('12px', 12 * ZOOM + 'px'), known = glyphs.get(id);
    if (known) return known;
    pad ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    pad.font = big;
    const advance = Math.round(measure.call(pad, ch).width / ZOOM), cols = advance + 2;
    pad.canvas.width = cols * ZOOM;
    pad.canvas.height = (UP + DOWN) * ZOOM;
    pad.font = big;
    pad.textBaseline = 'alphabetic';
    pad.fillStyle = '#fff';
    fill.call(pad, ch, ZOOM, UP * ZOOM);
    const { data, width } = pad.getImageData(0, 0, pad.canvas.width, pad.canvas.height), runs = [];
    for (let row = 0; row < UP + DOWN; row++)
      for (let col = 0, start = -1; col <= cols; col++) {
        const on = col < cols && data[((row * ZOOM + ZOOM / 2) * width + col * ZOOM + ZOOM / 2) * 4 + 3] >= 128;
        if (on && start < 0) start = col;
        if (!on && start >= 0) { runs.push([start - 1, row - UP, col - start]); start = -1; }
      }
    const made = { advance, runs };
    if (document.fonts.check(font)) glyphs.set(id, made);
    return made;
  };

  for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
    if (!C) continue;
    const measure = C.prototype.measureText, fill = C.prototype.fillText;

    // 1. English is drawn with 1px letter spacing but measured without it, so bubbles and labels came out too narrow.
    C.prototype.measureText = function (text) {
      if (this.letterSpacing !== '0px' || !PIXEL.test(this.font) || !LETTER.test(text)) return measure.call(this, text);
      this.letterSpacing = spacing + 'px';
      try { return measure.call(this, text); } finally { this.letterSpacing = '0px'; }
    };

    // 2. Font smoothing filled the 1px gaps in m, w, M, W and N, turning them into solid blocks. Draw exact pixels instead.
    C.prototype.fillText = function (text, x, y, ...rest) {
      const s = String(text);
      if (!rest.length && PIXEL.test(this.font) && LETTER.test(s) && /^(left|start)$/.test(this.textAlign) && this.textBaseline === 'alphabetic'
        && Number.isInteger(x) && Number.isInteger(y) && !/[\u0300-\u036f\u0590-\u08ff\ud800-\udfff\ufe00-\ufe0f]/.test(s)) {
        const gap = parseFloat(this.letterSpacing) || 0;
        spacing = gap;
        const set = [...s].map(ch => glyph(ch, this.font, measure, fill));
        const total = set.reduce((n, g) => n + g.advance + gap, 0);
        if (Math.abs(total - measure.call(this, s).width) < 1) {
          if (this.canvas.width !== 12) note(true); // 12 wide = the light's own test
          for (const g of set) {
            for (const [dx, dy, w] of g.runs) this.fillRect(x + dx, y + dy, w, 1);
            x += g.advance + gap;
          }
          return;
        }
      }
      if (/pixel/i.test(this.font) && LETTER.test(s)) note(false);
      return fill.call(this, text, x, y, ...rest);
    };
  }
} catch (e) { console.warn('[english pixel font]', e); } })();

;(() => { try {
  // Keeps English menu text inside its buttons, tags and slots, and off their decorated frames.
  if (typeof document === 'undefined' || !document.documentElement || typeof MutationObserver === 'undefined') return;
  const style = document.createElement('style');
  style.id = 'english-layout-fix';
  style.textContent = `
#camp .d-two-hand-mark{display:none!important}
.d-potion-cell>b{overflow:visible!important;text-overflow:clip!important;flex:none!important;white-space:nowrap!important;overflow-wrap:normal!important}
.cg-root .cg-skip.cg-skip,.companion-scene .cs-skip.cs-skip{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;
width:max-content!important;max-width:none!important;height:auto!important;padding:.45em 1.4em!important;font-size:max(15px,1.7vh)!important;line-height:1.2!important;letter-spacing:.03em!important;text-indent:0!important;white-space:nowrap!important}`;
  // Tags get their room from the start, so an item card has its final size before the game places it on screen.
  style.textContent += `
.d-item-badge.d-item-badge.d-item-badge,.ui-badge.ui-badge.ui-badge,.lobby-tag.lobby-tag.lobby-tag{padding:.12em max(.7em,calc(11 * var(--ui-unit,1px)))!important}
.d-item-card .d-item-meta .d-price.d-price{padding:0 calc(9 * var(--ui-unit,1px))!important}`;
  // Window titles sit at the top of a taller box; keep title and icon level with the rest of that row.
  style.textContent += `
#camp .d-head.d-head>b{display:flex!important;align-items:center!important;align-self:center!important}
#camp .d-skill-head>.d-go{align-content:center!important}
#camp .d-head>.d-counted:has(>.d-count-chip){flex-wrap:wrap!important;align-content:center!important;gap:4px 6px!important;overflow:hidden auto!important;max-height:calc(80 * var(--ui-unit,1px))!important}
#camp .d-head.d-head.d-head>.d-counted>.d-count-chip{padding:0 calc(6 * var(--ui-unit,1px)) 0 2px!important}
body:has(>.d-item-float:not(.d-field-item)) #ui-tip{display:none!important}
.d-item-card>.en-verdict{display:flex;flex-wrap:wrap;gap:0 1em;margin:0 0 .3em;font-weight:650;line-height:1.3}
.d-item-card>.en-verdict i{font-style:normal;font-weight:400;opacity:.8}
#camp .d-swap{column-gap:8px!important}
#camp .d-shop-shelf .d-bet>span:not(.d-price){white-space:normal!important;overflow:visible!important;text-align:center!important;text-wrap:balance;padding:0 5px!important;box-sizing:border-box!important;font-size:clamp(12px,15 * var(--ui-basis,1px),18px)!important;line-height:1.15!important}`;
  document.head.append(style);

  const BOX = 'button,.ui-button,summary,[role=tab],.ui-badge,.d-count-chip,.d-potion-cell';
  const LABEL = '.d-two-hand-mark';
  const TAG = '.d-price,.ui-resource,.ui-toast,.ui-tip,[class*=badge],[class*="-tag"],[class*=skip]';

  // The game paints frames wider than the border it reserves, so text can start on top of them.
  // Width of the painted frame at the sides, in screen pixels; 0 when there is no such frame.
  const frame = box => {
    const c = getComputedStyle(box);
    if (c.borderImageSource === 'none' || !/fill/.test(c.borderImageSlice)) return 0;
    const w = c.borderImageWidth.split(' '), side = parseFloat(w[1] ?? w[0]);
    return /px$/.test(w[1] ?? w[0]) && side ? side * (box.getBoundingClientRect().width / box.offsetWidth || 1) : 0;
  };
  const padded = new WeakMap();
  const giveRoom = tag => {
    const b = tag.getBoundingClientRect();
    if (!b.width || !tag.textContent.trim() || padded.get(tag) === key(tag)) return;
    const need = frame(tag) * .8, range = document.createRange();
    range.selectNodeContents(tag);
    const rects = [...range.getClientRects()].filter(r => r.width), c = getComputedStyle(tag), scale = b.width / tag.offsetWidth || 1;
    if (need && rects.length) {
      const left = need - (Math.min(...rects.map(r => r.left)) - b.left), right = need - (b.right - Math.max(...rects.map(r => r.right)));
      const { paddingLeft, paddingRight } = tag.style, lines = rects.length;
      if (left > .5) tag.style.setProperty('padding-left', parseFloat(c.paddingLeft) + left / scale + 'px', 'important');
      if (right > .5) tag.style.setProperty('padding-right', parseFloat(c.paddingRight) + right / scale + 'px', 'important');
      const up = tag.parentElement?.getBoundingClientRect();
      // No space for it here (it would stick out or break into more lines): leave the tag as the game made it.
      if ((left > .5 || right > .5) && (range.getClientRects().length > lines || up && tag.getBoundingClientRect().right > Math.max(up.right, b.right) + 1)) {
        tag.style.paddingLeft = paddingLeft;
        tag.style.paddingRight = paddingRight;
      }
    }
    padded.set(tag, key(tag));
  };
  const seen = new WeakMap(), sized = new WeakMap();

  // Text in the box. "loose" marks corner badges and other floating parts: they may stick out a little, but not run across.
  const textIn = box => {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), out = [];
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim()) continue;
      let loose = false;
      for (let e = n.parentElement; e && e !== box; e = e.parentElement)
        if (/absolute|fixed/.test(getComputedStyle(e).position)) { loose = true; break; }
      out.push({ n, loose });
    }
    return out;
  };
  const spills = (box, nodes, edge = 0) => { // edge: how far the text must stay from the sides
    const b = box.getBoundingClientRect(), range = document.createRange();
    return nodes.some(({ n, loose }) => {
      const own = n.parentElement;
      range.selectNodeContents(n);
      if (own !== box && getComputedStyle(own).overflowX !== 'visible'
        && (own.scrollWidth > own.clientWidth || range.getBoundingClientRect().width > own.getBoundingClientRect().width + .05)) return true; // cut off with "..."

      const free = loose && !n.parentElement.matches(LABEL), size = parseFloat(getComputedStyle(n.parentElement).fontSize);
      const x = free ? Math.max(8, b.width * .25) : loose ? -3 : 0, y = free ? Math.max(8, b.height * .25) : 2 + size * .15;
      return [...range.getClientRects()].some(r => r.width && (r.left < b.left - x + (loose ? 0 : edge) || r.right > b.right + x - (loose ? 0 : edge) || r.top < b.top - y || r.bottom > b.bottom + y));
    });
  };
  const key = box => {
    const b = box.getBoundingClientRect();
    return box.textContent.replace(/\d/g, '0') + '|' + Math.round(b.width) + '|' + Math.round(b.height);
  };
  const fit = box => {
    if (!box.isConnected || !box.textContent.trim()) return;
    const b = box.getBoundingClientRect();
    if (!b.width || !b.height || seen.get(box) === key(box)) return;
    const nodes = textIn(box), parents = [...new Set(nodes.map(t => t.n.parentElement))];
    for (const e of parents) {
      if (sized.has(e)) { e.style.fontSize = sized.get(e); sized.delete(e); }
      e.style.setProperty('overflow-wrap', 'normal', 'important'); // the game lets English words split anywhere; keep them whole
    }
    // First keep the text off the frame if a slightly smaller size is enough; otherwise at least keep it inside the box.
    const edge = frame(box) * .5;
    for (const [side, least] of edge ? [[edge, .78], [0, .45]] : [[0, .45]]) {
      if (!nodes.length || !spills(box, nodes, side)) break;
      const start = parents.map(e => parseFloat(getComputedStyle(e).fontSize)), before = parents.map(e => e.style.fontSize);
      let ok = false;
      for (let k = .97; !ok && k > least; k -= .03) {
        parents.forEach((e, i) => e.style.setProperty('font-size', Math.max(9, start[i] * k) + 'px', 'important'));
        ok = !spills(box, nodes, side);
      }
      parents.forEach((e, i) => { if (ok) sized.set(e, before[i]); else { e.style.fontSize = before[i]; if (!side) e.style.removeProperty('overflow-wrap'); } });
      if (ok) break;
    }
    seen.set(box, key(box));
  };
  // An item card says "Upgrade", "Downgrade" or "Sidegrade" below every stat. Show it first.
  const verdictFirst = card => {
    if (card.querySelector(':scope>.en-verdict')) return;
    const titles = [...card.querySelectorAll('.d-item-compare-title')], found = titles.map(t => ({ t, v: t.querySelector(':scope>b') })).filter(x => x.v);
    if (!found.length) return;
    const row = document.createElement('div');
    row.className = 'en-verdict';
    for (const { t, v } of found) {
      const one = document.createElement('span');
      if (titles.length > 1) { // two rings: say which slot each one is about, and leave the lower ones in place
        one.append(Object.assign(document.createElement('i'), { textContent: t.firstChild.textContent.split(/[•·]/).pop().trim() + ' ' }), v.cloneNode(true));
      } else one.append(v);
      row.append(one);
    }
    card.prepend(row);
    const box = card.closest('.d-item-float'), y = parseFloat(box?.style.top);
    if (!(y >= 0)) return;
    box.style.maxHeight = innerHeight - 16 + 'px'; // the game sized the card before this line was added
    const over = box.getBoundingClientRect().bottom - (innerHeight - 8);
    if (over > 0) box.style.top = Math.max(8, y - over) + 'px';
  };
  const under = root => {
    if (!(root instanceof Element) || !root.isConnected) return;
    if (root.matches('.d-item-card')) verdictFirst(root);
    for (const e of root.querySelectorAll('.d-item-card')) verdictFirst(e);
    const tag = root.closest(TAG), up = root.closest(BOX);
    if (tag) giveRoom(tag);
    for (const e of root.querySelectorAll(TAG)) giveRoom(e);
    if (up) fit(up);
    for (const e of root.querySelectorAll(BOX)) fit(e);
  };
  const safely = f => { try { f(); } catch (e) { console.warn('[english layout]', e); } };

  // New parts are fitted before they are first shown; other changes are gathered and checked 5 times a second at most.
  const later = new Set();
  let timer = 0;
  const soon = e => {
    if (!e) return;
    later.add(e);
    timer ||= setTimeout(() => { timer = 0; const all = [...later]; later.clear(); safely(() => all.forEach(under)); }, 200);
  };
  new MutationObserver(list => safely(() => {
    for (const m of list) {
      if (m.type === 'childList') for (const n of m.addedNodes) n instanceof Element ? under(n) : soon(m.target.closest?.(BOX + ',' + TAG));
      else if (m.type === 'characterData') soon(m.target.parentElement?.closest(BOX + ',' + TAG));
      else soon(m.target);
    }
  })).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  addEventListener('resize', () => soon(document.body));
  document.fonts?.ready.then(() => soon(document.body));
  soon(document.body);
} catch (e) { console.warn('[english layout]', e); } })();

;(() => { try {
  // Story scenes (after bosses and quests) showed a black screen: the game passes the picture as "./folder/file", but the
  // browser looks for it next to the style file, in assets/, where it isn't. Give the full address instead.
  if (typeof CSSStyleDeclaration === 'undefined') return;
  const set = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (name, value, ...rest) {
    try {
      if (String(name).startsWith('--')) {
        const m = /^url\((["']?)(\.\/[^"')]+)\1\)$/.exec(String(value));
        if (m) value = `url("${new URL(m[2], document.baseURI).href}")`;
      }
    } catch {}
    return set.call(this, name, value, ...rest);
  };
} catch (e) { console.warn('[english story pictures]', e); } })();
