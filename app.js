(() => {
  const C = window.CATALOG;
  const P = C.products;
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const CAT = Object.fromEntries(C.categories.map(c => [c.id, c]));
  const SEG = { e: 'Ekonomik', o: 'Orta Segment', p: 'Premium' };
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' TL';
  const fmt0 = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
  const norm = s => String(s).toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[âà]/g, 'a').replace(/î/g, 'i');
  P.forEach((p, i) => { p.o = i; p.k = norm([p.n, p.sl, C.markets[p.m], CAT[p.c].t, SEG[p.s]].join(' ')); });

  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const S = {
    q: '', seg: 'all', sort: 'rec', market: 'all', fast: false,
    fav: new Set(store.get('ny27-fav', []).filter(id => byId[id])),
    list: Object.fromEntries(Object.entries(store.get('ny27-list', {})).filter(([id]) => byId[id])),
    cmp: [],
    tab: 'list',
  };
  const save = () => { store.set('ny27-fav', [...S.fav]); store.set('ny27-list', S.list); };

  // header + footer text
  const nMarkets = new Set(P.map(p => p.m)).size;
  $('#stats').textContent = `${P.length} ürün · ${C.categories.length} kategori · ${nMarkets} mağaza · Fiyatlar ${C.updated} itibarıyla kontrol edildi`;
  $('#footNote').innerHTML = `Ürünler Trendyol, Hepsiburada, Amazon.com.tr ve bağımsız parti mağazalarından (Partisepeti, Partibalonu, Balon Siparişi, Karaca) derlendi; fiyat, stok ve teslimat bilgileri ${esc(C.updated)} tarihinde ürün sayfalarından kontrol edildi. Fiyatlar KDV dahildir ve satıcı tarafından değiştirilebilir; satın almadan önce ürün sayfasında teyit edin. Varyantlı ürünlerde gösterilen fiyat belirtilen seçeneğe aittir. Yılbaşı öncesi kargo yoğunluğu nedeniyle siparişleri <b>20 Aralık'a kadar</b> vermenizi öneririz. Segmentler her kategoride kendi fiyat aralığına göre belirlenmiştir.`;

  // market filter options
  const mCount = {};
  P.forEach(p => mCount[p.m] = (mCount[p.m] || 0) + 1);
  Object.entries(C.markets).filter(([k]) => mCount[k]).sort((a, b) => mCount[b[0]] - mCount[a[0]])
    .forEach(([k, v]) => $('#market').insertAdjacentHTML('beforeend', `<option value="${k}">${esc(v)} (${mCount[k]})</option>`));

  const segRange = (c, s) => s === 'e' ? `${fmt(c.t1)} altı` : s === 'o' ? `${fmt(c.t1)} – ${fmt(c.t2)}` : `${fmt(c.t2)} ve üzeri`;
  const unitPrice = p => {
    const m = /^(\d+) /.exec(p.q || '');
    return m && +m[1] > 1 ? p.p / +m[1] : null;
  };

  function filtered() {
    const terms = norm(S.q).split(/\s+/).filter(Boolean);
    return P.filter(p =>
      (S.seg === 'all' || p.s === S.seg) &&
      (S.market === 'all' || p.m === S.market) &&
      (!S.fast || p.fast) &&
      terms.every(t => p.k.includes(t)));
  }
  const sorters = {
    rec: (a, b) => a.o - b.o,
    asc: (a, b) => a.p - b.p,
    desc: (a, b) => b.p - a.p,
    rate: (a, b) => ((b.r || 0) * Math.log10((b.rc || 0) + 1)) - ((a.r || 0) * Math.log10((a.rc || 0) + 1)),
  };

  function card(p) {
    const qty = S.list[p.id];
    const up = unitPrice(p);
    const chips = [
      `<span class="chip seg-${p.s}">${SEG[p.s]}</span>`,
      p.q ? `<span class="chip">${esc(p.q)}</span>` : '',
      p.r && p.rc ? `<span class="chip rate"><svg><use href="#i-star"/></svg>${p.r.toLocaleString('tr-TR')} <span style="color:var(--muted)">(${p.rc.toLocaleString('tr-TR')})</span></span>` : '',
    ].join('');
    const variant = p.pv || p.pr ? `<div class="var">${p.pv ? `Seçenek: ${esc(p.pv)}` : ''}${p.pv && p.pr ? ' · ' : ''}${p.pr ? `${fmt0(p.pr[0])} – ${fmt0(p.pr[1])} arası` : ''}</div>` : '';
    const ship = p.d || p.f ? `<div class="ship"><svg><use href="#i-truck"/></svg><span>${esc(p.d || '')}${p.d && p.f ? '<br>' : ''}${p.f ? `<span class="fee">${esc(p.f)}</span>` : ''}</span></div>` : '';
    return `<article class="card" data-id="${p.id}">
      <a class="thumb" href="${esc(p.u)}" target="_blank" rel="noopener nofollow"><img src="${p.img}" alt="${esc(p.n)}" loading="lazy" decoding="async" width="480" height="480"></a>
      <button class="ic fav${S.fav.has(p.id) ? ' on' : ''}" data-act="fav" aria-label="Favorilere ekle" aria-pressed="${S.fav.has(p.id)}"><svg><use href="#i-heart"/></svg></button>
      <button class="ic cmp${S.cmp.includes(p.id) ? ' on' : ''}" data-act="cmp" aria-label="Karşılaştırmaya ekle" title="Karşılaştır"><svg><use href="#i-cmp"/></svg></button>
      <div class="body">
        <div class="src"><span class="mk ${p.m}">${esc(C.markets[p.m])}</span>${p.sl && p.sl !== C.markets[p.m] ? `<span class="sl" title="Satıcı">${esc(p.sl)}</span>` : ''}</div>
        <a class="name" href="${esc(p.u)}" target="_blank" rel="noopener nofollow" title="${esc(p.n)}">${esc(p.n)}</a>
        <div class="chips">${chips}</div>
        <div class="price">${fmt(p.p)}${up ? `<small>adet başı ${fmt(Math.round(up * 100) / 100)}</small>` : ''}</div>
        ${variant}${ship}
        <div class="acts">
          ${qty ? `<div class="step" title="Listenizdeki adet"><button data-act="dec" aria-label="Azalt">−</button><span>${qty}</span><button data-act="inc" aria-label="Arttır">+</button></div>`
                : `<button class="btn add" data-act="add"><svg><use href="#i-bag"/></svg>Listeye ekle</button>`}
          <a class="btn primary buy" href="${esc(p.u)}" target="_blank" rel="noopener nofollow">Satın al<svg><use href="#i-ext"/></svg></a>
        </div>
      </div>
    </article>`;
  }

  let observer;
  function render() {
    const list = filtered();
    const sorter = sorters[S.sort];
    const byCat = {};
    list.forEach(p => (byCat[p.c] = byCat[p.c] || []).push(p));
    const segs = S.seg === 'all' ? ['e', 'o', 'p'] : [S.seg];
    let html = '';
    for (const c of C.categories) {
      const items = byCat[c.id];
      if (!items) continue;
      html += `<section class="cat" id="${c.id}"><div class="cat-head"><h2>${esc(c.t)}</h2><span>${items.length} ürün</span></div>`;
      for (const s of segs) {
        const g = items.filter(p => p.s === s).sort(sorter);
        if (!g.length) continue;
        html += `<div class="seg-head"><i class="dot ${s}"></i>${SEG[s]} <small>· ${segRange(c, s)}</small></div><div class="grid">${g.map(card).join('')}</div>`;
      }
      html += '</section>';
    }
    $('#main').innerHTML = html || `<div class="empty"><h2>Sonuç bulunamadı</h2><p>Aramayı veya filtreleri değiştirmeyi deneyin.</p><button class="btn primary" id="reset">Filtreleri temizle</button></div>`;
    $('#cats').innerHTML = `<a href="#" data-top class="on">Tümü <small>${list.length}</small></a>` +
      C.categories.filter(c => byCat[c.id]).map(c => `<a href="#${c.id}" data-cat="${c.id}">${esc(c.t)} <small>${byCat[c.id].length}</small></a>`).join('');
    spy();
  }

  function spy() {
    if (observer) observer.disconnect();
    const chips = [...document.querySelectorAll('#cats a')];
    observer = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (!vis) return;
      chips.forEach(a => a.classList.toggle('on', a.dataset.cat === vis.target.id));
      const on = chips.find(a => a.dataset.cat === vis.target.id);
      if (on) { const nav = $('#cats'); nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth' }); }
    }, { rootMargin: '-180px 0px -55% 0px' });
    document.querySelectorAll('.cat').forEach(s => observer.observe(s));
  }

  function refreshCard(id) {
    document.querySelectorAll(`.card[data-id="${id}"]`).forEach(el => { el.outerHTML = card(byId[id]); });
  }

  // counts / badges
  function counts() {
    const n = Object.keys(S.list).length;
    $('#listCount').textContent = n;
    $('#favCount').textContent = S.fav.size;
    $('#tabListCount').textContent = n;
    $('#tabFavCount').textContent = S.fav.size;
  }
  const bump = sel => { const b = $(sel).closest('.hbtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); };

  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // actions
  function setQty(id, q) {
    if (q <= 0) delete S.list[id]; else S.list[id] = Math.min(q, 99);
    save(); counts(); refreshCard(id);
    if (drawerOpen()) renderDrawer();
  }
  function toggleFav(id) {
    S.fav.has(id) ? S.fav.delete(id) : S.fav.add(id);
    save(); counts(); refreshCard(id);
    if (S.fav.has(id)) { bump('#favCount'); toast('Favorilere eklendi'); }
    if (drawerOpen()) renderDrawer();
  }
  function toggleCmp(id) {
    const i = S.cmp.indexOf(id);
    if (i >= 0) S.cmp.splice(i, 1);
    else {
      if (S.cmp.length >= 4) { toast('En fazla 4 ürün karşılaştırılabilir'); return; }
      S.cmp.push(id);
    }
    refreshCard(id); renderCmpBar();
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (a) {
      const id = a.closest('[data-id]').dataset.id;
      const act = a.dataset.act;
      if (act === 'fav') toggleFav(id);
      else if (act === 'cmp') toggleCmp(id);
      else if (act === 'add') { setQty(id, 1); bump('#listCount'); toast('Listeye eklendi'); }
      else if (act === 'inc') setQty(id, (S.list[id] || 0) + 1);
      else if (act === 'dec') setQty(id, (S.list[id] || 0) - 1);
      else if (act === 'rm') setQty(id, 0);
      else if (act === 'unfav') toggleFav(id);
      return;
    }
    if (e.target.closest('[data-open]')) openDrawer(e.target.closest('[data-open]').dataset.open);
    if (e.target.closest('[data-close]') || e.target.id === 'scrim') closeAll();
    if (e.target.classList.contains('modal')) closeAll();
    if (e.target.id === 'reset') resetFilters();
    const top = e.target.closest('[data-top]');
    if (top) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    const catA = e.target.closest('#cats a[data-cat]');
    if (catA) {
      e.preventDefault();
      document.getElementById(catA.dataset.cat).scrollIntoView({ behavior: 'smooth' });
      history.replaceState(null, '', '#' + catA.dataset.cat);
    }
  });

  // filters
  let qT;
  $('#q').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { S.q = e.target.value.trim(); render(); }, 160); });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
    S.seg = b.dataset.seg; render();
  }));
  $('#sort').addEventListener('change', e => { S.sort = e.target.value; render(); });
  $('#market').addEventListener('change', e => { S.market = e.target.value; render(); });
  $('#fast').addEventListener('click', e => {
    S.fast = !S.fast; e.currentTarget.setAttribute('aria-pressed', S.fast); render();
    if (S.fast) toast('1 gün içinde kargoya verilen veya hızlı teslim edilen ürünler');
  });
  function resetFilters() {
    S.q = ''; S.seg = 'all'; S.market = 'all'; S.fast = false; S.sort = 'rec';
    $('#q').value = ''; $('#sort').value = 'rec'; $('#market').value = 'all'; $('#fast').setAttribute('aria-pressed', 'false');
    document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x.dataset.seg === 'all'));
    render();
  }

  // compare
  function renderCmpBar() {
    $('#cmpbar').hidden = !S.cmp.length;
    $('#cmpThumbs').innerHTML = S.cmp.map(id => `<img src="${byId[id].img}" alt="">`).join('');
    $('#cmpOpen').textContent = `Karşılaştır (${S.cmp.length})`;
  }
  $('#cmpClear').addEventListener('click', () => { const ids = S.cmp.splice(0); ids.forEach(refreshCard); renderCmpBar(); });
  $('#cmpOpen').addEventListener('click', () => {
    if (S.cmp.length < 2) { toast('Karşılaştırmak için en az 2 ürün seçin'); return; }
    const ps = S.cmp.map(id => byId[id]);
    const minP = Math.min(...ps.map(p => p.p));
    const ups = ps.map(unitPrice);
    const minU = Math.min(...ups.filter(Boolean));
    const row = (h, f) => `<tr><th>${h}</th>${ps.map((p, i) => `<td>${f(p, i)}</td>`).join('')}</tr>`;
    $('#cmpBody').innerHTML = `<div style="overflow-x:auto"><table class="cmpt">
      ${row('', p => `<img src="${p.img}" alt="">`)}
      ${row('Ürün', p => `<a href="${esc(p.u)}" target="_blank" rel="noopener nofollow">${esc(p.n)}</a>`)}
      ${row('Fiyat', p => `<span class="${p.p === minP ? 'best' : ''}">${fmt(p.p)}</span>${p.pr ? `<div class="var">${fmt0(p.pr[0])} – ${fmt0(p.pr[1])}</div>` : ''}`)}
      ${row('Adet başı', (p, i) => ups[i] ? `<span class="${ups[i] === minU && ps.length > 1 ? 'best' : ''}">${fmt(Math.round(ups[i] * 100) / 100)}</span>` : '—')}
      ${row('İçerik', p => esc(p.q || '—') + (p.pv ? `<div class="var">${esc(p.pv)}</div>` : ''))}
      ${row('Segment', p => `<span class="chip seg-${p.s}">${SEG[p.s]}</span>`)}
      ${row('Kategori', p => esc(CAT[p.c].t))}
      ${row('Mağaza', p => `<span class="mk ${p.m}">${esc(C.markets[p.m])}</span>${p.sl && p.sl !== C.markets[p.m] ? `<div class="var" style="margin-top:4px">${esc(p.sl)}</div>` : ''}`)}
      ${row('Puan', p => p.r && p.rc ? `★ ${p.r.toLocaleString('tr-TR')} (${p.rc.toLocaleString('tr-TR')} değerlendirme)` : '—')}
      ${row('Teslimat', p => esc(p.d || '—'))}
      ${row('Kargo', p => esc(p.f || '—'))}
      ${row('', p => `<a class="btn primary" href="${esc(p.u)}" target="_blank" rel="noopener nofollow">Satın al</a>`)}
    </table></div>`;
    $('#cmpModal').hidden = false;
  });

  // drawer
  const drawerOpen = () => $('#drawer').classList.contains('open');
  function openDrawer(tab) {
    S.tab = tab; renderDrawer();
    $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeAll() {
    $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').hidden = true; document.body.style.overflow = '';
    document.querySelectorAll('.modal').forEach(m => m.hidden = true);
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.tab; renderDrawer(); }));

  const listTotal = () => Object.entries(S.list).reduce((t, [id, q]) => t + byId[id].p * q, 0);

  function renderDrawer() {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    const body = $('#drawerBody'), foot = $('#drawerFoot');
    if (S.tab === 'list') {
      const ids = Object.keys(S.list);
      if (!ids.length) {
        body.innerHTML = `<div class="dempty"><svg><use href="#i-bag"/></svg><p>Listeniz boş.<br>Ürünlerdeki <b>Listeye ekle</b> butonuyla parti alışveriş listenizi oluşturun, adetleri ayarlayın ve toplam tutarı görün.</p></div>`;
        foot.innerHTML = ''; return;
      }
      const groups = {};
      ids.forEach(id => (groups[byId[id].m] = groups[byId[id].m] || []).push(id));
      body.innerHTML = Object.entries(groups).map(([m, g]) => {
        const sub = g.reduce((t, id) => t + byId[id].p * S.list[id], 0);
        return `<div class="dgroup"><div class="dgroup-h"><span><span class="mk ${m}">${esc(C.markets[m])}</span> ${g.length} ürün</span><b>${fmt(Math.round(sub * 100) / 100)}</b></div>
          ${g.map(id => { const p = byId[id], q = S.list[id]; return `<div class="row" data-id="${id}">
            <img src="${p.img}" alt="">
            <div><a class="rn" href="${esc(p.u)}" target="_blank" rel="noopener nofollow">${esc(p.n)}</a>
              <div class="rp">${fmt(p.p)} × ${q} = <b>${fmt(Math.round(p.p * q * 100) / 100)}</b></div></div>
            <div class="rc"><div class="step"><button data-act="dec" aria-label="Azalt">−</button><span>${q}</span><button data-act="inc" aria-label="Arttır">+</button></div>
              <button class="link" data-act="rm">Kaldır</button></div></div>`; }).join('')}</div>`;
      }).join('');
      const total = listTotal();
      const units = Object.values(S.list).reduce((a, b) => a + b, 0);
      foot.innerHTML = `<div class="total"><span>Tahmini toplam · ${units} adet</span><b>${fmt(Math.round(total * 100) / 100)}</b></div>
        <p class="fine">Kargo ücretleri hariçtir; ${Object.keys(groups).length} farklı mağazadan sipariş verilecek. Fiyatlar ${esc(C.updated)} itibarıyladır.</p>
        <div class="foot-acts">
          <button class="btn primary" id="shareList"><svg><use href="#i-share"/></svg>Listeyi paylaş</button>
          <a class="btn gold" id="waList" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn ghost" id="clearList">Temizle</button>
        </div>`;
      $('#waList').href = 'https://wa.me/?text=' + encodeURIComponent(shareText());
      $('#shareList').onclick = shareList;
      $('#clearList').onclick = () => { if (confirm('Liste temizlensin mi?')) { const ids = Object.keys(S.list); S.list = {}; save(); counts(); ids.forEach(refreshCard); renderDrawer(); } };
    } else {
      const ids = [...S.fav];
      if (!ids.length) {
        body.innerHTML = `<div class="dempty"><svg><use href="#i-heart"/></svg><p>Henüz favoriniz yok.<br>Beğendiğiniz ürünleri kalp simgesiyle kaydedin.</p></div>`;
        foot.innerHTML = ''; return;
      }
      body.innerHTML = ids.map(id => { const p = byId[id]; return `<div class="row" data-id="${id}">
        <img src="${p.img}" alt="">
        <div><a class="rn" href="${esc(p.u)}" target="_blank" rel="noopener nofollow">${esc(p.n)}</a>
          <div class="rp"><span class="mk ${p.m}">${esc(C.markets[p.m])}</span> <b>${fmt(p.p)}</b></div></div>
        <div class="rc">${S.list[id] ? `<span class="rp">Listede ✓</span>` : `<button class="btn" data-act="add" style="height:30px">Listeye ekle</button>`}
          <button class="link" data-act="unfav">Kaldır</button></div></div>`; }).join('');
      foot.innerHTML = `<div class="foot-acts">
        <button class="btn primary" id="shareFav"><svg><use href="#i-share"/></svg>Favorileri paylaş</button>
        <button class="btn" id="favToList">Tümünü listeye ekle</button></div>`;
      $('#shareFav').onclick = () => share(location.origin + location.pathname + '#f=' + ids.join('.'), 'Yılbaşı partisi için favori ürünlerim');
      $('#favToList').onclick = () => { ids.forEach(id => { if (!S.list[id]) S.list[id] = 1; refreshCard(id); }); save(); counts(); S.tab = 'list'; renderDrawer(); toast('Favoriler listeye eklendi'); };
    }
  }

  // share
  const listHash = () => 'l=' + Object.entries(S.list).map(([id, q]) => q > 1 ? `${id}-${q}` : id).join('.');
  const shareUrl = () => location.origin + location.pathname + '#' + listHash();
  function shareText() {
    const lines = Object.entries(S.list).map(([id, q]) => `• ${byId[id].n.slice(0, 60)} — ${q} × ${fmt(byId[id].p)}`);
    return `Yılbaşı partisi alışveriş listemiz (tahmini ${fmt0(listTotal())}):\n${lines.slice(0, 15).join('\n')}${lines.length > 15 ? `\n… ve ${lines.length - 15} ürün daha` : ''}\n\nListeyi açmak için: ${shareUrl()}`;
  }
  function shareList() { share(shareUrl(), 'Yılbaşı partisi alışveriş listemiz'); }
  async function share(url, title) {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); toast('Paylaşım linki kopyalandı'); }
    catch { prompt('Linki kopyalayın:', url); }
  }

  // shared link import
  function parseShared() {
    const h = decodeURIComponent(location.hash.slice(1));
    const lm = /(?:^|&)l=([^&]+)/.exec(h), fm = /(?:^|&)f=([^&]+)/.exec(h);
    if (!lm && !fm) return;
    const list = {};
    if (lm) lm[1].split('.').forEach(t => { const [id, q] = t.split('-'); if (byId[id]) list[id] = Math.max(1, Math.min(99, parseInt(q) || 1)); });
    const favs = fm ? fm[1].split('.').filter(id => byId[id]) : [];
    const n = Object.keys(list).length, total = Object.entries(list).reduce((t, [id, q]) => t + byId[id].p * q, 0);
    if (!n && !favs.length) return;
    history.replaceState(null, '', location.pathname);
    const hasOwn = Object.keys(S.list).length || S.fav.size;
    const doImport = mode => {
      if (mode === 'replace') { if (n) S.list = {}; }
      Object.assign(S.list, list);
      favs.forEach(id => S.fav.add(id));
      save(); counts(); render(); closeAll(); openDrawer(n ? 'list' : 'fav');
      toast(n ? 'Paylaşılan liste yüklendi' : 'Paylaşılan favoriler eklendi');
    };
    if (!hasOwn) { doImport('replace'); return; }
    $('#importBody').innerHTML = `<p>Size ${n ? `<b>${n} ürünlük</b> bir alışveriş listesi (tahmini <b>${fmt0(total)}</b>)` : `<b>${favs.length} favori ürün</b>`} paylaşıldı. Cihazınızda zaten kayıtlı bir listeniz var.</p>
      <div class="foot-acts"><button class="btn primary" id="impReplace">${n ? 'Paylaşılan listeyi aç' : 'Favorilere ekle'}</button>${n ? '<button class="btn" id="impMerge">Listeme ekle</button>' : ''}<button class="btn ghost" data-close>Vazgeç</button></div>`;
    $('#importModal').hidden = false;
    $('#impReplace').onclick = () => doImport('replace');
    if (n) $('#impMerge').onclick = () => doImport('merge');
  }

  window.addEventListener('hashchange', parseShared);
  counts();
  render();
  parseShared();
  const target = location.hash.slice(1);
  if (target && CAT[target]) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
})();
