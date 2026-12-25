
;(() => { try {
  // Main-menu light: green = everything works, yellow = partly, red = the translation is not being used.
  // Details come from the launcher (__englishFix) and from checks made here, in the running game.
  if (typeof document === 'undefined' || !document.documentElement) return;
  const info = globalThis.__englishFix ?? {}, MARK = '\u200b\u200c\u200b';

  // An invisible mark in the window title tells the launcher that the translation really loaded.
  const mark = () => { if (!document.title.includes(MARK)) document.title += MARK; };
  mark();
  const marking = setInterval(mark, 1000);
  setTimeout(() => clearInterval(marking), 180000);

  const pixelWorks = async () => {
    const font = '12px "EndlessPixel"';
    await document.fonts.load(font);
    if (!document.fonts.check(font)) return false;
    const c = Object.assign(document.createElement('canvas'), { width: 12, height: 18 }), x = c.getContext('2d', { willReadFrequently: true });
    x.font = font; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    x.letterSpacing = '1px'; // exactly as the game draws it; the pixel fix learns its spacing from this
    x.fillText('m', 2, 13);
    const row = x.getImageData(0, 10, 12, 1).data, on = i => row[i * 4 + 3] >= 96;
    let strokes = 0;
    for (let i = 0; i < 12; i++) if (on(i) && !(i && on(i - 1))) strokes++;
    const drawn = x.measureText('mm').width;
    x.letterSpacing = '0px';
    return strokes === 3 && x.measureText('mm').width === drawn;
  };
  const layoutWorks = async () => {
    if (!document.getElementById('english-layout-fix')) return false;
    const b = document.createElement('button'), t = document.createElement('span');
    b.style.cssText = 'position:fixed;left:0;top:0;width:84px;min-width:0;padding:0;opacity:0;pointer-events:none;white-space:nowrap;font-size:20px';
    t.textContent = 'Two-Handed'; b.append(t); document.body.append(b);
    await new Promise(r => setTimeout(r, 400));
    const fits = t.getBoundingClientRect().width <= b.getBoundingClientRect().width + 2;
    b.remove();
    return fits;
  };
  const attempt = async f => { try { return await f(); } catch { return false; } };

  const check = async menu => {
    const problems = [], text = menu.textContent;
    const used = !info.expect?.length || info.expect.some(w => text.includes(w));
    if (!used) return ['red', 'NOT WORKING', ['The game is not showing the translated text.']];
    if (!await attempt(pixelWorks)) problems.push('Pixel letters and speech bubble sizes are not fixed.');
    else if (localStorage.getItem('english-fix.pixel') === 'unused') problems.push('The game now draws pixel letters another way, so they may look blobbed.');
    if (!await attempt(layoutWorks)) problems.push('Text may spill out of buttons.');
    if (info.loading === false) problems.push('The loading screen shows official English.');
    if (info.names === false) problems.push('New lines may use different names.');
    const all = (info.applied ?? 0) + (info.official ?? 0);
    if (all && info.applied / all < .95) problems.push(Math.round(100 - info.applied / all * 100) + '% of the text is official English.');
    const note = info.official ? [info.official + (info.official === 1 ? ' new line is' : ' new lines are') + ' in official English.'] : [];
    return problems.length ? ['yellow', 'PARTLY WORKING', [...problems, ...note]] : ['green', 'WORKING', note];
  };

  const show = (menu, [colour, word, lines]) => {
    document.getElementById('english-status')?.remove();
    const box = document.createElement('div'), css = (e, s) => (e.style.cssText = s, e);
    const paint = { green: '#4fd36b', yellow: '#ffcf3f', red: '#ff4b3e' }[colour];
    box.id = 'english-status'; box.dataset.colour = colour;
    css(box, 'position:fixed;right:max(14px,1.2vw);bottom:max(84px,9.5vh);z-index:50;max-width:min(420px,34vw);padding:8px 14px;box-sizing:border-box;background:#0d0b10e0;border:1px solid ' + paint
      + ';border-radius:4px;color:#efe6d2;font:15px/1.35 "Segoe UI",Arial,sans-serif;letter-spacing:0;text-align:left;text-shadow:none;pointer-events:none');
    const head = css(document.createElement('div'), 'display:flex;align-items:center;gap:9px;font-weight:600;white-space:nowrap');
    head.append(css(document.createElement('i'), `flex:none;width:12px;height:12px;border-radius:50%;background:${paint};box-shadow:0 0 9px ${paint}`), 'English mod: ' + word);
    box.append(head);
    for (const l of lines) box.append(Object.assign(css(document.createElement('div'), 'margin-top:3px;font-size:13px;color:#cfc4ac'), { textContent: l }));
    menu.append(box);
    return box;
  };

  // Attached to the main menu, so it comes and goes with it. If an update renames the menu, it shows for a minute instead.
  const started = Date.now();
  const wait = setInterval(async () => {
    const menu = document.getElementById('title-menu');
    const ready = menu && !menu.inert && menu.getBoundingClientRect().width;
    if (!ready && Date.now() - started < 90000) return;
    clearInterval(wait);
    const result = await check(menu ?? document.body), box = show(menu ?? document.body, result);
    if (!menu) setTimeout(() => box.remove(), 60000);
  }, 500);
} catch (e) { console.warn('[english status]', e); } })();
