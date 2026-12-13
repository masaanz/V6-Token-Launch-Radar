// Token Radar V6 — Ridge Valuation, Strict-OOF Launch-Odds & Farm-Economics Engine
(function (root) {
  'use strict';
  const BR=new Set(['Bridge','Canonical Bridge']),LS=new Set(['Liquid Staking','Liquid Restaking','Restaked BTC']),SA=new Set([...BR,...LS,'CEX']);
  const EX_RE=/^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i,VER_RE=/\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/,WRAP_RE=/\b(wrapped|staked|staking)\b/i;
  const YLD=new Set(['Yield','Yield Aggregator','Onchain Capital Allocator','Risk Curators','Basis Trading','Liquidity Manager','Leveraged Farming','Farm','Vaults','Restaking','CDP Manager']);
  const GEN_BR=new Set('the open meta defi liquid wrapped staked stake swap yield chain coin crypto token pool vault finance protocol network capital global digital hyper super multi cross omni prime first zero one bit eth btc sol usd'.split(' '));
  const GAS={};for(const[g,cs]of[[4.5,'Ethereum'],[5.5,'Bitcoin'],[.05,'Solana,Algorand,Stellar,Proton,Ronin'],[.08,'Sui,Aptos'],[.1,'Polygon,Sonic,Hyperliquid L1,Kava,Noble'],[.15,'Base,Mantle,Ink,Monad,Plasma'],[.18,'Linea'],[.2,'Arbitrum,Optimism,Berachain,BSquared'],[.25,'Starknet,BSC,Binance,Babylon Genesis,Mezo'],[.35,'Avalanche,Bittensor'],[.45,'Tron']])for(const c of cs.split(','))GAS[c]=g;
  const DEFAULT_FARM={positionUsd:7500,weeks:12,dropShare:.07,activeTvlShare:.65,carryApr:.05,farmBarPerHr:35};
  const zeros=(n)=>new Array(n).fill(0),hasTok=(p)=>p.gecko_id!==null||p.symbol!==null,clamp=(x,lo,hi)=>(x<lo?lo:x>hi?hi:x);
  const daysOf=(s)=>{if(!s)return null;const m=Date.parse(s+'T00:00:00Z');return Number.isFinite(m)?m/864e5:null;};
  const sig=(z)=>(z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z))),logit=(p)=>{const c=clamp(p,.02,.98);return Math.log(c/(1-c));};
  const mean=(a)=>(a.length?a.reduce((s,v)=>s+v,0)/a.length:0),med=(a)=>qnt(a,.5),dot=(a,b)=>a.reduce((s,v,j)=>s+v*b[j],0),omit=(a,i)=>a.slice(0,i).concat(a.slice(i+1));
  const qnt=(a,q)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y),i=q*(s.length-1),l=Math.floor(i),h=Math.ceil(i);return s[l]+(s[h]-s[l])*(i-l);};
  const sdv=(a)=>{if(a.length<2)return 0;const m=mean(a);return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1));};
  const rng32=(seed)=>{let a=seed>>>0;return()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
  const bKey=(n)=>{const t=(n||'').toLowerCase().match(/[a-z0-9]+/g);return!t||!t.length?'':t[0].length>=3?t[0]:(t.length>1?t[0]+'_'+t[1]:t[0]);};
  const byDS=(a,b)=>(a.listed_at!==b.listed_at?(a.listed_at<b.listed_at?-1:1):(a.slug<b.slug?-1:1));
  function slv(A, b) {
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
  function slvR(X, y, l2) {
    const p = X[0].length, A = Array.from({ length: p }, () => zeros(p)), B = zeros(p);
    for (let i = 0; i < X.length; i++)for (let j = 0; j < p; j++) { B[j] += X[i][j] * y[i]; for (let k = j; k < p; k++)A[j][k] += X[i][j] * X[i][k]; }
    for (let j = 0; j < p; j++) { for (let k = 0; k < j; k++)A[j][k] = A[k][j]; A[j][j] += j > 0 ? l2 : 1e-9; }
    return slv(A, B);
  }
  function ols(rows) {
    let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const r of rows) { sx += r._ltvl; sy += r._lmcap; }
    const mx = sx / rows.length, my = sy / rows.length;
    for (const r of rows) { const dx = r._ltvl - mx; sxx += dx * dx; sxy += dx * (r._lmcap - my); }
    const beta = sxx > 0 ? sxy / sxx : 0; return { alpha: my - beta * mx, beta };
  }
  const R_K = 12, R_GRID = [.01, .1, 1, 10, 30, 100], R_FEATS = ['cat_eb', 'age', 'growth', 'chains'];
  const F_LBL = { cat_eb: 'Category EB resid', age: 'Log1p age (y)', growth: '7d TVL growth', chains: 'Log2 chains', placebo: 'Slug length' };
  function rFit(tr, feats, lambda) {
    const base = ols(tr), cS = new Map(), cN = new Map();
    for (const r of tr) { const c = r.category || 'Other'; cS.set(c, (cS.get(c) || 0) + r._lmcap - (base.alpha + base.beta * r._ltvl)); cN.set(c, (cN.get(c) || 0) + 1); }
    const catEB = new Map(); for (const [c, s] of cS) catEB.set(c, s / (cN.get(c) + R_K));
    const names = ['Intercept', 'log10 TVL'].concat(feats.map((ft) => F_LBL[ft] || ft));
    const rawF = (r) => {
      const f = [1, r._ltvl];
      if (feats.includes('cat_eb')) f.push(catEB.get(r.category || 'Other') || 0);
      if (feats.includes('age')) f.push(Math.log1p(r._age !== null ? r._age : 2));
      if (feats.includes('growth')) f.push(clamp(r.change_7d !== null ? r.change_7d : 0, -40, 40) / 100);
      if (feats.includes('chains')) f.push(Math.log2(Math.max(1, r.chains.length)));
      if (feats.includes('placebo')) f.push((r.slug.length - 12) / 10);
      return f;
    };
    const Xr = tr.map(rawF), p = Xr[0].length, mu = zeros(p), sd = zeros(p);
    for (let j = 1; j < p; j++) { const col = Xr.map((x) => x[j]); mu[j] = mean(col); sd[j] = sdv(col) || 1; }
    const std = (x) => x.map((v, j) => (j === 0 ? 1 : (v - mu[j]) / sd[j]));
    return { w: slvR(Xr.map(std), tr.map((r) => r._lmcap), lambda), mu, sd, names, rawF, std, feats, lambda };
  }
  const rPr = (m, r) => dot(m.std(m.rawF(r)), m.w);
  function rExp(m, r) {
    const raw = m.rawF(r), z = m.std(raw); let logPred = 0;
    return { contribs: z.map((zv, j) => { const c = zv * m.w[j]; logPred += c; return { name: m.names[j], raw: raw[j], z: zv, w: m.w[j], contrib: c }; }), logPred };
  }
  function logR(X, y, l2, maxIt, initW) {
    const p = X[0].length, w = initW ? initW.slice() : zeros(p); let H;
    for (let it = 0; it < (maxIt || 30); it++) {
      const g = zeros(p); H = Array.from({ length: p }, () => zeros(p));
      for (let i = 0; i < X.length; i++) {
        const pr = sig(dot(w, X[i])), df = pr - y[i], wt = Math.max(pr * (1 - pr), 1e-6);
        for (let j = 0; j < p; j++) { g[j] += df * X[i][j]; for (let k = j; k < p; k++)H[j][k] += wt * X[i][j] * X[i][k]; }
      }
      for (let j = 0; j < p; j++) { for (let k = 0; k < j; k++)H[j][k] = H[k][j]; if (j > 0) { g[j] += l2 * w[j]; H[j][j] += l2; } else H[j][j] += 1e-6; }
      const st = slv(H, g); let mx = 0;
      for (let j = 0; j < p; j++) { w[j] -= st[j]; mx = Math.max(mx, Math.abs(st[j])); }
      if (mx < 1e-7) break;
    }
    const se = Array.from({ length: p }, (_, i) => { const e = zeros(p); e[i] = 1; return Math.sqrt(Math.max(0, slv(H, e)[i])); });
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
  function clsP(snap) {
    const d0 = daysOf(snap.as_of), wl = new Set(snap.watchlist), bMap = new Map();
    const all = snap.protocols.map((p) => {
      const bk = bKey(p.name), d = daysOf(p.listed_at), r = { ...p, _age: d === null ? null : Math.max(0, (d0 - d) / 365.25), _ltvl: Math.log10(Math.max(1, p.tvl_usd)), _lmcap: p.mcap_usd > 0 ? Math.log10(p.mcap_usd) : null, _brand: bk, _hasTok: hasTok(p), _wl: wl.has(p.slug) };
      if (bk && !GEN_BR.has(bk)) { if (!bMap.has(bk)) bMap.set(bk, []); bMap.get(bk).push(r); }
      return r;
    });
    const b = { rw: [], ro: [], re: [], lc: [], lo: [], ln: [], ob: [], ol: [], oe: [], ow: [] };
    for (const p of all) {
      const cat = p.category || '', chs = p.chains || [], nl = p.name.toLowerCase();
      p._ownChain = chs.length === 1 && (nl.includes(chs[0].toLowerCase()) || (nl.length >= 4 && chs[0].toLowerCase().includes(nl)));
      p._sibs = (p._brand && !GEN_BR.has(p._brand)) ? (bMap.get(p._brand) || []).filter((s) => s.slug !== p.slug && s._hasTok).map((s) => s.symbol || s.name) : [];
      if (p._hasTok) (!SA.has(cat) && p.mcap_usd > 0 ? (p.mcap_usd >= 1e6 && p.mcap_usd / p.tvl_usd <= 5 ? b.lc : b.lo) : b.ln).push(p);
      else if (p._wl) { p._tier = 'watchlist'; b.rw.push(p); }
      else if (BR.has(cat)) b.ob.push(p);
      else if (LS.has(cat)) b.ol.push(p);
      else if (cat === 'CEX' || EX_RE.test(p.name)) b.oe.push(p);
      else if (VER_RE.test(p.name) || WRAP_RE.test(p.name)) b.ow.push(p);
      else if (p.tvl_usd >= snap.floor_usd) { p._tier = 'off-list'; b.ro.push(p); }
      else { p._tier = 'early'; b.re.push(p); }
    }
    const ranked = b.rw.concat(b.ro, b.re), all94 = b.lc.concat(b.lo), sa = b.ob.concat(b.ol, b.oe, b.ow);
    return {
      bMap, ranked, compsClean: b.lc, compsOut: b.lo, compsAll94: all94,
      peers509: ranked.concat(all.filter((p) => p._hasTok && !SA.has(p.category || ''))).sort((x, y) => (x.slug < y.slug ? -1 : 1)),
      neverRankedTop: sa.slice().sort((x, y) => y.tvl_usd - x.tvl_usd).slice(0, 7),
      counts: { total: all.length, ranked: ranked.length, watchlist: b.rw.length, offlist: b.ro.length, early: b.re.length, liveTotal: b.lc.length + b.lo.length + b.ln.length, cleanComps: b.lc.length, outlierComps: b.lo.length, pricedAll94: all94.length, liveNoCap: b.ln.length, setAsideTotal: sa.length, outBridge: b.ob.length, outLs: b.ol.length, outExchange: b.oe.length, outWrapped: b.ow.length },
    };
  }
  function fitV(cls){
    const comps=cls.compsClean,dated=comps.filter((r)=>r.listed_at).sort(byDS),wfS=Math.floor(dated.length/2);
    const evP=(mk)=>{
      const lE=[],lR=[],wE=[];
      for(let i=0;i<comps.length;i++){const p=mk(omit(comps,i)),e=comps[i]._lmcap-p(comps[i]);lR.push(e);lE.push(10**Math.abs(e));}
      for(let i=wfS;i<dated.length;i++){const p=mk(dated.slice(0,i));wE.push(10**Math.abs(dated[i]._lmcap-p(dated[i])));}
      return{looMed:med(lE),wfMed:med(wE),wfMean:mean(wE),lR};
    };
    const olsM=(tr)=>{const f=ols(tr);return(r)=>f.alpha+f.beta*r._ltvl;},rdgM=(fs,lam)=>(tr)=>{const m=rFit(tr,fs,lam);return(r)=>rPr(m,r);};
    const fltM=(tr)=>{const off=med(tr.map((r)=>r._lmcap-r._ltvl));return(r)=>r._ltvl+off;};
    const base=evP(olsM),flat=evP(fltM),gate=(ev)=>ev.looMed<=base.looMed*.99&&ev.wfMed<=base.wfMed;
    let keptFeats=[],chosenLam=null,chosenEval=base;
    for(let mask=1;mask<(1<<R_FEATS.length);mask++){
      const fs=R_FEATS.filter((_,i)=>mask&(1<<i));
      for(const lam of R_GRID){
        const ev=evP(rdgM(fs,lam));if(!gate(ev))continue;
        if(!chosenLam||ev.looMed<chosenEval.looMed-1e-9||(Math.abs(ev.looMed-chosenEval.looMed)<=1e-9&&(ev.wfMed<chosenEval.wfMed-1e-9||(Math.abs(ev.wfMed-chosenEval.wfMed)<=1e-9&&fs.length<keptFeats.length)))){keptFeats=fs;chosenLam=lam;chosenEval=ev;}
      }
    }
    const mkF=(tr)=>(keptFeats.length?rdgM(keptFeats,chosenLam)(tr):olsM(tr)),fit=ols(comps),capP85=Math.round(qnt(comps.map((r)=>r.mcap_usd),.85));
    const fullR=keptFeats.length?rFit(comps,keptFeats,chosenLam):null,predict=fullR?(r)=>rPr(fullR,r):olsM(comps);
    const explainRow=(r)=>(fullR?rExp(fullR,r):{logPred:fit.alpha+fit.beta*r._ltvl,contribs:[{name:'Intercept',z:1,w:fit.alpha,contrib:fit.alpha},{name:'log10 TVL',z:r._ltvl,w:fit.beta,contrib:fit.beta*r._ltvl}]});
    const lR=chosenEval.lR;let in50=0,in80=0;
    for(let i=0;i<lR.length;i++){const o=omit(lR,i);if(lR[i]>=qnt(o,.25)&&lR[i]<=qnt(o,.75))in50++;if(lR[i]>=qnt(o,.1)&&lR[i]<=qnt(o,.9))in80++;}
    const compHO=new Map();
    for(let i=0;i<comps.length;i++){const p=mkF(omit(comps,i)),pr=Math.min(capP85,10**p(comps[i]));compHO.set(comps[i].slug,{predUsd:Math.round(pr),miss:pr>comps[i].mcap_usd?pr/comps[i].mcap_usd:comps[i].mcap_usd/pr,dir:pr>=comps[i].mcap_usd?'over':'under'});}
    const errOf=(a)=>med(a.map((r)=>10**Math.abs(r._lmcap-predict(r))));
    const abl=[{id:'flat',label:'Flat median cap/TVL',base:true,looMed:flat.looMed,wfMed:flat.wfMed,status:'baseline'},{id:'size',label:'log10 TVL (OLS size curve)',base:true,looMed:base.looMed,wfMed:base.wfMed,status:'baseline'}];
    for(const ft of R_FEATS){let bl=null,bev=null;for(const lam of R_GRID){const ev=evP(rdgM([ft],lam));if(!bev||ev.looMed<bev.looMed){bev=ev;bl=lam;}}abl.push({id:ft,label:`+ ${ft} alone (λ=${bl})`,base:false,looMed:bev.looMed,wfMed:bev.wfMed,status:gate(bev)?'kept':'out'});}
    if(keptFeats.length>1||(keptFeats.length===1&&!abl.some((a)=>a.id===keptFeats[0]&&a.status==='kept')))abl.push({id:'joint',label:`+ ${keptFeats.join(' + ')} (joint λ=${chosenLam})`,base:false,looMed:chosenEval.looMed,wfMed:chosenEval.wfMed,status:'kept'});
    const pl=evP(rdgM(['placebo'],1));abl.push({id:'placebo',label:'placebo: slug length (λ=1)',base:false,looMed:pl.looMed,wfMed:pl.wfMed,status:gate(pl)?'kept':'rejected'});
    return{alpha:fit.alpha,beta:fit.beta,capP85,predict,explainRow,keptFeats,lambda:chosenLam,ablation:abl,wfMed:chosenEval.wfMed,wfMean:chosenEval.wfMean,looMed:chosenEval.looMed,flatLooMed:flat.looMed,all94Med:errOf(cls.compsAll94),out19Med:errOf(cls.compsOut),honesty:{p50:in50/lR.length,p80:in80/lR.length,in50,in80,n:lR.length,q10:qnt(lR,.1),q25:qnt(lR,.25),q75:qnt(lR,.75),q90:qnt(lR,.9)},compHO,keptCount:keptFeats.length,testedCount:R_FEATS.length,placeboRejected:!gate(pl)};
  }
  function fitO(cls){
    const peers=cls.peers509,K=12,L2=2.0;
    const fitSt=(tr)=>{
      let tok=0;const ages=[],cn=new Map(),cy=new Map(),sl=new Set();
      for(const r of tr){sl.add(r.slug);if(r._hasTok)tok++;if(r._age!==null)ages.push(r._age);const c=r.category||'Other';cn.set(c,(cn.get(c)||0)+1);cy.set(c,(cy.get(c)||0)+(r._hasTok?1:0));}
      const base=tok/tr.length,medAge=ages.length?med(ages):2,blo=logit(base),ceb=new Map();
      for(const[c,n]of cn.entries())ceb.set(c,logit(((cy.get(c)||0)+K*base)/(n+K))-blo);
      return{base,medAge,ceb,sl};
    };
    const hasSib=(r,sl)=>(!r._brand||GEN_BR.has(r._brand))?0:((cls.bMap.get(r._brand)||[]).some((s)=>s.slug!==r.slug&&(!sl||sl.has(s.slug))&&s._hasTok)?1:0);
    const buildF=(r,st,ts)=>{
      const f=[1],cat=r.category||'Other';
      if(ts.includes('age'))f.push(Math.min(r._age!==null?r._age:st.medAge,6),r._age===null?1:0);
      if(ts.includes('tvl'))f.push(r._ltvl-7.5);
      if(ts.includes('growth'))f.push(clamp(r.change_7d!==null?r.change_7d:0,-40,40)/20);
      if(ts.includes('family'))f.push(hasSib(r,st.sl));
      if(ts.includes('cat_eb'))f.push(st.ceb.get(cat)||0);
      if(ts.includes('yield_fam'))f.push(YLD.has(cat)?1:0);
      if(ts.includes('chains'))f.push(Math.log2(Math.max(1,r.chains.length)));
      if(ts.includes('placebo'))f.push((r.slug.length-12)/10);
      return f;
    };
    const yA=peers.map((r)=>(r._hasTok?1:0)),folds=Array.from({length:10},()=>[]);
    let pi=0,ni=0;for(let i=0;i<peers.length;i++)folds[(yA[i]?pi++:ni++)%10].push(i);
    const dated=peers.filter((r)=>r.listed_at).sort(byDS),wfS=Math.floor(dated.length*.6);
    const evalT=(ts)=>{
      const stA=fitSt(peers),XA=peers.map((r)=>buildF(r,stA,ts)),fF=logR(XA,yA,L2),pIn=XA.map((x)=>sig(dot(x,fF.w))),pO=zeros(peers.length);
      for(let f=0;f<10;f++){const vs=new Set(folds[f]),tr=peers.filter((_,i)=>!vs.has(i)),st=fitSt(tr),wf=logR(tr.map((r)=>buildF(r,st,ts)),tr.map((r)=>(r._hasTok?1:0)),L2);for(const i of folds[f])pO[i]=sig(dot(buildF(peers[i],st,ts),wf.w));}
      const wY=[],wP=[];let cw,cst;
      for(let i=wfS;i<dated.length;i++){if((i-wfS)%5===0){const tr=dated.slice(0,i);cst=fitSt(tr);cw=logR(tr.map((r)=>buildF(r,cst,ts)),tr.map((r)=>(r._hasTok?1:0)),L2);}wP.push(sig(dot(buildF(dated[i],cst,ts),cw.w)));wY.push(dated[i]._hasTok?1:0);}
      return{inBrier:brier(yA,pIn),inAuc:auc(yA,pIn),cvBrier:brier(yA,pO),cvAuc:auc(yA,pO),wfBrier:brier(wY,wP),wfAuc:auc(wY,wP),pO,fF,stA};
    };
    const stg=[['base','Base rate (61.1%)',null,1],['age','years without token + undated','age'],['tvl','log10 TVL (size)','tvl'],['growth','7-day TVL growth','growth'],['family','family token record (OOF)','family'],['cat_eb','category (EB shrunk, OOF)','cat_eb'],['yield_fam','yield-family category','yield_fam'],['chains','log2 chain count','chains'],['placebo','placebo: slug length','placebo',0,1]];
    const kept=[],abl=[];let best=null;
    for(const[id,label,add,base,plac]of stg){
      const r=evalT(add?kept.concat([add]):[]);let st='out';
      if(base){st='baseline';best=r;}else if(r.cvBrier<best.cvBrier-.0004&&r.wfBrier<best.wfBrier-.0004){st='kept';kept.push(add);best=r;}else st=plac?'rejected':'out';
      abl.push({id,label,base:!!base,cvBrier:r.cvBrier,cvAuc:r.cvAuc,wfBrier:r.wfBrier,wfAuc:r.wfAuc,status:st});
    }
    const prd=best.pO.map((p,i)=>({p,y:yA[i]})).sort((a,b)=>a.p-b.p),deciles=[];
    for(let d=0;d<10;d++){const sl=prd.slice(Math.floor((d*prd.length)/10),Math.floor(((d+1)*prd.length)/10));deciles.push({decile:d+1,pred:mean(sl.map((o)=>o.p)),realized:mean(sl.map((o)=>o.y)),n:sl.length});}
    const cL=['Intercept','Years without token','Undated flag','log10 TVL (centered)','7d TVL growth (20pp)','Family token record','Category (EB log-odds)'],coefs=best.fF.w.map((v,i)=>({name:cL[i],value:v,se:best.fF.se[i]}));
    const predictRow=(r)=>{const x=buildF(r,best.stA,kept);let z=0;const contribs=x.map((xv,j)=>{const c=xv*best.fF.w[j];z+=c;return{name:cL[j],x:xv,w:best.fF.w[j],contrib:c};});return{odds:sig(z),logitSum:z,contribs};};
    return{kept,ablation:abl,baseBrier:abl[0].cvBrier,inBrier:best.inBrier,inAuc:best.inAuc,cvBrier:best.cvBrier,cvAuc:best.cvAuc,wfBrier:best.wfBrier,wfAuc:best.wfAuc,weights:best.fF.w,coefs,stA:best.stA,deciles,peersCount:peers.length,livePeersCount:peers.filter((r)=>r._hasTok).length,predictRow,keptCount:abl.filter((a)=>a.status==='kept').length,testedCount:abl.filter((a)=>!a.base).length,placeboRejected:abl[abl.length-1].status==='rejected',buildF};
  }
  function boot(cls,oM,vM,B){
    const rng=rng32(0x5A17F501),comps=cls.compsClean,peers=cls.peers509,ranked=cls.ranked,alphas=[],betas=[],rMap=new Map(ranked.map((r)=>[r.slug,[]]));
    const XA=peers.map((r)=>oM.buildF(r,oM.stA,oM.kept)),yA=peers.map((r)=>(r._hasTok?1:0)),XR=ranked.map((r)=>oM.buildF(r,oM.stA,oM.kept)),fs=vM.keptFeats,lam=vM.lambda;
    for(let b=0;b<B;b++){
      const cs=Array.from({length:comps.length},()=>comps[Math.floor(rng()*comps.length)]),vf=ols(cs),capB=qnt(cs.map((r)=>r.mcap_usd),.85);
      alphas.push(vf.alpha);betas.push(vf.beta);
      const vm=fs.length?rFit(cs,fs,lam):null,vlog=(r)=>(vm?rPr(vm,r):vf.alpha+vf.beta*r._ltvl),bx=[],by=[];
      for(let i=0;i<peers.length;i++){const k=Math.floor(rng()*peers.length);bx.push(XA[k]);by.push(yA[k]);}
      const wb=logR(bx,by,2.0,5,oM.weights).w,sc=ranked.map((r,i)=>({slug:r.slug,v:Math.min(capB,10**vlog(r))*sig(dot(XR[i],wb))}));
      sc.sort((a,z)=>z.v-a.v||(a.slug<z.slug?-1:1));for(let i=0;i<sc.length;i++)rMap.get(sc[i].slug).push(i+1);
    }
    const ranges=new Map();for(const[sl,a]of rMap.entries())ranges.set(sl,[Math.round(qnt(a,.05)),Math.round(qnt(a,.95))]);
    return{B,alphaSe:sdv(alphas),betaSe:sdv(betas),ranges};
  }
  function minGas(chs) {
    if (!chs || !chs.length) return { chain: 'Ethereum', g: 4.5 };
    let b = null; for (const c of chs) { const g = GAS[c] !== undefined ? GAS[c] : .4; if (!b || g < b.g || (g === b.g && c < b.chain)) b = { chain: c, g }; }
    return b;
  }
  const CAT_P = [['dex', .0024, 'spot swap + LP depth'], ['lend', .0016, 'supply collateral + 25% borrow'], ['deriv', .0024, 'perp position or LP vault'], ['predict', .0024, 'two-sided orders or book LP'], ['rwa|cdp', .0016, 'mint/hold receipt in vault'], ['curator|allocator|yield', .002, 'deposit in flagship vault']];
  const catP = (cat) => { const c = (cat || '').toLowerCase(); for (const [k, f, act] of CAT_P) if (k.split('|').some((w) => c.includes(w))) return { f, act }; return { f: .002, act: 'deposit into core pool' }; };
  function computeFarmEconomics(row, params) {
    const cfg = Object.assign({}, DEFAULT_FARM, params || {}), { chain, g } = minGas(row.chains), pf = catP(row.category);
    const pos = cfg.positionUsd, wk = cfg.weeks, wA = Math.max(4, wk);
    const s1 = 2 * g, s2g = 2 * g, s2f = pos * pf.f * .5, s3 = g, s4 = wA * g, s5g = 2 * g, s5f = pos * pf.f * .5;
    const totalTxs = 7 + wA, totalGas = +(s1 + s2g + s3 + s4 + s5g).toFixed(2), totalFriction = +(s2f + s5f).toFixed(2);
    const totalFees = +(totalGas + totalFriction).toFixed(2), totalHours = +((130 + wA * 15) / 60).toFixed(1);
    const proRata = pos / Math.max(pos, row.tvl_usd * cfg.activeTvlShare);
    const expectedDrop = +(row.implied_value_usd * cfg.dropShare * proRata).toFixed(2), carryCost = +(pos * cfg.carryApr * (wk / 52)).toFixed(2);
    const netFees = +(expectedDrop - totalFees).toFixed(2), netAfterCarry = +(netFees - carryCost).toFixed(2), netPerHour = +(netAfterCarry / totalHours).toFixed(2);
    const breakEvenDrop = row.implied_value_usd * proRata > 0 ? (totalFees + carryCost) / (row.implied_value_usd * proRata) : 1;
    const verdict = netPerHour >= cfg.farmBarPerHr && netAfterCarry > 0 ? 'FARM NOW' : netAfterCarry > 0 ? 'MARGINAL' : netFees > 0 ? 'THIN' : 'SKIP';
    const exitM = ((row.tvl_usd * .7) / 1e6).toFixed(1), pL = '$' + pos.toLocaleString('en-US');
    const steps = [
      `1. Fund wallet on ${chain} with ${pL} + $${(totalGas + 5).toFixed(0)} gas buffer (2 txs; gas $${s1.toFixed(2)}; 20m).`,
      `2. Deposit ${pL} into ${row.name} on ${chain} (${pf.act}; 2 txs; gas $${s2g.toFixed(2)} + slip $${s2f.toFixed(2)}; 30m).`,
      `3. Execute 1 organic secondary action on ${row.name} (vote, claim, or swap; 1 tx; gas $${s3.toFixed(2)}; 25m).`,
      `4. Run ${wA} weekly refreshes over ${wk}w on ${chain} for streak (${wA} txs; gas $${s4.toFixed(2)}; ${wA * 15}m).`,
      `5. Unwind cleanly after ${wk}w or snapshot and sweep collateral (2 txs; gas $${s5g.toFixed(2)} + slip $${s5f.toFixed(2)}; 25m).`,
      `6. Exit trigger: halt if ${row.name} TVL < $${exitM}M (-30%) or 7d outflow >25% (30m; $0 gas; ${totalTxs} txs, $${totalFees.toFixed(2)} fees, ${totalHours}h).`,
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
    const cls=clsP(snap),vM=fitV(cls),oM=fitO(cls),bt=boot(cls,oM,vM,200);
    const scored=cls.ranked.map((p)=>{
      const valExp=vM.explainRow(p),lp=valExp.logPred,raw=10**lp,vl=Math.round(Math.min(vM.capP85,raw)),od=oM.predictRow(p);
      const imp=Math.max(1,Math.round(vl*od.odds)),bd=(q,m)=>Math.max(1,Math.round(Math.min(vM.capP85*m,10**(lp+q))*od.odds));
      const peers=cls.compsClean.map((c)=>{const h=vM.compHO.get(c.slug);return{slug:c.slug,name:c.name,category:c.category||'Other',tvl_usd:c.tvl_usd,mcap_usd:c.mcap_usd,ratio:c.mcap_usd/c.tvl_usd,heldOutUsd:h.predUsd,miss:h.miss,dir:h.dir,_d:Math.abs(c._ltvl-p._ltvl)+(c.category===p.category?0:.28)};}).sort((a,b)=>a._d-b._d||(a.slug<b.slug?-1:1)).slice(0,5);
      return{slug:p.slug,name:p.name,category:p.category||'Other',chains:p.chains,tvl_usd:p.tvl_usd,change_7d:p.change_7d,listed_at:p.listed_at,age_years:p._age,tier:p._tier,in_watchlist:p._wl,own_chain:p._ownChain,sibling_tokens:p._sibs,val_log_pred:lp,val_contribs:valExp.contribs,raw_curve_usd:Math.round(raw),value_if_launched_usd:vl,capped:raw>vM.capP85,launch_odds:od.odds,logit_sum:od.logitSum,odds_contribs:od.contribs,implied_value_usd:imp,p10_usd:bd(vM.honesty.q10,1.5),p25_usd:bd(vM.honesty.q25,1.5),p75_usd:Math.max(imp,bd(vM.honesty.q75,2.2)),p90_usd:Math.max(imp,bd(vM.honesty.q90,2.8)),rank_range:bt.ranges.get(p.slug),nearest_peers:peers};
    });
    scored.sort((a,b)=>b.implied_value_usd-a.implied_value_usd||(a.slug<b.slug?-1:1));
    for(let i=0;i<scored.length;i++){scored[i].rank=i+1;scored[i].farm=computeFarmEconomics(scored[i],DEFAULT_FARM);scored[i].farm_steps=scored[i].farm.steps;}
    const board=scored.map((r)=>({slug:r.slug,name:r.name,rank:r.rank,implied_value_usd:r.implied_value_usd,farm_steps:r.farm_steps})),checksum=computeBoardChecksum(board),vc={'FARM NOW':0,MARGINAL:0,THIN:0,SKIP:0};
    for(const r of scored)vc[r.farm.verdict]++;
    const wlS=new Set(board.map((r)=>r.slug)),{compHO:_c,explainRow:_e,...valPub}=vM,{kept:_k,stA:_s,weights:_w,predictRow:_p,buildF:_b,...oddsPub}=oM;
    return{
      board,
      radar:{
        as_of:snap.as_of,source:snap.source,floor_usd:snap.floor_usd,checksum,counts:cls.counts,
        neverRankedTop:cls.neverRankedTop.map((p)=>({name:p.name,tvl_usd:p.tvl_usd})),
        neverFarmTop:scored.slice().sort((a,b)=>a.farm.netPerHour-b.farm.netPerHour).slice(0,6).map((r)=>({name:r.name,netPerHour:r.farm.netPerHour})),
        negativeCarryCount:scored.filter((r)=>r.farm.netAfterCarry<0).length,verdictCounts:vc,
        totalImpliedUsd:scored.reduce((s,r)=>s+r.implied_value_usd,0),defaultFarm:DEFAULT_FARM,bootstrapB:bt.B,
        valModel:{...valPub,alphaSe:bt.alphaSe,betaSe:bt.betaSe,scatterComps:cls.compsClean.map((c)=>({ltvl:c._ltvl,lmcap:c._lmcap}))},
        oddsModel:oddsPub,
        checks:{ranksOk:board.every((r,i)=>r.rank===i+1&&(i===0||board[i-1].implied_value_usd>=r.implied_value_usd)),wlCovered:snap.watchlist.filter((s)=>wlS.has(s)).length,wlTotal:snap.watchlist.length,ledgerSum:cls.counts.ranked+cls.counts.liveTotal+cls.counts.setAsideTotal,totalProtocols:snap.protocols.length,placebosRejected:vM.placeboRejected&&oM.placeboRejected},
        rows:scored,
      },
    };
  }
  function boardIssue(board,snap){
    if(board.length<100||board.length>4000)return'row count';
    const valid=new Set(snap.protocols.map((p)=>p.slug)),seen=new Set();let same=true;
    for(let i=0;i<board.length;i++){
      const r=board[i];
      if(!valid.has(r.slug)||seen.has(r.slug)||r.rank!==i+1||!Number.isInteger(r.implied_value_usd)||r.implied_value_usd<1)return'bad row '+r.slug;
      seen.add(r.slug);
      if(i>0&&r.implied_value_usd>board[i-1].implied_value_usd)return'non-monotonic';
      if(i>0&&r.implied_value_usd!==board[0].implied_value_usd)same=false;
      if(!Array.isArray(r.farm_steps)||r.farm_steps.length<3||r.farm_steps.length>12)return'bad steps';
      for(const st of r.farm_steps){const t=String(st).trim();if(t.length<20||t.length>600)return'step len';}
    }
    if(same)return'flat values';
    for(const s of snap.watchlist)if(!seen.has(s))return'missing watchlist '+s;
    return null;
  }
  root.TokenRadarModel = { DEFAULT_FARM, buildRadar, boardIssue, computeFarmEconomics, buildSensitivityMatrix, computeBoardChecksum };
})(typeof globalThis !== 'undefined' ? globalThis : window);
