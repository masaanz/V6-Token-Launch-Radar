// Token Radar V5 — Deterministic Valuation, Launch-Odds & Farm-Economics Engine
(function (root) {
  'use strict';
  const BR_CAT = new Set(['Bridge', 'Canonical Bridge']);
  const LS_CAT = new Set(['Liquid Staking', 'Liquid Restaking', 'Restaked BTC']);
  const SA_CAT = new Set([...BR_CAT, ...LS_CAT, 'CEX']);
  const EX_RE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
  const VER_RE = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
  const WRAP_RE = /\b(wrapped|staked|staking)\b/i;
  const YLD_CAT = new Set(['Yield', 'Yield Aggregator', 'Onchain Capital Allocator', 'Risk Curators', 'Basis Trading', 'Liquidity Manager', 'Leveraged Farming', 'Farm', 'Vaults', 'Restaking', 'CDP Manager']);
  const GEN_BR = new Set('the open meta defi liquid wrapped staked stake swap yield chain coin crypto token pool vault finance protocol network capital global digital hyper super multi cross omni prime first zero one bit eth btc sol usd'.split(' '));
  const GAS = {}; for (const [g, cs] of [[4.5, 'Ethereum'], [5.5, 'Bitcoin'], [.05, 'Solana,Algorand,Stellar,Proton,Ronin'], [.08, 'Sui,Aptos'], [.1, 'Polygon,Sonic,Hyperliquid L1,Kava,Noble'], [.15, 'Base,Mantle,Ink,Monad,Plasma'], [.18, 'Linea'], [.2, 'Arbitrum,Optimism,Berachain,BSquared'], [.25, 'Starknet,BSC,Binance,Babylon Genesis,Mezo'], [.35, 'Avalanche,Bittensor'], [.45, 'Tron']]) for (const c of cs.split(',')) GAS[c] = g;
  const DEFAULT_FARM = { positionUsd: 7500, weeks: 12, dropShare: .07, activeTvlShare: .65, carryApr: .05, farmBarPerHr: 35 };
  const zeros = (n) => new Array(n).fill(0);
  const hasTok = (p) => p.gecko_id !== null || p.symbol !== null;
  const daysOf = (s) => { if (!s) return null; const m = Date.parse(s + 'T00:00:00Z'); return Number.isFinite(m) ? m / 864e5 : null; };
  const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const sig = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
  const logit = (p) => { const c = clamp(p, .02, .98); return Math.log(c / (1 - c)); };
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
  const quantile = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), i = q * (s.length - 1), l = Math.floor(i), h = Math.ceil(i); return s[l] + (s[h] - s[l]) * (i - l); };
  const median = (a) => quantile(a, .5);
  const stdDev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
  const dot = (a, b) => a.reduce((s, v, j) => s + v * b[j], 0);
  const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const brandKey = (n) => { const t = (n || '').toLowerCase().match(/[a-z0-9]+/g); return !t || !t.length ? '' : t[0].length >= 3 ? t[0] : (t.length > 1 ? t[0] + '_' + t[1] : t[0]); };
  const byDateSlug = (a, b) => (a.listed_at !== b.listed_at ? (a.listed_at < b.listed_at ? -1 : 1) : (a.slug < b.slug ? -1 : 1));
  const leaveOut = (a, i) => a.slice(0, i).concat(a.slice(i + 1));
  function solveLin(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++)if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c] || 1e-12;
      for (let r = c + 1; r < n; r++) { const f = M[r][c] / d; for (let k = c; k <= n; k++)M[r][k] -= f * M[c][k]; }
    }
    const x = zeros(n);
    for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++)s -= M[r][k] * x[k]; x[r] = s / (M[r][r] || 1e-12); }
    return x;
  }
  function solveRidge(X, y, l2) {
    const p = X[0].length, A = Array.from({ length: p }, () => zeros(p)), B = zeros(p);
    for (let i = 0; i < X.length; i++)for (let j = 0; j < p; j++) { B[j] += X[i][j] * y[i]; for (let k = j; k < p; k++)A[j][k] += X[i][j] * X[i][k]; }
    for (let j = 0; j < p; j++) { for (let k = 0; k < j; k++)A[j][k] = A[k][j]; A[j][j] += j > 0 ? l2 : 1e-9; }
    return solveLin(A, B);
  }
  // Ridge helpers: z-scored design, EB category effect, LOO lambda grid
  const RIDGE_K = 12;
  const RIDGE_GRID = [0.01, 0.1, 1, 10, 30, 100];
  const RIDGE_FEATS = ['cat_eb', 'age', 'growth', 'chains'];
  function ridgeDesign(tr, feats, lambda) {
    const base = fitOls(tr);
    const catSum = new Map(), catN = new Map();
    for (const r of tr) {
      const c = r.category || 'Other';
      const res = r._lmcap - (base.alpha + base.beta * r._ltvl);
      catSum.set(c, (catSum.get(c) || 0) + res);
      catN.set(c, (catN.get(c) || 0) + 1);
    }
    const catEB = new Map();
    for (const [c, s] of catSum) catEB.set(c, s / (catN.get(c) + RIDGE_K));
    const rawF = (r) => {
      const f = [1, r._ltvl];
      if (feats.includes('cat_eb')) f.push(catEB.get(r.category || 'Other') || 0);
      if (feats.includes('age')) f.push(Math.log1p(r._age !== null ? r._age : 2));
      if (feats.includes('growth')) f.push(clamp(r.change_7d !== null ? r.change_7d : 0, -40, 40) / 100);
      if (feats.includes('chains')) f.push(Math.log2(Math.max(1, r.chains.length)));
      if (feats.includes('placebo')) f.push((r.slug.length - 12) / 10);
      return f;
    };
    const Xraw = tr.map(rawF), p = Xraw[0].length;
    const mu = zeros(p), sd = zeros(p);
    for (let j = 1; j < p; j++) {
      const col = Xraw.map((x) => x[j]);
      mu[j] = mean(col); sd[j] = stdDev(col) || 1;
    }
    const std = (x) => x.map((v, j) => (j === 0 ? 1 : (v - mu[j]) / sd[j]));
    const X = Xraw.map(std), y = tr.map((r) => r._lmcap);
    const w = solveRidge(X, y, lambda);
    return { w, mu, sd, catEB, rawF, std, feats, lambda };
  }
  const ridgePredict = (m, r) => dot(m.std(m.rawF(r)), m.w);
  function fitOls(rows) {
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const r of rows) { sx += r._ltvl; sy += r._lmcap; }
    const mx = sx / rows.length, my = sy / rows.length;
    for (const r of rows) { const dx = r._ltvl - mx; sxx += dx * dx; sxy += dx * (r._lmcap - my); }
    const beta = sxx > 0 ? sxy / sxx : 0; return { alpha: my - beta * mx, beta };
  }
  function fitHuber(rows, d) {
    let { alpha, beta } = fitOls(rows);
    for (let it = 0; it < 25; it++) {
      let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      const ws = rows.map((r) => { const e = Math.abs(r._lmcap - (alpha + beta * r._ltvl)), w = e <= d ? 1 : d / e; sw += w; sx += w * r._ltvl; sy += w * r._lmcap; return w; });
      const mx = sx / sw, my = sy / sw;
      for (let i = 0; i < rows.length; i++) { const dx = rows[i]._ltvl - mx; sxx += ws[i] * dx * dx; sxy += ws[i] * dx * (rows[i]._lmcap - my); }
      beta = sxx > 0 ? sxy / sxx : 0; alpha = my - beta * mx;
    }
    return { alpha, beta };
  }
  function fitLogReg(X, y, l2, maxIt, initW) {
    const p = X[0].length, w = initW ? initW.slice() : zeros(p); let H;
    for (let it = 0; it < (maxIt || 30); it++) {
      const g = zeros(p); H = Array.from({ length: p }, () => zeros(p));
      for (let i = 0; i < X.length; i++) {
        const pr = sig(dot(w, X[i])), df = pr - y[i], wt = Math.max(pr * (1 - pr), 1e-6);
        for (let j = 0; j < p; j++) { g[j] += df * X[i][j]; for (let k = j; k < p; k++)H[j][k] += wt * X[i][j] * X[i][k]; }
      }
      for (let j = 0; j < p; j++) { for (let k = 0; k < j; k++)H[j][k] = H[k][j]; if (j > 0) { g[j] += l2 * w[j]; H[j][j] += l2; } else H[j][j] += 1e-6; }
      const st = solveLin(H, g); let mx = 0;
      for (let j = 0; j < p; j++) { w[j] -= st[j]; mx = Math.max(mx, Math.abs(st[j])); }
      if (mx < 1e-7) break;
    }
    const se = Array.from({ length: p }, (_, i) => { const e = zeros(p); e[i] = 1; return Math.sqrt(Math.max(0, solveLin(H, e)[i])); });
    return { w, se };
  }
  const brier = (yt, yp) => mean(yt.map((y, i) => (yp[i] - y) ** 2));
  function auc(yt, yp) {
    const ps = yt.map((y, i) => [yp[i], y]).sort((a, b) => a[0] - b[0]);
    const pos = yt.reduce((s, v) => s + v, 0), neg = yt.length - pos; if (!pos || !neg) return .5;
    let rs = 0;
    for (let i = 0; i < ps.length;) {
      let j = i; while (j < ps.length && ps[j][0] === ps[i][0]) j++;
      const ar = .5 * (i + 1 + j); for (let k = i; k < j; k++)if (ps[k][1] === 1) rs += ar; i = j;
    }
    return (rs - (pos * (pos + 1)) / 2) / (pos * neg);
  }
  // Exact 758-protocol accounting: every protocol assigned to exactly one bucket
  function classifyProtocols(snap) {
    const d0 = daysOf(snap.as_of), wl = new Set(snap.watchlist), bMap = new Map();
    const all = snap.protocols.map((p) => {
      const bk = brandKey(p.name), d = daysOf(p.listed_at);
      const r = { ...p, _age: d === null ? null : Math.max(0, (d0 - d) / 365.25), _ltvl: Math.log10(Math.max(1, p.tvl_usd)), _lmcap: p.mcap_usd > 0 ? Math.log10(p.mcap_usd) : null, _brand: bk, _hasTok: hasTok(p), _wl: wl.has(p.slug) };
      if (bk && !GEN_BR.has(bk)) { if (!bMap.has(bk)) bMap.set(bk, []); bMap.get(bk).push(r); }
      return r;
    });
    const b = { rw: [], ro: [], re: [], lc: [], lo: [], ln: [], ob: [], ol: [], oe: [], ow: [] };
    for (const p of all) {
      const cat = p.category || '', chs = p.chains || [], nl = p.name.toLowerCase();
      p._ownChain = chs.length === 1 && (nl.includes(chs[0].toLowerCase()) || (nl.length >= 4 && chs[0].toLowerCase().includes(nl)));
      p._sibs = (p._brand && !GEN_BR.has(p._brand)) ? (bMap.get(p._brand) || []).filter((s) => s.slug !== p.slug && s._hasTok).map((s) => s.symbol || s.name) : [];
      if (p._hasTok) {
        if (!SA_CAT.has(cat) && p.mcap_usd > 0) (p.mcap_usd >= 1e6 && p.mcap_usd / p.tvl_usd <= 5 ? b.lc : b.lo).push(p);
        else b.ln.push(p);
      } else if (p._wl) { p._tier = 'watchlist'; b.rw.push(p); }
      else if (BR_CAT.has(cat)) b.ob.push(p);
      else if (LS_CAT.has(cat)) b.ol.push(p);
      else if (cat === 'CEX' || EX_RE.test(p.name)) b.oe.push(p);
      else if (VER_RE.test(p.name) || WRAP_RE.test(p.name)) b.ow.push(p);
      else if (p.tvl_usd >= snap.floor_usd) { p._tier = 'off-list'; b.ro.push(p); }
      else { p._tier = 'early'; b.re.push(p); }
    }
    const ranked = b.rw.concat(b.ro, b.re), all94 = b.lc.concat(b.lo), sa = b.ob.concat(b.ol, b.oe, b.ow);
    return {
      bMap, ranked, compsClean: b.lc, compsOut: b.lo, compsAll94: all94,
      peers509: ranked.concat(all.filter((p) => p._hasTok && !SA_CAT.has(p.category || ''))).sort((x, y) => (x.slug < y.slug ? -1 : 1)),
      neverRankedTop: sa.slice().sort((x, y) => y.tvl_usd - x.tvl_usd).slice(0, 7),
      counts: { total: all.length, ranked: ranked.length, watchlist: b.rw.length, offlist: b.ro.length, early: b.re.length, liveTotal: b.lc.length + b.lo.length + b.ln.length, cleanComps: b.lc.length, outlierComps: b.lo.length, pricedAll94: all94.length, liveNoCap: b.ln.length, setAsideTotal: sa.length, outBridge: b.ob.length, outLs: b.ol.length, outExchange: b.oe.length, outWrapped: b.ow.length },
    };
  }
  // Value Model: ridge-regularized size curve + greedy feature gate (LOO & Walk-Forward) + Honesty Bands
  function fitValueModel(cls) {
    const comps = cls.compsClean, dated = comps.filter((r) => r.listed_at).sort(byDateSlug), wfS = Math.floor(dated.length / 2);
    const evalPred = (mk) => {
      const lE = [], lR = [], wE = [], wR = [];
      for (let i = 0; i < comps.length; i++) { const p = mk(leaveOut(comps, i)); const e = comps[i]._lmcap - p(comps[i]); lR.push(e); lE.push(10 ** Math.abs(e)); }
      for (let i = wfS; i < dated.length; i++) { const p = mk(dated.slice(0, i)); const e = dated[i]._lmcap - p(dated[i]); wR.push(e); wE.push(10 ** Math.abs(e)); }
      return { looMed: median(lE), looRmse: Math.sqrt(mean(lR.map((r) => r * r))), wfMed: median(wE), wfMean: mean(wE), wfRmse: Math.sqrt(mean(wR.map((r) => r * r))), lR };
    };
    const olsMk = (tr) => { const f = fitOls(tr); return (r) => f.alpha + f.beta * r._ltvl; };
    const ridgeMk = (feats, lambda) => (tr) => { const m = ridgeDesign(tr, feats, lambda); return (r) => ridgePredict(m, r); };
    const flatMk = (tr) => { const off = median(tr.map((r) => r._lmcap - r._ltvl)); return (r) => r._ltvl + off; };
    const base = evalPred(olsMk), flat = evalPred(flatMk);
    // Exhaustive subset x lambda search (deterministic). Gate: a feature set is kept only if it
    // improves LOO median by >=1% relative AND does not worsen WF median vs the OLS baseline.
    // The 1% floor rejects noise-level gains (e.g. the slug-length placebo) while admitting real signal.
    const gate = (ev) => ev.looMed <= base.looMed * 0.99 && ev.wfMed <= base.wfMed;
    let keptFeats = [], chosenLam = null, chosenEval = base;
    const nF = RIDGE_FEATS.length;
    for (let mask = 1; mask < (1 << nF); mask++) {
      const feats = RIDGE_FEATS.filter((_, i) => mask & (1 << i));
      for (const lam of RIDGE_GRID) {
        const ev = evalPred(ridgeMk(feats, lam));
        if (!gate(ev)) continue;
        const better = !chosenLam
          || ev.looMed < chosenEval.looMed - 1e-9
          || (Math.abs(ev.looMed - chosenEval.looMed) <= 1e-9 && ev.wfMed < chosenEval.wfMed - 1e-9)
          || (Math.abs(ev.looMed - chosenEval.looMed) <= 1e-9 && Math.abs(ev.wfMed - chosenEval.wfMed) <= 1e-9 && feats.length < keptFeats.length);
        if (better) { keptFeats = feats; chosenLam = lam; chosenEval = ev; }
      }
    }
    const mkFinal = (tr) => (keptFeats.length ? ridgeMk(keptFeats, chosenLam)(tr) : olsMk(tr));
    const fit = fitOls(comps), capP85 = Math.round(quantile(comps.map((r) => r.mcap_usd), .85));
    const predict = mkFinal(comps), lR = chosenEval.lR;
    let in50 = 0, in80 = 0;
    for (let i = 0; i < lR.length; i++) {
      const o = leaveOut(lR, i);
      if (lR[i] >= quantile(o, .25) && lR[i] <= quantile(o, .75)) in50++;
      if (lR[i] >= quantile(o, .1) && lR[i] <= quantile(o, .9)) in80++;
    }
    const compHO = new Map();
    for (let i = 0; i < comps.length; i++) {
      const p = mkFinal(leaveOut(comps, i)), pr = Math.min(capP85, 10 ** p(comps[i]));
      compHO.set(comps[i].slug, { predUsd: Math.round(pr), miss: pr > comps[i].mcap_usd ? pr / comps[i].mcap_usd : comps[i].mcap_usd / pr, dir: pr >= comps[i].mcap_usd ? 'over' : 'under' });
    }
    const errOf = (a) => median(a.map((r) => 10 ** Math.abs(r._lmcap - predict(r))));
    // Ablation table for UI: flat, OLS size, each ridge feature (single add), placebo.
    const abl = [
      { id: 'flat', label: 'Flat median cap/TVL', base: true, looMed: flat.looMed, looRmse: flat.looRmse, wfMed: flat.wfMed, wfRmse: flat.wfRmse, status: 'baseline', lR: flat.lR, wfMean: flat.wfMean },
      { id: 'size', label: 'log10 TVL (OLS size curve)', base: true, looMed: base.looMed, looRmse: base.looRmse, wfMed: base.wfMed, wfRmse: base.wfRmse, status: 'baseline', lR: base.lR, wfMean: base.wfMean },
    ];
    for (const feat of RIDGE_FEATS) {
      let bl = null, bev = null;
      for (const lam of RIDGE_GRID) { const ev = evalPred(ridgeMk([feat], lam)); if (!bev || ev.looMed < bev.looMed) { bev = ev; bl = lam; } }
      abl.push({ id: feat, label: '+ ' + feat + ' (ridge λ=' + bl + ')', base: false, looMed: bev.looMed, looRmse: bev.looRmse, wfMed: bev.wfMed, wfRmse: bev.wfRmse, status: keptFeats.includes(feat) ? 'kept' : 'out', lR: bev.lR, wfMean: bev.wfMean });
    }
    const pl = evalPred(ridgeMk(['placebo'], 1));
    abl.push({ id: 'placebo', label: 'placebo: slug length', base: false, looMed: pl.looMed, looRmse: pl.looRmse, wfMed: pl.wfMed, wfRmse: pl.wfRmse, status: gate(pl) ? 'kept' : 'rejected', lR: pl.lR, wfMean: pl.wfMean });
    return { alpha: fit.alpha, beta: fit.beta, capP85, predict, keptFeats, lambda: chosenLam, ablation: abl, wfMed: chosenEval.wfMed, wfMean: chosenEval.wfMean, looMed: chosenEval.looMed, flatLooMed: flat.looMed, all94Med: errOf(cls.compsAll94), out19Med: errOf(cls.compsOut), honesty: { p50: in50 / lR.length, p80: in80 / lR.length, in50, in80, n: lR.length, q10: quantile(lR, .1), q25: quantile(lR, .25), q75: quantile(lR, .75), q90: quantile(lR, .9) }, compHO, keptCount: keptFeats.length, testedCount: RIDGE_FEATS.length, placeboRejected: !gate(pl) };
  }
  // Launch Odds Model: L2 Logistic Regression on 509 peers (strict OOF 10-fold & Walk-Forward)
  function fitOddsModel(cls) {
    const peers = cls.peers509, K = 12, L2 = 2.0;
    const fitSt = (tr) => {
      let tok = 0; const ages = [], cn = new Map(), cy = new Map(), sl = new Set();
      for (const r of tr) { sl.add(r.slug); if (r._hasTok) tok++; if (r._age !== null) ages.push(r._age); const c = r.category || 'Other'; cn.set(c, (cn.get(c) || 0) + 1); cy.set(c, (cy.get(c) || 0) + (r._hasTok ? 1 : 0)); }
      const base = tok / tr.length, medAge = ages.length ? median(ages) : 2, blo = logit(base), ceb = new Map();
      for (const [c, n] of cn.entries()) ceb.set(c, logit(((cy.get(c) || 0) + K * base) / (n + K)) - blo);
      return { base, medAge, ceb, sl };
    };
    const hasSib = (r, sl) => (!r._brand || GEN_BR.has(r._brand)) ? 0 : ((cls.bMap.get(r._brand) || []).some((s) => s.slug !== r.slug && (!sl || sl.has(s.slug)) && s._hasTok) ? 1 : 0);
    const buildF = (r, st, ts) => {
      const f = [1], cat = r.category || 'Other';
      if (ts.includes('age')) f.push(Math.min(r._age !== null ? r._age : st.medAge, 6), r._age === null ? 1 : 0);
      if (ts.includes('tvl')) f.push(r._ltvl - 7.5);
      if (ts.includes('growth')) f.push(clamp(r.change_7d !== null ? r.change_7d : 0, -40, 40) / 20);
      if (ts.includes('family')) f.push(hasSib(r, st.sl));
      if (ts.includes('cat_eb')) f.push(st.ceb.get(cat) || 0);
      if (ts.includes('yield_fam')) f.push(YLD_CAT.has(cat) ? 1 : 0);
      if (ts.includes('chains')) f.push(Math.log2(Math.max(1, r.chains.length)));
      if (ts.includes('placebo')) f.push((r.slug.length - 12) / 10);
      return f;
    };
    const yA = peers.map((r) => (r._hasTok ? 1 : 0)), folds = Array.from({ length: 10 }, () => []);
    let pi = 0, ni = 0; for (let i = 0; i < peers.length; i++)folds[(yA[i] ? pi++ : ni++) % 10].push(i);
    const dated = peers.filter((r) => r.listed_at).sort(byDateSlug), wfS = Math.floor(dated.length * .6);
    const evalT = (ts) => {
      const stA = fitSt(peers), XA = peers.map((r) => buildF(r, stA, ts)), fF = fitLogReg(XA, yA, L2);
      const pIn = XA.map((x) => sig(dot(x, fF.w))), pO = zeros(peers.length);
      for (let f = 0; f < 10; f++) {
        const vs = new Set(folds[f]), tr = peers.filter((_, i) => !vs.has(i)), st = fitSt(tr);
        const wf = fitLogReg(tr.map((r) => buildF(r, st, ts)), tr.map((r) => (r._hasTok ? 1 : 0)), L2);
        for (const i of folds[f]) pO[i] = sig(dot(buildF(peers[i], st, ts), wf.w));
      }
      const wY = [], wP = []; let cw, cst;
      for (let i = wfS; i < dated.length; i++) {
        if ((i - wfS) % 5 === 0) { const tr = dated.slice(0, i); cst = fitSt(tr); cw = fitLogReg(tr.map((r) => buildF(r, cst, ts)), tr.map((r) => (r._hasTok ? 1 : 0)), L2); }
        wP.push(sig(dot(buildF(dated[i], cst, ts), cw.w))); wY.push(dated[i]._hasTok ? 1 : 0);
      }
      return { inBrier: brier(yA, pIn), inAuc: auc(yA, pIn), cvBrier: brier(yA, pO), cvAuc: auc(yA, pO), wfBrier: brier(wY, wP), wfAuc: auc(wY, wP), pO, fF, stA };
    };
    const stg = [
      ['base', 'Base rate (61.1%)', null, 1], ['age', 'years without token + undated', 'age'],
      ['tvl', 'log10 TVL (size)', 'tvl'], ['growth', '7-day TVL growth', 'growth'],
      ['family', 'family token record (OOF)', 'family'], ['cat_eb', 'category (EB shrunk, OOF)', 'cat_eb'],
      ['yield_fam', 'yield-family category', 'yield_fam'], ['chains', 'log2 chain count', 'chains'],
      ['placebo', 'placebo: slug length', 'placebo', 0, 1],
    ];
    const kept = [], abl = []; let best = null;
    for (const [id, label, add, base, plac] of stg) {
      const r = evalT(add ? kept.concat([add]) : []); let st = 'out';
      if (base) { st = 'baseline'; best = r; }
      else if (r.cvBrier < best.cvBrier - .0004 && r.wfBrier < best.wfBrier - .0004) { st = 'kept'; kept.push(add); best = r; }
      else st = plac ? 'rejected' : 'out';
      abl.push({ id, label, base: !!base, cvBrier: r.cvBrier, cvAuc: r.cvAuc, wfBrier: r.wfBrier, wfAuc: r.wfAuc, status: st });
    }
    const prd = best.pO.map((p, i) => ({ p, y: yA[i] })).sort((a, b) => a.p - b.p), deciles = [];
    for (let d = 0; d < 10; d++) { const sl = prd.slice(Math.floor((d * prd.length) / 10), Math.floor(((d + 1) * prd.length) / 10)); deciles.push({ decile: d + 1, pred: mean(sl.map((o) => o.p)), realized: mean(sl.map((o) => o.y)), n: sl.length }); }
    const cL = ['Intercept', 'Years without token', 'Undated flag', 'log10 TVL (centered)', '7d TVL growth (20pp)', 'Family token record', 'Category (EB log-odds)'];
    const coefs = best.fF.w.map((v, i) => ({ name: cL[i], value: v, se: best.fF.se[i] }));
    const predictRow = (r) => {
      const x = buildF(r, best.stA, kept); let z = 0;
      const contribs = x.map((xv, j) => { const c = xv * best.fF.w[j]; z += c; return { name: cL[j], x: xv, w: best.fF.w[j], contrib: c }; });
      return { odds: sig(z), logitSum: z, contribs };
    };
    return { kept, ablation: abl, baseBrier: abl[0].cvBrier, inBrier: best.inBrier, inAuc: best.inAuc, cvBrier: best.cvBrier, cvAuc: best.cvAuc, wfBrier: best.wfBrier, wfAuc: best.wfAuc, weights: best.fF.w, coefs, stA: best.stA, deciles, peersCount: peers.length, livePeersCount: peers.filter((r) => r._hasTok).length, predictRow, keptCount: abl.filter((a) => a.status === 'kept').length, testedCount: abl.filter((a) => !a.base).length, placeboRejected: abl[abl.length - 1].status === 'rejected', buildF };
  }
  // 200 Joint Bootstrap Refits for Parameter SEs & 90% Rank Intervals
  function runBootstrap(cls, oM, vM, B) {
    const rng = rng32(0x5A17F501), comps = cls.compsClean, peers = cls.peers509, ranked = cls.ranked;
    const alphas = [], betas = [], rMap = new Map(ranked.map((r) => [r.slug, []]));
    const XA = peers.map((r) => oM.buildF(r, oM.stA, oM.kept)), yA = peers.map((r) => (r._hasTok ? 1 : 0));
    const XR = ranked.map((r) => oM.buildF(r, oM.stA, oM.kept));
    const feats = vM.keptFeats, lam = vM.lambda;
    for (let b = 0; b < B; b++) {
      const cs = Array.from({ length: comps.length }, () => comps[Math.floor(rng() * comps.length)]);
      const vf = fitOls(cs), capB = quantile(cs.map((r) => r.mcap_usd), .85);
      alphas.push(vf.alpha); betas.push(vf.beta);
      const vm = feats.length ? ridgeDesign(cs, feats, lam) : null;
      const vlog = (r) => (vm ? ridgePredict(vm, r) : vf.alpha + vf.beta * r._ltvl);
      const bx = [], by = []; for (let i = 0; i < peers.length; i++) { const k = Math.floor(rng() * peers.length); bx.push(XA[k]); by.push(yA[k]); }
      const wb = fitLogReg(bx, by, 2.0, 5, oM.weights).w;
      const sc = ranked.map((r, i) => ({ slug: r.slug, v: Math.min(capB, 10 ** vlog(r)) * sig(dot(XR[i], wb)) }));
      sc.sort((a, z) => z.v - a.v || (a.slug < z.slug ? -1 : 1));
      for (let i = 0; i < sc.length; i++)rMap.get(sc[i].slug).push(i + 1);
    }
    const ranges = new Map(); for (const [sl, a] of rMap.entries()) ranges.set(sl, [Math.round(quantile(a, .05)), Math.round(quantile(a, .95))]);
    return { B, alphaSe: stdDev(alphas), betaSe: stdDev(betas), ranges };
  }
  function cheapestChain(chs) {
    if (!chs || !chs.length) return { chain: 'Ethereum', g: 4.5 };
    let b = null; for (const c of chs) { const g = GAS[c] !== undefined ? GAS[c] : .4; if (!b || g < b.g || (g === b.g && c < b.chain)) b = { chain: c, g }; }
    return b;
  }
  const CAT_PROF = [
    ['dex', .0024, 'execute a qualifying spot swap and add concentrated LP depth'],
    ['lend', .0016, 'supply collateral and borrow 25% against it (repaying monthly)'],
    ['deriv', .0024, 'open a delta-hedged perpetual position or deposit into the LP vault'],
    ['predict', .0024, 'place balanced two-sided orders or provide order-book liquidity'],
    ['rwa|cdp', .0016, 'mint or hold the protocol receipt token inside a verified vault'],
    ['curator|allocator|yield', .002, 'deposit into the flagship curated vault and keep balance staked'],
  ];
  const catProfile = (cat) => { const c = (cat || '').toLowerCase(); for (const [k, f, act] of CAT_PROF) if (k.split('|').some((w) => c.includes(w))) return { f, act }; return { f: .002, act: 'deposit into the core liquidity pool and register on-chain activity' }; };
  // Exact-Sum Farm Economics & 6 Concrete Steps
  function computeFarmEconomics(row, params) {
    const cfg = Object.assign({}, DEFAULT_FARM, params || {}), { chain, g } = cheapestChain(row.chains), pf = catProfile(row.category);
    const pos = cfg.positionUsd, wk = cfg.weeks, wA = Math.max(4, wk);
    const s1 = 2 * g, s2g = 2 * g, s2f = pos * pf.f * .5, s3 = g, s4 = wA * g, s5g = 2 * g, s5f = pos * pf.f * .5;
    const totalTxs = 7 + wA, totalGas = +(s1 + s2g + s3 + s4 + s5g).toFixed(2), totalFriction = +(s2f + s5f).toFixed(2);
    const totalFees = +(totalGas + totalFriction).toFixed(2), totalHours = +((130 + wA * 15) / 60).toFixed(1);
    const proRata = pos / Math.max(pos, row.tvl_usd * cfg.activeTvlShare);
    const expectedDrop = +(row.implied_value_usd * cfg.dropShare * proRata).toFixed(2);
    const carryCost = +(pos * cfg.carryApr * (wk / 52)).toFixed(2);
    const netFees = +(expectedDrop - totalFees).toFixed(2), netAfterCarry = +(netFees - carryCost).toFixed(2);
    const netPerHour = +(netAfterCarry / totalHours).toFixed(2);
    const breakEvenDrop = row.implied_value_usd * proRata > 0 ? (totalFees + carryCost) / (row.implied_value_usd * proRata) : 1;
    const verdict = netPerHour >= cfg.farmBarPerHr && netAfterCarry > 0 ? 'FARM NOW' : netAfterCarry > 0 ? 'MARGINAL' : netFees > 0 ? 'THIN' : 'SKIP';
    const exitM = ((row.tvl_usd * .7) / 1e6).toFixed(1), pL = '$' + pos.toLocaleString('en-US');
    const steps = [
      `1. Fund a dedicated wallet on ${chain} with ${pL} collateral + $${(totalGas + 5).toFixed(0)} gas buffer (2 txs; est. gas $${s1.toFixed(2)}; 20 min once).`,
      `2. Approve & deposit ${pL} into ${row.name} on ${chain} to ${pf.act} (2 txs; gas $${s2g.toFixed(2)} + entry slippage $${s2f.toFixed(2)}; 30 min).`,
      `3. Execute one organic secondary action on ${row.name} (governance vote, reward claim, or swap) beyond passive deposit (1 tx; gas $${s3.toFixed(2)}; 25 min).`,
      `4. Complete ${wA} weekly qualifying refreshes over ${wk} weeks on ${chain} to maintain active streak (${wA} txs; gas $${s4.toFixed(2)}; ${wA * 15} min total).`,
      `5. Unwind cleanly after ${wk} weeks or token snapshot and sweep receipts back to base collateral (2 txs; gas $${s5g.toFixed(2)} + exit slippage $${s5f.toFixed(2)}; 25 min).`,
      `6. Exit trigger: stop adding if ${row.name} TVL drops 30% below $${exitM}M or 7d outflow exceeds 25% (30 min monitor; $0 gas; total ${totalTxs} txs, $${totalFees.toFixed(2)} fees, ${totalHours}h).`,
    ];
    return { chain, gasPerTx: g, pos, weeks: wk, totalTxs, totalGas, totalFriction, totalFees, totalHours, expectedDrop, carryCost, netFees, netAfterCarry, netPerHour, breakEvenDrop, verdict, steps };
  }
  const buildSensitivityMatrix = (row, baseCfg) => [.03, .05, .07, .1, .15].map((ds) => ({ dropShare: ds, cells: [1000, 5000, 7500, 25000].map((pos) => { const e = computeFarmEconomics(row, Object.assign({}, baseCfg, { positionUsd: pos, dropShare: ds })); return { pos, net: e.netAfterCarry, perHr: e.netPerHour }; }) }));
  function computeBoardChecksum(board) {
    let h = 0x811c9dc5;
    for (const r of board) { const s = `${r.slug}:${r.rank}:${r.implied_value_usd};`; for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 0x01000193) >>> 0; } }
    return h.toString(16).padStart(8, '0');
  }
  function buildRadar(snap) {
    const cls = classifyProtocols(snap), vM = fitValueModel(cls), oM = fitOddsModel(cls), boot = runBootstrap(cls, oM, vM, 200);
    const scored = cls.ranked.map((p) => {
      const lpred = vM.predict(p), raw = 10 ** lpred, vl = Math.round(Math.min(vM.capP85, raw)), od = oM.predictRow(p);
      const imp = Math.max(1, Math.round(vl * od.odds));
      const bd = (q, m) => Math.max(1, Math.round(Math.min(vM.capP85 * m, 10 ** (lpred + q)) * od.odds));
      const peers = cls.compsClean.map((c) => { const h = vM.compHO.get(c.slug); return { slug: c.slug, name: c.name, category: c.category || 'Other', tvl_usd: c.tvl_usd, mcap_usd: c.mcap_usd, ratio: c.mcap_usd / c.tvl_usd, heldOutUsd: h.predUsd, miss: h.miss, dir: h.dir, _d: Math.abs(c._ltvl - p._ltvl) + (c.category === p.category ? 0 : .28) }; }).sort((a, b) => a._d - b._d || (a.slug < b.slug ? -1 : 1)).slice(0, 5);
      return { slug: p.slug, name: p.name, category: p.category || 'Other', chains: p.chains, tvl_usd: p.tvl_usd, change_7d: p.change_7d, listed_at: p.listed_at, age_years: p._age, tier: p._tier, in_watchlist: p._wl, own_chain: p._ownChain, sibling_tokens: p._sibs, raw_curve_usd: Math.round(raw), value_if_launched_usd: vl, capped: raw > vM.capP85, launch_odds: od.odds, logit_sum: od.logitSum, odds_contribs: od.contribs, implied_value_usd: imp, p10_usd: bd(vM.honesty.q10, 1.5), p25_usd: bd(vM.honesty.q25, 1.5), p75_usd: Math.max(imp, bd(vM.honesty.q75, 2.2)), p90_usd: Math.max(imp, bd(vM.honesty.q90, 2.8)), rank_range: boot.ranges.get(p.slug), nearest_peers: peers };
    });
    scored.sort((a, b) => b.implied_value_usd - a.implied_value_usd || (a.slug < b.slug ? -1 : 1));
    for (let i = 0; i < scored.length; i++) { scored[i].rank = i + 1; scored[i].farm = computeFarmEconomics(scored[i], DEFAULT_FARM); scored[i].farm_steps = scored[i].farm.steps; }
    const board = scored.map((r) => ({ slug: r.slug, name: r.name, rank: r.rank, implied_value_usd: r.implied_value_usd, farm_steps: r.farm_steps }));
    const checksum = computeBoardChecksum(board), vc = { 'FARM NOW': 0, MARGINAL: 0, THIN: 0, SKIP: 0 };
    for (const r of scored) vc[r.farm.verdict]++;
    const wlS = new Set(board.map((r) => r.slug));
    const { compHO: _c, ...valPub } = vM;
    const { kept: _k, stA: _s, weights: _w, predictRow: _p, buildF: _b, ...oddsPub } = oM;
    return {
      board,
      radar: {
        as_of: snap.as_of, source: snap.source, floor_usd: snap.floor_usd, checksum, counts: cls.counts,
        neverRankedTop: cls.neverRankedTop.map((p) => ({ name: p.name, tvl_usd: p.tvl_usd })),
        neverFarmTop: scored.slice().sort((a, b) => a.farm.netPerHour - b.farm.netPerHour).slice(0, 6).map((r) => ({ name: r.name, netPerHour: r.farm.netPerHour })),
        negativeCarryCount: scored.filter((r) => r.farm.netAfterCarry < 0).length, verdictCounts: vc,
        totalImpliedUsd: scored.reduce((s, r) => s + r.implied_value_usd, 0), defaultFarm: DEFAULT_FARM, bootstrapB: boot.B,
        valModel: { ...valPub, alphaSe: boot.alphaSe, betaSe: boot.betaSe, scatterComps: cls.compsClean.map((c) => ({ ltvl: c._ltvl, lmcap: c._lmcap })) },
        oddsModel: oddsPub,
        checks: { ranksOk: board.every((r, i) => r.rank === i + 1 && (i === 0 || board[i - 1].implied_value_usd >= r.implied_value_usd)), wlCovered: snap.watchlist.filter((s) => wlS.has(s)).length, wlTotal: snap.watchlist.length, ledgerSum: cls.counts.ranked + cls.counts.liveTotal + cls.counts.setAsideTotal, totalProtocols: snap.protocols.length, placebosRejected: vM.placeboRejected && oM.placeboRejected },
        rows: scored,
      },
    };
  }
  function boardIssue(board, snap) {
    if (board.length < 100 || board.length > 4000) return 'row count';
    const valid = new Set(snap.protocols.map((p) => p.slug)), seen = new Set(); let same = true;
    for (let i = 0; i < board.length; i++) {
      const r = board[i];
      if (!valid.has(r.slug) || seen.has(r.slug) || r.rank !== i + 1 || !Number.isInteger(r.implied_value_usd) || r.implied_value_usd < 1) return 'bad row ' + r.slug;
      seen.add(r.slug);
      if (i > 0 && r.implied_value_usd > board[i - 1].implied_value_usd) return 'non-monotonic';
      if (i > 0 && r.implied_value_usd !== board[0].implied_value_usd) same = false;
      if (!Array.isArray(r.farm_steps) || r.farm_steps.length < 3 || r.farm_steps.length > 12) return 'bad steps';
      for (const st of r.farm_steps) { const t = String(st).trim(); if (t.length < 20 || t.length > 600) return 'step len'; }
    }
    if (same) return 'flat values';
    for (const s of snap.watchlist) if (!seen.has(s)) return 'missing watchlist ' + s;
    return null;
  }
  root.TokenRadarModel = { DEFAULT_FARM, buildRadar, boardIssue, computeFarmEconomics, buildSensitivityMatrix, computeBoardChecksum };
})(typeof globalThis !== 'undefined' ? globalThis : window);
