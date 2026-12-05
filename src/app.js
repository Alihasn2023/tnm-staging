/* واجهة المستخدم. لا يحتوي على أي منطق طبي: كل القواعد في staging.js */
{
  const { CANCERS: C, GRADE_GROUPS: GG, group: grp } = window.TNM;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (arr, v) => arr.find((o) => o[0] === v);

  const EXPLAIN = {
    '0': 'ورم موضعي لم يغزُ الأنسجة المحيطة.',
    '1': 'مرحلة مبكرة: ورم صغير ومحصور، مع إصابة عقد معدومة أو مجهرية.',
    '2': 'ورم أكبر أو انتشار محدود للعقد القريبة.',
    '3': 'انتشار موضعي متقدم أو إصابة عقد واسعة، بدون انتشار بعيد.',
    '4': 'يوجد انتشار بعيد (M1)، فالمرحلة رابعة بغض النظر عن T و N.'
  };

  // حالة البداية: مثال لكل نوع حتى تظهر الأداة وهي تعمل
  const st = {
    breast: { pre: 'c', t: 'T2', n: 'N1', m: 'M0' },
    crc: { pre: 'p', t: 'T3', n: 'N1b', m: 'M0' },
    lung: { pre: 'c', t: 'T1c', n: 'N2a', m: 'M0' },
    lung8: { pre: 'c', t: 'T1c', n: 'N2', m: 'M0' },
    prostate: { pre: 'c', t: 'T2b', n: 'N0', m: 'M0', psa: 8.4, gg: 2 }
  };
  let cur = 'breast';
  try { const s = localStorage.getItem('tnm-tab'); if (s && C[s]) cur = s; } catch (e) {}

  const compute = (k, t, n, m, x) => C[k].stage(t, n, m, x || st[k]);

  function tabs() {
    const fam = C[cur].family || cur;
    $('tabs').innerHTML = Object.keys(C).filter((k) => !C[k].hidden).map((k) =>
      `<button class="tab" role="tab" id="tab-${k}" data-k="${k}" aria-selected="${(C[k].family || k) === fam}">${C[k].name}</button>`).join('');
  }

  function seg(axis, opts, val, label) {
    const d = pick(opts, val);
    return `<div class="field"><div class="lab">${label}</div><div class="seg" role="group" aria-label="${label}">${
      opts.map((o) => `<button class="opt" id="${axis}-${o[0]}" data-a="${axis}" data-v="${o[0]}" aria-pressed="${o[0] === val}" title="${esc(o[1])}">${o[0]}</button>`).join('')
    }</div><div class="desc">${d ? esc(d[1]) : ''}</div></div>`;
  }

  function inputs() {
    const c = C[cur], s = st[cur];
    const eds = c.family ? Object.keys(C).filter((k) => C[k].family === c.family) : [];
    let h = eds.length > 1 ? `<div class="field"><div class="lab">الطبعة</div><div class="seg">${
      eds.map((k) => `<button class="opt" id="ed-${k}" data-a="ed" data-v="${k}" aria-pressed="${k === cur}">${esc(C[k].edition)}</button>`).join('')
    }</div><div class="desc">${C[cur].hidden ? 'للحالات المشخّصة قبل اعتماد الطبعة الأحدث' : 'الطبعة السارية حالياً'}</div></div>` : '';
    h += `<div class="field"><div class="lab">نوع التصنيف</div><div class="seg">
      <button class="opt" id="pre-c" data-a="pre" data-v="c" aria-pressed="${s.pre === 'c'}">c سريري</button>
      <button class="opt" id="pre-p" data-a="pre" data-v="p" aria-pressed="${s.pre === 'p'}">p مرضي</button></div>
      <div class="desc">${s.pre === 'c' ? 'مبني على الفحص والتصوير والخزعة' : 'مبني على عينة الاستئصال الجراحي'}</div></div>`;
    h += seg('t', c.T, s.t, 'T — الورم الأولي') + seg('n', c.N, s.n, 'N — العقد اللمفاوية') + seg('m', c.M, s.m, 'M — الانتشار البعيد');
    if (c.extra) {
      h += `<div class="field"><label class="lab" for="psa">PSA <small>ng/mL</small></label><input id="psa" type="number" inputmode="decimal" min="0" step="0.1" value="${s.psa ?? ''}"></div>`;
      h += seg('gg', GG.map((g) => [String(g[0]), g[1]]), String(s.gg), 'Grade Group');
    }
    $('inputs').innerHTML = h;
  }

  function result() {
    const c = C[cur], s = st[cur];
    const [stg, msg] = compute(cur, s.t, s.n, s.m);
    const T = s.t.startsWith('p') ? s.t : s.pre + s.t;
    let code = `${T} ${s.pre}${s.n} ${s.m}`;
    if (c.extra) code += ` · PSA ${s.psa ?? '—'} · GG ${s.gg}`;
    const r = $('res');
    r.dataset.g = grp(stg);
    r.innerHTML = `<div class="k">${c.title} · ${c.edition}</div><div class="stage">${stg ? 'Stage ' + stg : '—'}</div>
      <div class="code">${esc(code)}</div><p class="why">${esc(msg || EXPLAIN[grp(stg)] || '')}</p>
      <div class="acts"><button class="btn" id="copy">نسخ النتيجة</button><button class="btn" id="reset">إعادة ضبط</button></div>`;
    r.dataset.copy = `${c.title}: ${code} → ${stg ? 'Stage ' + stg : 'غير قابل للتصنيف'} (${c.edition})`;
  }

  function matrix() {
    const c = C[cur], s = st[cur];
    let title, note;
    if (c.extra) {
      const P = [['< 10', 5], ['10–19.9', 15], ['≥ 20', 25]];
      const band = s.psa == null ? null : s.psa < 10 ? 5 : s.psa < 20 ? 15 : 25;
      title = `المرحلة حسب Grade Group و PSA (عند ${s.t} ${s.n} ${s.m})`;
      $('mx').innerHTML = `<thead><tr><th>GG \\ PSA</th>${P.map((x) => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>${
        GG.map((g) => `<tr><th>GG${g[0]} (${g[1]})</th>${P.map((x) => {
          const v = compute(cur, s.t, s.n, s.m, { gg: g[0], psa: x[1] })[0];
          return `<td data-g="${grp(v)}" class="${g[0] === s.gg && x[1] === band ? 'on' : ''}">${v || '—'}</td>`;
        }).join('')}</tr>`).join('')}</tbody>`;
      note = 'عند وجود N1 أو M1 تصبح المرحلة IVA أو IVB مهما كانت القيم الأخرى.';
    } else {
      title = `جدول المراحل T × N (عند ${s.m})`;
      $('mx').innerHTML = `<thead><tr><th>T \\ N</th>${c.N.map((x) => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>${
        c.T.map((t) => `<tr><th>${t[0]}</th>${c.N.map((n) => {
          const v = compute(cur, t[0], n[0], s.m)[0];
          const on = t[0] === s.t && n[0] === s.n;
          return `<td data-g="${grp(v)}" data-t="${t[0]}" data-n="${n[0]}" tabindex="0" class="pick${on ? ' on' : ''}${v ? '' : ' na'}">${v || '—'}</td>`;
        }).join('')}</tr>`).join('')}</tbody>`;
      note = s.m === 'M0'
        ? 'الخلية المحددة هي حالة المريض الحالية، واضغط على أي خلية لاختيارها. (—) تركيبة غير قابلة للتصنيف.'
        : 'مع وجود انتشار بعيد كل الخلايا مرحلة رابعة. اختر M0 لرؤية الجدول الكامل.';
    }
    $('mxt').textContent = title;
    $('mxn').textContent = note;
  }

  function meta() {
    const c = C[cur];
    $('meta').innerHTML = `<dt>الطبعة</dt><dd dir="ltr" style="text-align:right">${esc(c.edition)}</dd>
      <dt>نطاق الاستخدام</dt><dd>${esc(c.scope)}</dd>
      <dt>آخر مراجعة للقواعد</dt><dd dir="ltr" style="text-align:right">${esc(c.reviewed)}</dd>
      <dt>المراجع</dt><dd><ol>${c.refs.map((r) => `<li>${esc(r)}</li>`).join('')}</ol></dd>`;
  }

  const update = () => { inputs(); result(); matrix(); meta(); };
  const render = () => { tabs(); update(); };

  function choose(td) { st[cur].t = td.dataset.t; st[cur].n = td.dataset.n; update(); }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,td.pick');
    if (!b) return;
    if (b.classList.contains('tab')) {
      cur = b.dataset.k;
      try { localStorage.setItem('tnm-tab', cur); } catch (err) {}
      render();
    } else if (b.dataset.a) {
      const a = b.dataset.a;
      if (a === 'ed') { cur = b.dataset.v; render(); return; }
      st[cur][a] = a === 'gg' ? +b.dataset.v : b.dataset.v;
      update();
    } else if (b.id === 'copy') {
      const t = $('res').dataset.copy;
      Promise.resolve(navigator.clipboard && navigator.clipboard.writeText(t))
        .then(() => { b.textContent = 'تم النسخ ✓'; }, () => { b.textContent = 'تعذّر النسخ'; });
    } else if (b.id === 'reset') {
      const c = C[cur];
      const t0 = c.T.find((x) => x[0] !== 'T0' && x[0] !== 'Tis')[0];
      Object.assign(st[cur], { pre: 'c', t: t0, n: 'N0', m: 'M0', psa: c.extra ? null : undefined, gg: 1 });
      update();
    } else if (b.tagName === 'TD') {
      choose(b);
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('td.pick')) { e.preventDefault(); choose(e.target); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'psa') return;
    const v = parseFloat(e.target.value);
    st[cur].psa = isNaN(v) ? null : v;
    result(); matrix();
  });

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
