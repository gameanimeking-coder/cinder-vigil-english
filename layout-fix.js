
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
  // Keeps English menu text inside its buttons and slots.
  if (typeof document === 'undefined' || !document.documentElement || typeof MutationObserver === 'undefined') return;
  const style = document.createElement('style');
  style.id = 'english-layout-fix';
  style.textContent = `
.d-two-hand-mark{white-space:normal!important;overflow-wrap:normal!important;word-break:normal!important;text-align:center!important}
.d-potion-cell>b{overflow:visible!important;text-overflow:clip!important;flex:none!important;white-space:nowrap!important;overflow-wrap:normal!important}
.cg-root .cg-skip.cg-skip,.companion-scene .cs-skip.cs-skip{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;
width:max-content!important;max-width:none!important;height:auto!important;padding:.45em 1.4em!important;font-size:max(15px,1.7vh)!important;line-height:1.2!important;letter-spacing:.03em!important;text-indent:0!important;white-space:nowrap!important}`;
  document.head.append(style);

  const BOX = 'button,.ui-button,summary,[role=tab],.ui-badge,.d-count-chip,.d-potion-cell';
  const LABEL = '.d-two-hand-mark';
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
  const spills = (box, nodes) => {
    const b = box.getBoundingClientRect(), range = document.createRange();
    return nodes.some(({ n, loose }) => {
      const own = n.parentElement;
      range.selectNodeContents(n);
      if (own !== box && getComputedStyle(own).overflowX !== 'visible'
        && (own.scrollWidth > own.clientWidth || range.getBoundingClientRect().width > own.getBoundingClientRect().width + .05)) return true; // cut off with "..."

      const free = loose && !n.parentElement.matches(LABEL), size = parseFloat(getComputedStyle(n.parentElement).fontSize);
      const x = free ? Math.max(8, b.width * .25) : loose ? -3 : 0, y = free ? Math.max(8, b.height * .25) : 2 + size * .15;
      return [...range.getClientRects()].some(r => r.width && (r.left < b.left - x || r.right > b.right + x || r.top < b.top - y || r.bottom > b.bottom + y));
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
    if (nodes.length && spills(box, nodes)) {
      const start = parents.map(e => parseFloat(getComputedStyle(e).fontSize)), before = parents.map(e => e.style.fontSize);
      let ok = false;
      for (let k = .94; !ok && k > .45; k -= .04) {
        parents.forEach((e, i) => e.style.setProperty('font-size', Math.max(9, start[i] * k) + 'px', 'important'));
        ok = !spills(box, nodes);
      }
      parents.forEach((e, i) => { if (ok) sized.set(e, before[i]); else { e.style.fontSize = before[i]; e.style.removeProperty('overflow-wrap'); } });
    }
    seen.set(box, key(box));
  };
  const under = root => {
    if (!(root instanceof Element) || !root.isConnected) return;
    const up = root.closest(BOX);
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
      if (m.type === 'childList') for (const n of m.addedNodes) n instanceof Element ? under(n) : soon(m.target.closest?.(BOX));
      else if (m.type === 'characterData') soon(m.target.parentElement?.closest(BOX));
      else soon(m.target);
    }
  })).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  addEventListener('resize', () => soon(document.body));
  document.fonts?.ready.then(() => soon(document.body));
  soon(document.body);
} catch (e) { console.warn('[english layout]', e); } })();
