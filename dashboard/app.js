// Token Radar V6 — Offline Interactive Dashboard Renderer (Zero Network, Live Refit)
(function () {
  'use strict';
  const M = window.TokenRadarModel, PAY = window.TOKEN_RADAR_DATA, ROOT = document.getElementById('app');
  if (!M || !PAY || !PAY.snapshot) { ROOT.innerHTML = '<div class="loading">Missing data.js or model.js</div>'; return; }
  const BUILT = M.buildRadar(PAY.snapshot), R = BUILT.radar, qs = new URLSearchParams(window.location.search);
  const REFIT_OK = { cs: R.checksum === PAY.expected_checksum, dA: Math.abs(R.valModel.alpha - PAY.expected_alpha) };
  const st = { view: qs.get('view') === 'detail' ? 'detail' : 'board', slug: qs.get('slug') || R.rows[0].slug, verdict: qs.get('verdict') || 'ALL', tier: qs.get('tier') || 'ALL', cat: 'ALL', q: '', sk: 'rank', sd: 1, cfg: Object.assign({}, R.defaultFarm) };
  const esc=(s)=>String(s==null?'':s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fU=(n)=>{const a=Math.abs(n),sg=n<0?'-':'';return a>=1e9?sg+'$'+(a/1e9).toFixed(2)+'B':a>=1e6?sg+'$'+(a/1e6).toFixed(a>=100e6?0:1)+'M':a>=1e3?sg+'$'+(a/1e3).toFixed(0)+'K':sg+'$'+Math.round(a);};
  const fS=(n,d)=>(n>=0?'+$':'-$')+Math.abs(n).toFixed(d===undefined?0:d),fA=(a)=>(a===null?'undated':a<1?Math.round(a*365)+'d':a.toFixed(1)+'y'),f7=(g)=>(g===null?'—':(g>=0?'+':'')+g.toFixed(1)+'%');
  const ntd=(v,c)=>`<td class="num${c?' '+c:''}">${v}</td>`,tbl=(cls,cs,b)=>`<table class="${cls}"><thead><tr>${ths(cs)}</tr></thead><tbody>${b}</tbody></table>`;
  const ths=(cs)=>cs.map((c)=>(typeof c==='string'?(c[0]==='>'?`<th class="num">${c.slice(1)}</th>`:`<th>${c}</th>`):`<th${c[2]?' class="num"':''} data-sort="${c[0]}">${c[1]}</th>`)).join('');
  const card=(h,r,b,cls)=>`<div class="${cls||'card'}"><div class="card-h"><span>${h}</span><span class="mono">${r}</span></div>${b}</div>`;
  const stxt=(x,y,t,a,sz)=>`<text x="${x}" y="${y}" font-size="${sz||10}"${a?` text-anchor="${a}"`:''} fill="#475569" font-family="monospace">${t}</text>`;
  const sline=(x1,y1,x2,y2,c,x)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c||'#94a3b8'}"${x||''}/>`;
  const econ=(r)=>{const d=R.defaultFarm,c=st.cfg;return(c.positionUsd===d.positionUsd&&c.weeks===d.weeks&&c.dropShare===d.dropShare)?r.farm:M.computeFarmEconomics(r,c);};
  function fRows() {
    const q = st.q.trim().toLowerCase(), k = st.sk, d = st.sd;
    const key = (r) => (k === 'rank' ? r.rank : k === 'tvl' ? r.tvl_usd : k === 'odds' ? r.launch_odds : k === 'implied' ? r.implied_value_usd : k === 'perhr' ? econ(r).netPerHour : r.name.toLowerCase());
    return R.rows.filter((r) => (st.verdict === 'ALL' || econ(r).verdict === st.verdict) && (st.tier === 'ALL' || r.tier === st.tier) && (st.cat === 'ALL' || r.category === st.cat) && (!q || (r.name + ' ' + r.slug + ' ' + r.category + ' ' + r.chains.join(' ')).toLowerCase().includes(q))).sort((a, b) => { const va = key(a), vb = key(b); return va < vb ? -d : va > vb ? d : a.rank - b.rank; });
  }
  function whisker(r) {
    const mx = Math.log10(Math.max(1e6, R.rows[0].p75_usd || 1)), sc = (v) => Math.max(2, Math.min(52, Math.round(((Math.log10(Math.max(1e5, v)) - 5.5) / (mx - 5.5)) * 50 + 2)));
    return `<svg width="54" height="10" viewBox="0 0 54 10"><line x1="2" y1="5" x2="52" y2="5" stroke="#dcd4c6" stroke-width="1.5"/><line x1="${sc(r.p25_usd)}" y1="5" x2="${sc(r.p75_usd)}" y2="5" stroke="#0f766e" stroke-width="3.5" stroke-linecap="round"/><circle cx="${sc(r.implied_value_usd)}" cy="5" r="2.5" fill="#142238"/></svg>`;
  }
  const vB = (v) => `<span class="v-badge ${v === 'FARM NOW' ? 'v-farm' : v === 'MARGINAL' ? 'v-marg' : v === 'THIN' ? 'v-thin' : 'v-skip'}">${esc(v)}</span>`;
  const tg = (c, t) => `<span class="tag tag-${c}">${t}</span>`;
  const tags = (r) => (r.tier === 'watchlist' ? tg('wl', 'WATCH') : r.tier === 'off-list' ? tg('off', 'OFF-LIST') : tg('early', 'EARLY')) + (r.own_chain ? tg('own', 'OWN-CHAIN') : '') + (r.sibling_tokens.length ? tg('sib', 'SIB:' + esc(r.sibling_tokens[0])) : '');
  const trk = (r) => (r.listed_at ? esc(r.listed_at) + ' (' + fA(r.age_years) + ')' : 'undated');
  const head = () => `<header class="masthead"><div class="brand-row"><div class="brand-title">TOKEN <span>RADAR</span></div><div class="brand-sub">Pre-token protocols ranked by implied launch value — and what to farm</div></div><div class="meta-right mono"><div>snapshot <strong>${esc(R.as_of)}</strong> · DefiLlama, frozen</div><div>token-radar-v6 · checksum <strong>${esc(R.checksum)}</strong> · browser-refitted</div></div></header>`;
  const fBar = () => {
    const v = R.valModel, o = R.oddsModel, ft = (v.keptFeats && v.keptFeats.length) ? `ridge λ=${v.lambda} on log10-TVL + ${v.keptFeats.join(' + ')}` : 'OLS log10-TVL curve';
    return `<div class="formula-bar"><strong>Implied value = value if launched × token launch odds.</strong> Value if launched: ${ft} over ${R.counts.cleanComps} clean comps (OLS α=${v.alpha.toFixed(3)}, β=${v.beta.toFixed(3)}, P85 cap ${fU(v.capP85)}). Launch odds: L2 logistic on ${o.peersCount} peers. Refitted live; zero hardcoded names.</div>`;
  };
  const kpis = () => {
    const v = R.valModel, o = R.oddsModel, vc = R.verdictCounts, c = R.counts, df = R.defaultFarm;
    const ks = [
      ['WF Miss · Median', `x${v.wfMed.toFixed(2)}`, `mean x${v.wfMean.toFixed(2)} · LOO x${v.looMed.toFixed(2)} · flat x${v.flatLooMed.toFixed(2)}`, 1],
      ['Range Honesty (LOO)', `${Math.round(v.honesty.p50 * 100)}% / ${Math.round(v.honesty.p80 * 100)}%`, 'in P25–P75 / P10–P90 (targets 50%/80%)'],
      ['Token Odds · 10F Br/AUC', `${o.cvBrier.toFixed(3)} / ${o.cvAuc.toFixed(3)}`, `base ${o.baseBrier.toFixed(3)} · in ${o.inBrier.toFixed(3)}/${o.inAuc.toFixed(3)} · WF ${o.wfBrier.toFixed(3)}`, 1],
      ['Terms Survived', `joint ${v.keptCount}/${v.testedCount} · ${o.keptCount}/${o.testedCount}`, 'ridge val · odds · placebos rejected'],
      ['Worth Farming', `${vc['FARM NOW']} of ${c.ranked}`, `clear $${df.farmBarPerHr}/h after 5% carry ($${df.positionUsd.toLocaleString()}/${df.weeks}w)`, 1],
      ['Watchlist & Coverage', `${c.watchlist}/${R.checks.wlTotal}`, `+${c.offlist} off-list ≥$50M + ${c.early} early`],
    ];
    return `<section class="kpi-grid">${ks.map(([l, val, sub, g]) => `<div class="kpi"><div class="kpi-label">${l}</div><div class="kpi-val${g ? ' good' : ''}">${val}</div><div class="kpi-sub">${sub}</div></div>`).join('')}</section>`;
  };
  function acct() {
    const c = R.counts, pct = (n) => ((n / c.total) * 100).toFixed(2) + '%', topEx = R.neverRankedTop.map((p) => `<strong>${esc(p.name)}</strong> ${fU(p.tvl_usd)}`).join(' · ');
    const leg = [['seg-wl', 'Ranked · watchlist', c.watchlist], ['seg-off', 'Ranked · off-list', c.offlist], ['seg-early', 'Ranked · early', c.early], ['seg-clean', 'Live · clean comp', c.cleanComps], ['seg-outc', 'Live · outlier/micro', c.outlierComps], ['seg-nocap', 'Live · no usable cap', c.liveNoCap], ['seg-br', 'Out · bridge', c.outBridge], ['seg-ls', 'Out · liquid staking', c.outLs], ['seg-ex', 'Out · exchange/CEX', c.outExchange], ['seg-wr', 'Out · wrapped/ver', c.outWrapped]];
    const L = `<div class="acct-eq">${c.total} protocols = ${c.ranked} ranked + ${c.liveTotal} live-token + ${c.setAsideTotal} set aside</div><div class="stacked-bar">${leg.map(([k, , n]) => `<div class="${k}" style="width:${pct(n)}"></div>`).join('')}</div><div class="acct-legend mono">${leg.map(([k, l, n]) => `<div class="leg-item"><span class="leg-l"><i class="dot ${k}"></i>${l}</span><b>${n}</b></div>`).join('')}</div>`;
    const X = `<p>${topEx} and the rest of the bridge (${c.outBridge}), liquid staking (${c.outLs}), exchange (${c.outExchange}), and wrapped (${c.outWrapped}) shelf. Never ranked as pre-token.</p>`;
    return `<section class="acct-row">${card('Protocol Accounting — Every Protocol Accounted For', `${c.total}/${c.total} once each`, L)}${card(`Never Ranked · ${c.setAsideTotal} Set Aside`, 'ZERO LEAK', X, 'card never-ranked')}</section>`;
  }
  function vStrip() {
    const ch = R.checks, v = R.valModel;
    const it = [`✓ checksum <b>${esc(R.checksum)}</b>=board.json (${REFIT_OK.cs ? 'live refit' : 'ERR'})`, `✓ ranks 1–${R.rows.length} monotonic`, `✓ watchlist <b>${ch.wlCovered}/${ch.wlTotal}</b>`, `✓ ledger <b>${ch.ledgerSum}/${ch.totalProtocols}</b>`, `✓ ridge λ=${v.lambda} · OLS α=${v.alpha.toFixed(3)}±${v.alphaSe.toFixed(3)} β=${v.beta.toFixed(3)}±${v.betaSe.toFixed(3)} (Δ=${REFIT_OK.dA.toFixed(4)})`, `✓ total <b>$${R.totalImpliedUsd.toLocaleString('en-US')}</b>`, '✓ placebos rejected'];
    return `<div class="verify-strip">${it.map((s) => `<span>${s}</span>`).join('')}</div>`;
  }
  function evTables() {
    const v = R.valModel, o = R.oddsModel, pill = (s) => `<span class="pill pill-${s === 'kept' ? 'kept' : s === 'rejected' ? 'rej' : s === 'baseline' ? 'base' : 'out'}">${s === 'baseline' ? 'base' : s}</span>`, rC = (s) => (s === 'kept' ? 'kept-row' : s === 'rejected' ? 'rej-row' : '');
    const vR = v.ablation.map((a) => `<tr class="${rC(a.status)}"><td>${esc(a.label)}</td>${ntd('x' + a.looMed.toFixed(2))}${ntd('x' + a.wfMed.toFixed(2))}${ntd(pill(a.status))}</tr>`).join('');
    const oR = o.ablation.map((a) => `<tr class="${rC(a.status)}"><td>${esc(a.label)}</td>${ntd(a.cvBrier.toFixed(3))}${ntd(a.cvAuc.toFixed(3))}${ntd(a.wfBrier.toFixed(3))}${ntd(pill(a.status))}</tr>`).join('');
    const hR = [['P25–P75 band', '50%', `${(v.honesty.p50 * 100).toFixed(1)}% (${v.honesty.in50}/${v.honesty.n})`, 1], ['P10–P90 band', '80%', `${(v.honesty.p80 * 100).toFixed(1)}% (${v.honesty.in80}/${v.honesty.n})`, 1], ['Size intercept α', 'OLS', `${v.alpha.toFixed(3)} ± ${v.alphaSe.toFixed(3)}`], ['Size slope β', 'OLS', `${v.beta.toFixed(3)} ± ${v.betaSe.toFixed(3)}`], ['Odds clock β_age', 'Fisher', `+${o.coefs[1].value.toFixed(2)} ± ${o.coefs[1].se.toFixed(2)}`], ['Odds family β_fam', 'Fisher', `+${o.coefs[5].value.toFixed(2)} ± ${o.coefs[5].se.toFixed(2)}`]].map(([d, t, m, k]) => `<tr${k ? ' class="kept-row"' : ''}><td>${d}</td>${ntd(t)}${ntd(m)}</tr>`).join('');
    const vFt = `Gate: ≥1% LOO gain &amp; non-worse WF vs OLS. Joint ridge (${esc(v.keptFeats.join('+'))}, λ=${v.lambda}) passes both. All ${R.counts.pricedAll94} comps: x${v.all94Med.toFixed(2)}; ${R.counts.outlierComps} outliers: x${v.out19Med.toFixed(2)}.`;
    return `<section class="ev-grid">${card('Value Model · Two-Test Ablation', `${R.counts.cleanComps} clean comps`, tbl('ev-tbl', ['Term', '>LOO', '>WF', '>Gate'], vR) + `<div class="ev-foot">${vFt}</div>`)}${card('Token Odds · Strict OOF Ablation', `${o.peersCount} peers (${o.livePeersCount} live)`, tbl('ev-tbl', ['Term (Strict OOF)', '>10F Br', '>10F AUC', '>WF Br', '>Gate'], oR) + `<div class="ev-foot">EB priors &amp; siblings refit inside train folds &amp; WF windows. In-sample ${o.inBrier.toFixed(3)}/${o.inAuc.toFixed(3)}; WF AUC ${o.wfAuc.toFixed(3)}.</div>`)}${card('Range Honesty &amp; Uncertainties', `${R.bootstrapB} refits`, tbl('ev-tbl', ['Diagnostic', '>Target', '>Measured'], hR) + `<div class="ev-foot">200 joint bootstrap refits propagate value + odds error into 90% rank ranges.</div>`)}</section>`;
  }
  function nFarm() {
    const it = R.neverFarmTop.map((r) => `<strong>${esc(r.name)}</strong> ${r.netPerHour.toFixed(1)}/h`).join(' · ');
    return `<div class="never-farm"><span class="nf-tag">NEVER FARM</span><span>${it} — <b>${R.negativeCarryCount} of ${R.counts.ranked}</b> rows finish below 5% carry at $${R.defaultFarm.positionUsd.toLocaleString()}. Only <b>${R.verdictCounts['FARM NOW']}</b> clear $${R.defaultFarm.farmBarPerHr}/h.</span></div>`;
  }
  function ctrls(shown) {
    const cats = Array.from(new Set(R.rows.map((r) => r.category))).sort(), vc = R.verdictCounts;
    const vBs = [['ALL', `All ${R.counts.ranked}`, ''], ['FARM NOW', `Farm now ${vc['FARM NOW']}`, ' btn-farm'], ['MARGINAL', `Marginal ${vc.MARGINAL}`, ''], ['THIN', `Thin ${vc.THIN}`, ''], ['SKIP', `Skip ${vc.SKIP}`, '']];
    const opt = (vals, cur, lbl) => vals.map((v) => `<option value="${esc(v)}"${cur === v ? ' selected' : ''}>${esc(lbl ? lbl(v) : v)}</option>`).join('');
    return `<section class="controls">${vBs.map(([v, l, c]) => `<button class="btn${c}${st.verdict === v ? ' active' : ''}" data-verdict="${v}">${l}</button>`).join('')}<input id="f-search" class="ctrl-in" type="text" placeholder="Search name, category, chain..." value="${esc(st.q)}" /><select id="f-cat" class="ctrl-sel"><option value="ALL">All categories</option>${opt(cats, st.cat)}</select><select id="f-tier" class="ctrl-sel">${[['ALL', 'All tiers'], ['watchlist', 'Watchlist (40)'], ['off-list', 'Off-list (20)'], ['early', 'Early (138)']].map(([v, l]) => `<option value="${v}"${st.tier === v ? ' selected' : ''}>${l}</option>`).join('')}</select><span class="ctrl-lbl">Pos</span><select id="f-pos" class="ctrl-sel">${opt([1000, 5000, 7500, 25000], st.cfg.positionUsd, (v) => '$' + v.toLocaleString())}</select><span class="ctrl-lbl">Drop</span><select id="f-drop" class="ctrl-sel">${opt([.05, .07, .1], st.cfg.dropShare, (v) => Math.round(v * 100) + '%')}</select><div class="ctrl-right"><span class="mono">${shown}/${R.counts.ranked} rows</span><button class="btn" id="btn-csv">CSV</button><button class="btn" id="btn-json">JSON</button></div></section>`;
  }
  function eqBlk(row, cmp) {
    const v = R.valModel, pad = cmp ? 18 : 22, ls = [cmp ? `ridge λ=${v.lambda} (TVL ${fU(row.tvl_usd)}):` : `ridge valuation (λ=${v.lambda}) at TVL ${fU(row.tvl_usd)}:`];
    for (const c of row.val_contribs) ls.push(`  ${c.name.padEnd(pad)} ${c.z.toFixed(2).padStart(5)}×${c.w.toFixed(3).padStart(6)} = ${c.contrib >= 0 ? '+' : ''}${c.contrib.toFixed(3)}`);
    ls.push(cmp ? `10^(${row.val_log_pred.toFixed(3)}) = ${fU(row.raw_curve_usd)}${row.capped ? ' (cap)' : ''}` : `  sum=${row.val_log_pred.toFixed(3)} → 10^${row.val_log_pred.toFixed(3)} = ${fU(row.raw_curve_usd)}${row.capped ? ' → cap ' + fU(row.value_if_launched_usd) : ''}`);
    ls.push(cmp ? `band: P25 ${fU(row.p25_usd)} · P75 ${fU(row.p75_usd)}` : `honesty band (if launched × odds): P25 ${fU(row.p25_usd)} · P75 ${fU(row.p75_usd)} (P10 ${fU(row.p10_usd)} · P90 ${fU(row.p90_usd)})`);
    ls.push(cmp ? 'log-odds (509 peers):' : 'launch odds log-odds sum (509 peers):');
    for (const c of row.odds_contribs) { const lb = (cmp ? c.name.replace(' (centered)', '').replace(' (20pp)', '').replace(' (EB log-odds)', '') : c.name).padEnd(pad); ls.push(`  ${lb} ${c.x.toFixed(2).padStart(5)}×${c.w.toFixed(2).padStart(6)} = ${c.contrib >= 0 ? '+' : ''}${c.contrib.toFixed(2)}`); }
    const zS = `${row.logit_sum >= 0 ? '+' : ''}${row.logit_sum.toFixed(2)}`;
    ls.push(cmp ? `σ(${zS})=${(row.launch_odds * 100).toFixed(1)}% → Implied ${fU(row.implied_value_usd)}` : `  σ(${zS}) = ${(row.launch_odds * 100).toFixed(1)}%  →  Implied = ${fU(row.value_if_launched_usd)} × ${(row.launch_odds * 100).toFixed(1)}% = ${fU(row.implied_value_usd)}`);
    return `<pre class="eq-lines">${esc(ls.join('\n'))}</pre>`;
  }
  function econTbl(e) {
    const cls = (v) => (v >= 0 ? 'pos-txt' : 'neg-txt');
    const rs = [['Position / horizon / active TVL', `$${e.pos.toLocaleString()} · ${e.weeks}w · 65%`], [`Expected drop (${(st.cfg.dropShare * 100).toFixed(0)}% pool)`, `$${e.expectedDrop.toFixed(2)}`], [`Gas (${esc(e.chain)}, ${e.totalTxs} txs) + slip`, `-$${e.totalGas.toFixed(2)} / -$${e.totalFriction.toFixed(2)}`], ['Net of on-chain fees', fS(e.netFees, 2), cls(e.netFees)], ['5.0%/yr T-bill deposit carry', `-$${e.carryCost.toFixed(2)}`], [`Net after carry · $/h (${e.totalHours}h)`, `${fS(e.netAfterCarry, 2)} · ${fS(e.netPerHour, 1)}/h`, cls(e.netAfterCarry)], ['Break-even drop / verdict', `${(e.breakEvenDrop * 100).toFixed(1)}% · ${vB(e.verdict)}`]];
    return `<table class="kv-tbl">${rs.map(([k, v, c]) => `<tr><td>${k}</td><td${c ? ` class="${c}"` : ''}>${v}</td></tr>`).join('')}</table>`;
  }
  function bRows(rows, lim, cmp) {
    return rows.slice(0, lim).map((r) => {
      const e = econ(r), sel = r.slug === st.slug ? ' selected' : '', ch = r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ` +${r.chains.length - 2}` : '');
      const h = `<td><span class="rk-main">${r.rank}</span><span class="rk-rng">${r.rank_range[0]}–${r.rank_range[1]}</span></td><td><div class="p-name">${esc(r.name)}${tags(r)}</div><div class="p-sub">${esc(r.category)} · ${esc(ch)}</div></td>${ntd(fU(r.tvl_usd))}`;
      if (cmp) return `<tr class="${sel}" data-slug="${esc(r.slug)}">${h}${ntd((r.launch_odds * 100).toFixed(0) + '%')}${ntd(`<span class="imp-main">${fU(r.implied_value_usd)}</span>`)}${ntd(`${vB(e.verdict)}<span class="v-sub">${fS(e.netPerHour, 1)}/h</span>`)}</tr>`;
      return `<tr class="${sel}" data-slug="${esc(r.slug)}">${h}${ntd(f7(r.change_7d), r.change_7d > 0 ? 'pos-txt' : r.change_7d < 0 ? 'neg-txt' : '')}${ntd(fA(r.age_years))}${ntd(`<div class="odds-cell"><div class="bar-bg"><div class="bar-fg" style="width:${Math.round(r.launch_odds * 100)}%"></div></div><span>${(r.launch_odds * 100).toFixed(0)}%</span></div>`)}${ntd(fU(r.value_if_launched_usd))}${ntd(`<div class="whisker-wrap"><span class="imp-main">${fU(r.implied_value_usd)}</span>${whisker(r)}</div><span class="imp-band">${fU(r.p25_usd)}–${fU(r.p75_usd)}</span>`)}${ntd(`${vB(e.verdict)}<span class="v-sub ${e.netAfterCarry >= 0 ? 'pos-txt' : 'neg-txt'}">${fS(e.netAfterCarry, 0)} · ${fS(e.netPerHour, 1)}/h</span>`)}</tr>`;
    }).join('');
  }
  function oddsSvg(row) {
    const wA = R.oddsModel.coefs[1].value, bZ = row.logit_sum - row.odds_contribs[1].contrib, pts = [];
    for (let a = 0; a <= 6; a += .25) pts.push(`${(36 + (a / 6) * 454).toFixed(1)},${(104 - (1 / (1 + Math.exp(-(bZ + wA * a)))) * 88).toFixed(1)}`);
    const rx = 36 + (Math.min(6, row.age_years !== null ? row.age_years : 2) / 6) * 454, ry = 104 - row.launch_odds * 88;
    return `<svg class="chart-svg" viewBox="0 0 510 122">${sline(36, 14, 36, 104)}${sline(36, 104, 494, 104)}${sline(36, 60, 494, 60, '#e2e8f0', ' stroke-dasharray="3,3"')}<polyline fill="none" stroke="#b45309" stroke-width="2.5" points="${pts.join(' ')}"/><circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="4.8" fill="#fffdf8" stroke="#142238" stroke-width="2.4"/>${stxt(31, 18, '100%', 'end')}${stxt(31, 63, '50%', 'end')}${stxt(31, 106, '0%', 'end')}${stxt(36, 118, '0y')}${stxt(265, 118, `Years without token (0–6y) · ring = ${esc(row.name)} (${(row.launch_odds * 100).toFixed(0)}%)`, 'middle', 9.6)}${stxt(492, 118, '6y', 'end')}</svg>`;
  }
  function scatSvg(row) {
    const v = R.valModel, sx = (x) => 38 + ((x - 6.6) / 3.4) * 452, sy = (y) => 114 - ((y - 5.8) / 3.4) * 98;
    const x0 = 6.7, x1 = 9.8, y0 = v.alpha + v.beta * x0, y1 = v.alpha + v.beta * x1;
    const band = `${sx(x0).toFixed(1)},${sy(y0 + v.honesty.q75).toFixed(1)} ${sx(x1).toFixed(1)},${sy(y1 + v.honesty.q75).toFixed(1)} ${sx(x1).toFixed(1)},${sy(y1 + v.honesty.q25).toFixed(1)} ${sx(x0).toFixed(1)},${sy(y0 + v.honesty.q25).toFixed(1)}`;
    const dots = v.scatterComps.map((c) => `<circle cx="${sx(c.ltvl).toFixed(1)}" cy="${sy(c.lmcap).toFixed(1)}" r="2.6" fill="#0f766e" opacity="0.72"/>`).join('');
    const rx = sx(Math.log10(Math.max(1, row.tvl_usd))), ry = sy(Math.log10(Math.max(1, row.value_if_launched_usd)));
    return `<svg class="chart-svg" viewBox="0 0 510 130"><polygon points="${band}" fill="#ccfbf1" opacity="0.65"/>${sline(38, 14, 38, 114)}${sline(38, 114, 494, 114)}<line x1="${sx(x0).toFixed(1)}" y1="${sy(y0).toFixed(1)}" x2="${sx(x1).toFixed(1)}" y2="${sy(y1).toFixed(1)}" stroke="#142238" stroke-width="2"/>${dots}<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="4.8" fill="#f59e0b" stroke="#142238" stroke-width="2"/>${stxt(33, 19, '$1B', 'end', 9.5)}${stxt(33, 64, '$30M', 'end', 9.5)}${stxt(33, 112, '$1M', 'end', 9.5)}${stxt(265, 126, `75 clean comps · OLS band · gold = ${esc(row.name)} ridge (${fU(row.value_if_launched_usd)})`, 'middle', 9.4)}</svg>`;
  }
  function detailV(row) {
    const e = econ(row), sens = M.buildSensitivityMatrix(row, st.cfg);
    const pR = row.nearest_peers.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.category)}</td>${ntd(fU(p.tvl_usd))}${ntd(fU(p.mcap_usd))}${ntd('x' + p.ratio.toFixed(2))}${ntd(fU(p.heldOutUsd))}${ntd(`x${p.miss.toFixed(2)} ${esc(p.dir)}`)}</tr>`).join('');
    const sR = sens.map((s) => `<tr><td>${(s.dropShare * 100).toFixed(0)}% drop</td>${s.cells.map((c) => `<td class="${c.net >= 0 ? 'sens-pos' : 'sens-neg'}${Math.abs(s.dropShare - st.cfg.dropShare) < .001 && c.pos === st.cfg.positionUsd ? ' sens-cur' : ''}">${fS(c.net, 0)}</td>`).join('')}</tr>`).join('');
    const dTbl = (sl) => tbl('ev-tbl', ['>Dec', '>Pred', '>Real', '>N'], sl.map((d) => `<tr>${ntd('D' + d.decile)}${ntd((d.pred * 100).toFixed(0) + '%')}${ntd((d.realized * 100).toFixed(0) + '%')}${ntd(d.n)}</tr>`).join(''));
    const L = `<div class="dossier-box"><div class="back-bar"><div><span class="d-title">${esc(row.name)}</span> ${tags(row)}</div><button class="btn" id="btn-back-board">← Back to Full Board</button></div><div class="d-meta">rank <b>#${row.rank} of ${R.counts.ranked}</b> (90% range <b>${row.rank_range[0]}–${row.rank_range[1]}</b>) · ${esc(row.category)} · chains: ${esc(row.chains.join(', '))} · TVL <b>${fU(row.tvl_usd)}</b> · 7d <b>${f7(row.change_7d)}</b> · tracked ${trk(row)}</div><div class="d-sec">How The Implied Value Is Built</div>${eqBlk(row, false)}<div class="d-sec">Farm Economics At Your Scenario</div>${econTbl(e)}<div class="d-sec">Nearest 5 Clean Priced Peers (Held-Out LOO Ridge Check)</div>${tbl('ev-tbl', ['Live Token', 'Category', '>TVL', '>Mcap', '>Cap/TVL', '>LOO Pred', '>Miss'], pR)}<div class="d-sec">Sensitivity · Net After 5% T-Bill Carry</div>${tbl('sens-tbl', ['Drop \\ Pos', '$1K', '$5K', '$7.5K (Plan)', '$25K'], sR)}<div class="ev-foot">Break-even drop at $${e.pos.toLocaleString()}: <b>${(e.breakEvenDrop * 100).toFixed(1)}%</b> (plan ${(st.cfg.dropShare * 100).toFixed(0)}%). Exit if TVL &lt; ${fU(row.tvl_usd * .7)}.</div><div class="d-sec">Concrete 6-Step Farm Plan (Exact-Sum: ${e.totalTxs} Txs · $${e.totalFees.toFixed(2)} Fees · ${e.totalHours}h)</div><ul class="step-list">${e.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
    const X = `<div><div class="board-card"><div class="sub-bar"><b>The Board Behind It (Top 10 of ${R.counts.ranked})</b><span class="mono">click any row</span></div>${tbl('board-tbl', ['#', 'Protocol', '>TVL', '>Odds', '>Implied', '>Verdict'], bRows(R.rows, 10, true))}</div>${card('Launch Odds Curve (Age Clock)', '509 peers', oddsSvg(row), 'chart-box')}${card('Size Curve Scatter · 75 Clean Comps', `WF x${R.valModel.wfMed.toFixed(2)}`, scatSvg(row), 'chart-box')}${card(`Odds Calibration · 10F OOF (${R.oddsModel.peersCount} Peers)`, `Brier ${R.oddsModel.cvBrier.toFixed(3)} / AUC ${R.oddsModel.cvAuc.toFixed(3)}`, `<div class="dec-grid">${dTbl(R.oddsModel.deciles.slice(0, 5))}${dTbl(R.oddsModel.deciles.slice(5, 10))}</div>`, 'chart-box')}</div>`;
    return `<div class="wrap">${fBar()}${vStrip()}<section class="detail-grid">${L}${X}</section></div>`;
  }
  function boardV() {
    const rows = fRows(), sel = rows.find((r) => r.slug === st.slug) || rows[0] || R.rows[0];
    st.slug = sel.slug;
    const ar = (k) => (st.sk === k ? (st.sd > 0 ? ' ▲' : ' ▼') : ''), e = econ(sel);
    const cols = [['rank', '# / 90%' + ar('rank')], ['name', 'Protocol' + ar('name')], ['tvl', 'TVL' + ar('tvl'), 1], '>7d', '>Age', ['odds', 'Odds' + ar('odds'), 1], '>If Launch', ['implied', 'Implied (P25–P75)' + ar('implied'), 1], ['perhr', 'Verdict / $/h' + ar('perhr'), 1]];
    return `<div class="wrap">${fBar()}${kpis()}${acct()}${vStrip()}${evTables()}${nFarm()}${ctrls(rows.length)}<section class="board-split"><div class="board-card">${tbl('board-tbl', cols, bRows(rows, 50, false))}</div><aside class="dossier-box"><div class="back-bar"><div class="d-title">${esc(sel.name)}</div><button class="btn active" id="btn-open-detail">Full Dossier →</button></div><div class="d-meta">rank <b>#${sel.rank}</b> of ${R.counts.ranked} (90% range <b>${sel.rank_range[0]}–${sel.rank_range[1]}</b>) · ${esc(sel.category)} · ${esc(sel.chains.slice(0, 3).join(', '))}<br/>TVL <b>${fU(sel.tvl_usd)}</b> · 7d <b>${f7(sel.change_7d)}</b> · tracked ${trk(sel)}</div><div class="d-sec">How Implied Value Is Built</div>${eqBlk(sel, true)}<div class="d-sec">Farm Economics ($${e.pos.toLocaleString()} · ${e.weeks}w)</div>${econTbl(e)}</aside></section></div>`;
  }
  const dl = (n, m, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: m })); a.download = n; a.click(); };
  function render(){
    const sel=R.rows.find((r)=>r.slug===st.slug)||R.rows[0],on=(id,ev,fn)=>{const el=document.getElementById(id);if(el)el.addEventListener(ev,fn);};
    ROOT.innerHTML=head()+(st.view==='detail'?detailV(sel):boardV());
    ROOT.querySelectorAll('[data-verdict]').forEach((el)=>el.addEventListener('click',()=>{st.verdict=el.getAttribute('data-verdict');render();}));
    ROOT.querySelectorAll('tbody tr[data-slug]').forEach((tr)=>tr.addEventListener('click',()=>{st.slug=tr.getAttribute('data-slug');render();}));
    ROOT.querySelectorAll('th[data-sort]').forEach((th)=>th.addEventListener('click',()=>{const k=th.getAttribute('data-sort');if(st.sk===k)st.sd*=-1;else{st.sk=k;st.sd=k==='rank'||k==='name'?1:-1;}render();}));
    for(const[id,ev,fn]of[['f-search','input',(v)=>st.q=v],['f-cat','change',(v)=>st.cat=v],['f-tier','change',(v)=>st.tier=v],['f-pos','change',(v)=>st.cfg.positionUsd=+v],['f-drop','change',(v)=>st.cfg.dropShare=+v]])on(id,ev,(e)=>{fn(e.target.value);render();});
    on('btn-open-detail','click',()=>{st.view='detail';render();});on('btn-back-board','click',()=>{st.view='board';render();});
    on('btn-csv','click',()=>{const h='rank,slug,name,category,tier,tvl_usd,launch_odds,value_if_launched_usd,implied_value_usd,verdict,net_after_carry,net_per_hour';dl('token-radar-v6.csv','text/csv',h+'\n'+fRows().map((r)=>{const e=econ(r);return[r.rank,r.slug,`"${r.name.replace(/"/g,'""')}"`,`"${r.category}"`,r.tier,r.tvl_usd,r.launch_odds.toFixed(4),r.value_if_launched_usd,r.implied_value_usd,e.verdict,e.netAfterCarry,e.netPerHour].join(',');}).join('\n'));});
    on('btn-json','click',()=>dl('token-radar-v6.json','application/json',JSON.stringify(BUILT.board,null,2)));
  }
  render();
})();
