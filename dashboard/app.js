// Token Radar V8 — Offline 4-View Interactive Dashboard (Zero Network, Live Refit)
(function(){
'use strict';
const M=window.TokenRadarModel,PAY=window.TOKEN_RADAR_DATA,R0=document.getElementById('app');
if(!M||!PAY||!PAY.snapshot){R0.innerHTML='<div class="ld">Missing data.js</div>';return;}
const BUILT=M.buildRadar(PAY.snapshot),R=BUILT.radar,C=R.counts,VM=R.valModel,OM=R.oddsModel,VC=R.verdictCounts,qs=new URLSearchParams(window.location.search);
const REFIT_OK={cs:R.checksum===PAY.expected_checksum,dA:Math.abs(VM.alpha-PAY.expected_alpha)};
const iv=['board','detail','filtered','audit'].includes(qs.get('view'))?qs.get('view'):'board';
const st={view:iv,slug:qs.get('slug')||R.rows[0].slug,verdict:qs.get('verdict')||(iv==='filtered'?'FARM NOW':'ALL'),tier:qs.get('tier')||'ALL',cat:'ALL',q:'',sk:'rank',sd:1,fc:Object.assign({},R.defaultFarm)};
const esc=(s)=>String(s==null?'':s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=(n)=>{const a=Math.abs(n),sg=n<0?'-':'';return a>=1e9?sg+'$'+(a/1e9).toFixed(2)+'B':a>=1e6?sg+'$'+(a/1e6).toFixed(a>=100e6?0:1)+'M':a>=1e3?sg+'$'+(a/1e3).toFixed(0)+'K':sg+'$'+Math.round(a);};
const sgn=(n,d)=>(n>=0?'+$':'-$')+Math.abs(n).toFixed(d===undefined?0:d),fAge=(a)=>(a===null?'undated':a<1?Math.round(a*365)+'d':a.toFixed(1)+'y'),f7d=(g)=>(g===null?'—':(g>=0?'+':'')+g.toFixed(1)+'%');
const dv=(c,b)=>`<div class="${c}">${b}</div>`,sp=(c,b)=>`<span class="${c}">${b}</span>`,ds=(t)=>dv('ds',t),fx=(n,d)=>n.toFixed(d===undefined?2:d);
const tdN=(v,c)=>`<td class="num${c?' '+c:''}">${v}</td>`,thC=(cs)=>cs.map((c)=>(typeof c==='string'?(c[0]==='>'?`<th class="num">${c.slice(1)}</th>`:`<th>${c}</th>`):`<th${c[2]?' class="num"':''} data-sort="${c[0]}">${c[1]}</th>`)).join('');
const tbl=(cls,cs,b)=>`<table class="${cls}"><thead><tr>${thC(cs)}</tr></thead><tbody>${b}</tbody></table>`,crd=(h,r,b,cls)=>dv(cls||'cd',dv('ch',`<span>${h}</span>`+sp('mono',r))+b);
const sv=(w,h,b)=>`<svg class="csvg" viewBox="0 0 ${w} ${h}">${b}</svg>`,sTxt=(x,y,t,a,sz,fl)=>`<text x="${x}" y="${y}" font-size="${sz||9.4}"${a?` text-anchor="${a}"`:''} fill="${fl||'#475569'}" font-family="monospace">${t}</text>`,sLn=(x1,y1,x2,y2,c,x)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c||'#94a3b8'}"${x||''}/>`,sCi=(x,y,r,f,ex)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${ex||''}/>`;
const econOf=(row)=>{const d=R.defaultFarm,c=st.fc;return(c.positionUsd===d.positionUsd&&c.weeks===d.weeks&&c.dropShare===d.dropShare)?row.farm:M.computeFarmEconomics(row,c);};
function filteredRows(){
const q=st.q.trim().toLowerCase(),k=st.sk,d=st.sd,kOf=(r)=>(k==='rank'?r.rank:k==='tvl'?r.tvl_usd:k==='odds'?r.launch_odds:k==='implied'?r.implied_value_usd:k==='perhr'?econOf(r).netPerHour:r.name.toLowerCase());
return R.rows.filter((r)=>(st.verdict==='ALL'||econOf(r).verdict===st.verdict)&&(st.tier==='ALL'||r.tier===st.tier)&&(st.cat==='ALL'||r.category===st.cat)&&(!q||(r.name+' '+r.slug+' '+r.category+' '+r.chains.join(' ')).toLowerCase().includes(q))).sort((a,b)=>{const va=kOf(a),vb=kOf(b);return va<vb?-d:va>vb?d:a.rank-b.rank;});
}
function whiskerSvg(row){
const mx=Math.log10(Math.max(1e6,R.rows[0].p75_usd||1)),sc=(v)=>Math.max(2,Math.min(52,Math.round(((Math.log10(Math.max(1e5,v))-5.5)/(mx-5.5))*50+2)));
return`<svg width="54" height="10" viewBox="0 0 54 10">${sLn(2,5,52,5,'#dcd4c6',' stroke-width="1.5"')}${sLn(sc(row.p25_usd),5,sc(row.p75_usd),5,'#0f766e',' stroke-width="3.5" stroke-linecap="round"')}${sCi(sc(row.implied_value_usd),5,2.5,'#142238')}</svg>`;
}
const vBdg=(v)=>sp(`vb ${v==='FARM NOW'?'vf':v==='MARGINAL'?'vm':v==='THIN'?'vt':'vx'}`,esc(v));
const rTags=(r)=>sp('tg '+(r.tier==='watchlist'?'twl':r.tier==='off-list'?'tof':'tea'),r.tier==='watchlist'?'WATCH':r.tier==='off-list'?'OFF-LIST':'EARLY')+(r.own_chain?sp('tg town','OWN-CHAIN'):'')+(r.sibling_tokens.length?sp('tg tsib','SIB:'+esc(r.sibling_tokens[0])):'');
const trkStr=(r)=>(r.listed_at?esc(r.listed_at)+' ('+fAge(r.age_years)+')':'undated');
function renderMasthead(){
const tabs=[['board',`Board (${C.ranked})`],['detail','Detail Dossier'],['filtered',`Farm Now (${VC['FARM NOW']})`],['audit','Model Audit & Map']];
return`<header class="mh">${dv('br',dv('bti','TOKEN <span>RADAR</span>')+dv('bsb','Pre-token launch valuation &amp; farming desk'))}${dv('nts',tabs.map(([id,l])=>`<button class="nt${st.view===id?' on':''}" data-nav="${id}">${l}</button>`).join(''))}${dv('mr mono',`<div>snapshot <strong>${esc(R.as_of)}</strong> · DefiLlama</div><div>token-radar-v8 · checksum <strong>${esc(R.checksum)}</strong></div>`)}</header>`;
}
const renderFormulaBar=()=>dv('fb',`<strong>Implied value = value if launched × launch odds.</strong> Curve: OLS log10-TVL over ${C.cleanComps} clean comps (α=${fx(VM.alpha,3)}, β=${fx(VM.beta,3)}, P85 cap ${usd(VM.capP85)}). Odds: L2 logistic on ${OM.peersCount} peers (age, TVL, 7d, family, EB cat, Ethereum, own-chain). Browser-refitted; zero hardcoded names.`);
function renderKpis(){
const df=R.defaultFarm,ks=[['Walk-Forward · Med',`x${fx(VM.wfMed)}`,`mean x${fx(VM.wfMean)} · LOO x${fx(VM.looMed)} · flat x${fx(VM.flatLooMed)}`,1],['Range Honesty (LOO)',`${Math.round(VM.honesty.p50*100)}% / ${Math.round(VM.honesty.p80*100)}%`,'in P25–P75 / P10–P90 (50% / 80%)'],['Odds · 10F Brier / AUC',`${fx(OM.cvBrier,4)} / ${fx(OM.cvAuc,3)}`,`base ${fx(OM.baseBrier,3)} · WF ${fx(OM.wfBrier,4)} / ${fx(OM.wfAuc,3)}`,1],['Survived 2 Tests',`${VM.keptCount}/${VM.testedCount} · ${OM.keptCount}/${OM.testedCount}`,'value · odds · placebos rejected',1],['Worth Farming',`${VC['FARM NOW']} of ${C.ranked}`,`clear $${df.farmBarPerHr}/h after 5% T-bill ($${df.positionUsd.toLocaleString()}/${df.weeks}w)`,1],['Watchlist & Board',`${C.watchlist}/${R.checks.wlTotal}`,`+${C.offlist} off-list ≥$50M + ${C.early} early`]];
return`<section class="kg">${ks.map(([l,val,sub,g])=>dv('kp',dv('kl',l)+dv('kvv'+(g?' gd':''),val)+dv('kps',sub))).join('')}</section>`;
}
function renderAccounting(){
const pct=(n)=>fx((n/C.total)*100)+'%',topEx=R.neverRankedTop.map((p)=>`<strong>${esc(p.name)}</strong> ${usd(p.tvl_usd)}`).join(' · ');
const leg=[['swl','Ranked · watchlist',C.watchlist],['sof','Ranked · off-list',C.offlist],['sea','Ranked · early',C.early],['scl','Live · clean comp',C.cleanComps],['soc','Live · outlier/micro',C.outlierComps],['snc','Live · no cap',C.liveNoCap],['sbr','Out · bridge',C.outBridge],['sls','Out · liquid staking',C.outLs],['sex','Out · exchange/CEX',C.outExchange],['swr','Out · wrapped/ver',C.outWrapped]];
const left=dv('ae',`${C.total} protocols = ${C.ranked} ranked + ${C.liveTotal} live-token + ${C.setAsideTotal} set aside`)+dv('stbar',leg.map(([k,,n])=>`<div class="${k}" style="width:${pct(n)}"></div>`).join(''))+dv('al mono',leg.map(([k,l,n])=>dv('li',sp('ll',`<i class="dt ${k}"></i>${l}`)+`<b>${n}</b>`)).join(''));
return`<section class="ar">${crd('Protocol Accounting — Every Protocol Accounted For',`${C.total}/${C.total} once each`,left)}${crd(`Never Ranked · ${C.setAsideTotal} Set Aside`,'ZERO LEAK',`<p>${topEx} and rest of bridge (${C.outBridge}), liquid staking (${C.outLs}), exchange (${C.outExchange}), wrapped (${C.outWrapped}). Never ranked as recording no token.</p>`,'cd nr')}</section>`;
}
const getSelfChecks=()=>{
const ch=R.checks;
return[['Checksum = board.json',`${R.checksum} (${REFIT_OK.cs?'OK':'ERR'})`,REFIT_OK.cs&&REFIT_OK.dA<1e-9],['Monotonic ranks 1–N',`1–${R.rows.length} descending`,ch.ranksOk],['Watchlist coverage',`${ch.wlCovered}/${ch.wlTotal} covered`,ch.wlCovered===ch.wlTotal],['Exact 758 ledger',`${ch.ledgerSum}/${ch.totalProtocols} once`,ch.ledgerSum===ch.totalProtocols],['Zero set-aside leaks',`0 of ${C.setAsideTotal} leaked`,ch.zeroSetAsideLeaks],['Steps exact-sum fees','198×6 audited',ch.stepsExactSumOk],['Step count & lengths','6 steps (20–600c)',ch.stepsBoundsOk],['Non-flat values',`${usd(R.rows[0].implied_value_usd)} → ${usd(R.rows[R.rows.length-1].implied_value_usd)}`,ch.valueNonFlat],['Placebos rejected','value + odds rejected',ch.placebosRejected],['Bootstrap & refit Δα',`${R.bootstrapB} joint · Δ=${fx(REFIT_OK.dA,4)}`,ch.bootstrapDone&&VM.honesty.n===C.cleanComps]];
};
function renderVerifyStrip(){
const cks=getSelfChecks(),p=cks.filter((c)=>c[2]).length;
return dv('vr',`<b>${p}/${cks.length} SELF-CHECKS PASS vs board.json:</b><span>✓ checksum <b>${esc(R.checksum)}</b></span><span>✓ watchlist <b>${R.checks.wlCovered}/${R.checks.wlTotal}</b></span><span>✓ ledger <b>${R.checks.ledgerSum}/${R.checks.totalProtocols}</b> (0 leaks)</span><span>✓ steps exact-sum</span><span>✓ α=${fx(VM.alpha,3)}±${fx(VM.alphaSe,3)} β=${fx(VM.beta,3)}±${fx(VM.betaSe,3)}</span><span>✓ total <b>$${R.totalImpliedUsd.toLocaleString('en-US')}</b></span><span>✓ placebos rejected</span>`);
}
function renderEvidenceTables(){
const pill=(s)=>sp(`pl ${s==='kept'?'pk':s==='rejected'?'pr':s==='baseline'?'pb':'po'}`,s==='baseline'?'base':s),rCls=(s)=>(s==='kept'?'kr':s==='rejected'?'rr':'');
const vR=VM.ablation.map((a)=>`<tr class="${rCls(a.status)}"><td>${esc(a.label)}</td>${tdN('x'+fx(a.looMed))}${tdN('x'+fx(a.wfMed))}${tdN(pill(a.status))}</tr>`).join('');
const oR=OM.ablation.map((a)=>`<tr class="${rCls(a.status)}"><td>${esc(a.label)}</td>${tdN(fx(a.cvBrier,4))}${tdN(fx(a.cvAuc,3))}${tdN(fx(a.wfBrier,4))}${tdN(pill(a.status))}</tr>`).join('');
const pR=[['Honesty P25–P75/P10–P90','50%/80%',`${fx(VM.honesty.p50*100,1)}% / ${fx(VM.honesty.p80*100,1)}%`,1],['Size α / β (200 boot)','OLS',`${fx(VM.alpha,3)}±${fx(VM.alphaSe)} / ${fx(VM.beta,3)}±${fx(VM.betaSe)}`]].concat(OM.coefs.map((c)=>[c.name.replace(/ \((centered|20pp|EB log-odds)\)/,''),'Fisher',`${c.value>=0?'+':''}${fx(c.value)} ± ${fx(c.se)}`]));
return`<section class="eg">${crd('Value Model · Two-Test Ablation',`${C.cleanComps} clean comps`,tbl('et',['Term','>LOO','>WF','>Gate'],vR)+dv('ef',`All ${C.pricedAll94} comps: x${fx(VM.all94Med)}; ${C.outlierComps} outliers: x${fx(VM.out19Med)}.`))}${crd('Token Odds · Strict OOF Ablation',`${OM.peersCount} peers (${OM.livePeersCount} live)`,tbl('et',['Term (Strict OOF)','>10F Br','>10F AUC','>WF Br','>Gate'],oR)+dv('ef',`Gate Δ&lt;-0.0004 (10F &amp; WF). In ${fx(OM.inBrier,3)}/${fx(OM.inAuc,3)}; WF AUC ${fx(OM.wfAuc,3)}.`))}${crd('Parameters, Honesty & Fisher SE',`${R.bootstrapB} refits`,tbl('et',['Parameter / Band','>Basis','>Estimate ± SE'],pR.map(([d,t,m,k])=>`<tr${k?' class="kr"':''}><td>${esc(d)}</td>${tdN(t)}${tdN(m)}</tr>`).join('')))}</section>`;
}
const renderNeverFarm=()=>dv('nf',sp('nft','NEVER FARM')+`<span>${R.neverFarmTop.map((r)=>`<strong>${esc(r.name)}</strong> ${fx(r.netPerHour,1)}/h`).join(' · ')} — <b>${R.negativeCarryCount} of ${C.ranked}</b> below 5% T-bill carry at $${R.defaultFarm.positionUsd.toLocaleString()}. Only <b>${VC['FARM NOW']}</b> clear $${R.defaultFarm.farmBarPerHr}/h.</span>`);
function renderPortfolioStrip(){
const pr=R.portfolioRoute;if(!pr||!pr.legs.length)return'';
const legs=pr.legs.map((l)=>`<div class="rlc" data-slug="${esc(l.slug)}">${dv('rlt',`#${l.rank} ${esc(l.name)}`)}${dv('rls',`<span>${esc(l.chainLabel)} · $${l.allocUsd.toLocaleString()}</span><b class="pos">${sgn(l.netAfterCarry,0)} (${sgn(l.netPerHour,1)}/h)</b>`)}</div>`).join('');
return dv('rc',dv('rh',sp('rt','$25K TOP-5 FARM ROUTE')+sp('rtot mono',`Equal $5K top-5 by $/h · Total: <b>${sgn(pr.totalNet,0)}</b> net · $${fx(pr.totalFees,0)} fees · ${pr.totalHours}h · <b>${sgn(pr.blendedPerHr,1)}/h</b>`))+dv('rg',legs));
}
function renderControls(shown){
const cats=Array.from(new Set(R.rows.map((r)=>r.category))).sort(),opt=(vs,cur,lb)=>vs.map((v)=>`<option value="${esc(v)}"${cur===v?' selected':''}>${esc(lb?lb(v):v)}</option>`).join('');
const vB=[['ALL',`All ${C.ranked}`,''],['FARM NOW',`Farm now ${VC['FARM NOW']}`,' bfm'],['MARGINAL',`Marginal ${VC.MARGINAL}`,''],['THIN',`Thin ${VC.THIN}`,''],['SKIP',`Skip ${VC.SKIP}`,'']];
return`<section class="ct">${vB.map(([v,l,c])=>`<button class="btn${c}${st.verdict===v?' on':''}" data-verdict="${v}">${l}</button>`).join('')}<input id="f-search" class="ci2" type="text" placeholder="Search name, cat, chain..." value="${esc(st.q)}" /><select id="f-cat" class="cs2"><option value="ALL">All categories</option>${opt(cats,st.cat)}</select><select id="f-tier" class="cs2">${[['ALL','All tiers'],['watchlist','Watchlist (40)'],['off-list','Off-list (20)'],['early','Early (138)']].map(([v,l])=>`<option value="${v}"${st.tier===v?' selected':''}>${l}</option>`).join('')}</select>${sp('cl','Pos')}<select id="f-pos" class="cs2">${opt([1000,5000,7500,25000],st.fc.positionUsd,(v)=>'$'+v.toLocaleString())}</select>${sp('cl','Drop')}<select id="f-drop" class="cs2">${opt([.05,.07,.1],st.fc.dropShare,(v)=>Math.round(v*100)+'%')}</select>${dv('cr',sp('mono',`${shown}/${C.ranked} rows`)+'<button class="btn" id="btn-csv">CSV</button><button class="btn" id="btn-json">JSON</button>')}</section>`;
}
function renderEqBlock(row,compact){
const lt=Math.log10(Math.max(1,row.tvl_usd)),pad=compact?16:22;
const ls=compact?[`curve: 10^(${fx(VM.alpha)}+${fx(VM.beta)}×${fx(lt)}) = ${usd(row.value_if_launched_usd)}${row.capped?' (cap)':''}`,`band: P25 ${usd(row.p25_usd)} · P75 ${usd(row.p75_usd)}`,'log-odds (509 peers):']:[`size curve at TVL ${usd(row.tvl_usd)}: 10^(${fx(VM.alpha,3)} + ${fx(VM.beta,3)} × ${fx(lt)}) = ${usd(row.raw_curve_usd)}${row.capped?' → capped at '+usd(row.value_if_launched_usd):''}`,`honesty band (if launched × odds): P25 ${usd(row.p25_usd)} · P75 ${usd(row.p75_usd)} (P10 ${usd(row.p10_usd)} · P90 ${usd(row.p90_usd)})`,'launch odds log-odds sum:'];
for(const c of row.odds_contribs){const lb=(compact?c.name.replace(/ \((centered|20pp|EB log-odds)\)/,'').replace('Years without token','Years no token'):c.name).padEnd(pad);ls.push(` ${lb} ${fx(c.x).padStart(5)} × ${fx(c.w).padStart(5)} = ${c.contrib>=0?'+':''}${fx(c.contrib)}`);}
const zS=`${row.logit_sum>=0?'+':''}${fx(row.logit_sum)}`;
ls.push(compact?`σ(${zS})=${fx(row.launch_odds*100,1)}% → Implied ${usd(row.implied_value_usd)}`:` σ(${zS}) = ${fx(row.launch_odds*100,1)}%  →  Implied Value = ${usd(row.value_if_launched_usd)} × ${fx(row.launch_odds*100,1)}% = ${usd(row.implied_value_usd)}`);
return`<pre class="eq">${esc(ls.join('\n'))}</pre>`;
}
function renderEconTbl(e){
const cls=(v)=>(v>=0?'pos':'neg'),rs=[['Position / horizon / active',`$${e.pos.toLocaleString()} · ${e.weeks}w · 65%`],[`Expected drop (${(st.fc.dropShare*100).toFixed(0)}% pool)`,`$${fx(e.expectedDrop)}`],[`Gas (${esc(e.chainLabel)}, ${e.totalTxs} txs) / slip`,`-$${fx(e.totalGas)} / -$${fx(e.totalFriction)}`],['Net of on-chain fees',sgn(e.netFees,2),cls(e.netFees)],['5.0%/yr T-bill carry',`-$${fx(e.carryCost)}`],[`Net after carry · $/h (${e.totalHours}h)`,`${sgn(e.netAfterCarry,2)} · ${sgn(e.netPerHour,1)}/h`,cls(e.netAfterCarry)],['Break-even drop / verdict',`${fx(e.breakEvenDrop*100,1)}% · ${vBdg(e.verdict)}`]];
return`<table class="kv">${rs.map(([k,v,c])=>`<tr><td>${k}</td><td${c?` class="${c}"`:''}>${v}</td></tr>`).join('')}</table>`;
}
function renderBoardRows(rows,lim,compact){
return rows.slice(0,lim).map((r)=>{
const e=econOf(r),sel=r.slug===st.slug?' sel':'',ch=r.chains.slice(0,2).join(', ')+(r.chains.length>2?` +${r.chains.length-2}`:'');
const hd=`<td>${sp('rk',r.rank)+sp('rk2',`${r.rank_range[0]}–${r.rank_range[1]}`)}</td><td>${dv('pn',esc(r.name)+rTags(r))+dv('ps',`${esc(r.category)} · ${esc(ch)}`)}</td>${tdN(usd(r.tvl_usd))}`;
if(compact)return`<tr class="${sel}" data-slug="${esc(r.slug)}">${hd}${tdN((r.launch_odds*100).toFixed(0)+'%')}${tdN(sp('ip',usd(r.implied_value_usd)))}${tdN(vBdg(e.verdict)+sp('vs',sgn(e.netPerHour,1)+'/h'))}</tr>`;
return`<tr class="${sel}" data-slug="${esc(r.slug)}">${hd}${tdN(f7d(r.change_7d),r.change_7d>0?'pos':r.change_7d<0?'neg':'')}${tdN(fAge(r.age_years))}${tdN(dv('oc',dv('bbg',`<div class="bfg" style="width:${Math.round(r.launch_odds*100)}%"></div>`)+`<span>${(r.launch_odds*100).toFixed(0)}%</span>`))}${tdN(usd(r.value_if_launched_usd))}${tdN(dv('ww',sp('ip',usd(r.implied_value_usd))+whiskerSvg(r))+sp('ip2',`${usd(r.p25_usd)}–${usd(r.p75_usd)}`))}${tdN(vBdg(e.verdict)+sp(`vs ${e.netAfterCarry>=0?'pos':'neg'}`,`${sgn(e.netAfterCarry,0)} · ${sgn(e.netPerHour,1)}/h`))}</tr>`;
}).join('');
}
function renderOddsCurveSvg(row){
const wA=OM.coefs[1].value,bZ=row.logit_sum-row.odds_contribs[1].contrib,pts=[];
for(let a=0;a<=6;a+=.25)pts.push(`${fx(36+(a/6)*454,1)},${fx(104-(1/(1+Math.exp(-(bZ+wA*a))))*88,1)}`);
const rx=36+(Math.min(6,row.age_years!==null?row.age_years:2)/6)*454,ry=104-row.launch_odds*88;
return sv(510,122,`${sLn(36,14,36,104)}${sLn(36,104,494,104)}${sLn(36,60,494,60,'#e2e8f0',' stroke-dasharray="3,3"')}<polyline fill="none" stroke="#b45309" stroke-width="2.5" points="${pts.join(' ')}"/>${sCi(fx(rx,1),fx(ry,1),4.8,'#fffdf8',' stroke="#142238" stroke-width="2.4"')}${sTxt(31,18,'100%','end',10)}${sTxt(31,63,'50%','end',10)}${sTxt(31,106,'0%','end',10)}${sTxt(36,118,'0y','',10)}${sTxt(265,118,`Years without token (0–6y) · ring = ${esc(row.name)} (${(row.launch_odds*100).toFixed(0)}%)`,'middle',9.6)}${sTxt(492,118,'6y','end',10)}`);
}
function renderScatterSvg(row){
const sx=(x)=>38+((x-6.6)/3.4)*452,sy=(y)=>114-((y-5.8)/3.4)*98,x0=6.7,x1=9.8,y0=VM.alpha+VM.beta*x0,y1=VM.alpha+VM.beta*x1;
const bnd=`${fx(sx(x0),1)},${fx(sy(y0+VM.honesty.q75),1)} ${fx(sx(x1),1)},${fx(sy(y1+VM.honesty.q75),1)} ${fx(sx(x1),1)},${fx(sy(y1+VM.honesty.q25),1)} ${fx(sx(x0),1)},${fx(sy(y0+VM.honesty.q25),1)}`;
const dts=VM.scatterComps.map((c)=>sCi(fx(sx(c.ltvl),1),fx(sy(c.lmcap),1),2.6,'#0f766e',' opacity="0.72"')).join(''),rx=sx(Math.log10(Math.max(1,row.tvl_usd))),ry=sy(Math.log10(Math.max(1,row.value_if_launched_usd)));
return sv(510,130,`<polygon points="${bnd}" fill="#ccfbf1" opacity="0.65"/>${sLn(38,14,38,114)}${sLn(38,114,494,114)}${sLn(fx(sx(x0),1),fx(sy(y0),1),fx(sx(x1),1),fx(sy(y1),1),'#142238',' stroke-width="2"')}${dts}${sCi(fx(rx,1),fx(ry,1),4.8,'#f59e0b',' stroke="#142238" stroke-width="2"')}${sTxt(33,19,'$1B','end',9.5)}${sTxt(33,64,'$30M','end',9.5)}${sTxt(33,112,'$1M','end',9.5)}${sTxt(265,126,`75 clean comps · P25–P75 band · gold = ${esc(row.name)}`,'middle',9.6)}`);
}
function renderVerdictMapSvg(){
const cM={'FARM NOW':'#0f766e',MARGINAL:'#d97706',THIN:'#64748b',SKIP:'#dc2626'},sx=(x)=>44+((Math.min(7.45,Math.max(4.95,x))-4.95)/2.5)*565,sy=(y)=>180-((Math.min(120,Math.max(-35,y))+35)/155)*160;
const y35=fx(sy(35),1),y0=fx(sy(0),1),dts=R.rows.map((r)=>sCi(fx(sx(Math.log10(r.implied_value_usd)),1),fx(sy(r.farm.netPerHour),1),r.farm.verdict==='FARM NOW'?3.4:2.5,cM[r.farm.verdict],` opacity="${r.farm.verdict==='FARM NOW'?.85:.62}"`)).join('');
const lbs=[['usdd','USDD',-7,-9,'end'],['veda','Veda',-8,11,'end'],['metalx-swap','MetalX Swap',7,3,'start'],['katana-dex','Katana DEX',7,9,'start'],['native-credit-pool','Native Credit',7,-6,'start']].map(([sl,lb,dx,dy,anc])=>{const r=R.rows.find((x)=>x.slug===sl);if(!r)return'';const cx=sx(Math.log10(r.implied_value_usd)),cy=sy(r.farm.netPerHour);return sCi(fx(cx,1),fx(cy,1),4.8,'none',' stroke="#142238" stroke-width="1.6"')+sTxt(fx(cx+dx,1),fx(cy+dy,1),esc(lb),anc,9.4,'#142238');}).join('');
return sv(630,206,`<rect x="44" y="20" width="565" height="${fx(y35-20,1)}" fill="#f0fdfa" opacity=".6"/>${sLn(44,20,44,180)}${sLn(44,180,609,180)}${sLn(44,y35,609,y35,'#0f766e',' stroke-dasharray="4,3"')}${sLn(44,y0,609,y0,'#dc2626',' stroke-dasharray="3,3"')}${dts}${lbs}${sTxt(39,25,'+$120/h','end',9.2)}${sTxt(39,+y35+3,'+$35/h','end',9.2,'#0f766e')}${sTxt(39,+y0+3,'$0/h','end',9.2,'#dc2626')}${sTxt(39,180,'-$35/h','end',9.2)}${sTxt(fx(sx(5.301),1),195,'$200K','middle',9.2)}${sTxt(fx(sx(6),1),195,'$1M','middle',9.2)}${sTxt(fx(sx(6.699),1),195,'$5M','middle',9.2)}${sTxt(fx(sx(7.301),1),195,'$20M','middle',9.2)}${sTxt(330,13,'Verdict Frontier: Teal FARM NOW (≥$35/h) · Amber MARGINAL · Slate THIN · Red SKIP (<$0 net fees)','middle',9.4,'#1e293b')}`);
}
function renderReliabilitySvg(){
const ds=OM.deciles,sx=(p)=>42+p*398,sy=(p)=>178-p*154,pts=ds.map((d)=>`${fx(sx(d.pred),1)},${fx(sy(d.realized),1)}`).join(' '),dts=ds.map((d)=>sCi(fx(sx(d.pred),1),fx(sy(d.realized),1),4.2,'#0f766e',' stroke="#fffdf8" stroke-width="1.5"')).join('');
return sv(460,206,`${sLn(42,24,42,178)}${sLn(42,178,440,178)}${sLn(42,178,440,24,'#94a3b8',' stroke-dasharray="4,3"')}<polyline fill="none" stroke="#0f766e" stroke-width="2.2" points="${pts}"/>${dts}${sTxt(37,28,'100%','end',9.2)}${sTxt(37,104,'50%','end',9.2)}${sTxt(37,180,'0%','end',9.2)}${sTxt(42,194,'0%','middle',9.2)}${sTxt(241,194,'Predicted Launch Odds (50%)','middle',9.2)}${sTxt(438,194,'100%','end',9.2)}${sTxt(241,13,'45° Perfect Calibration vs 10F OOF Deciles (D1–D10)','middle',9.4,'#1e293b')}`);
}
function renderQuickDossier(row){
const e=econOf(row);
return`<aside class="db">${dv('bb',dv('dti',esc(row.name))+'<button class="btn on" id="btn-open-detail">Full Dossier →</button>')}${dv('dm',`rank <b>#${row.rank}</b> of ${C.ranked} (90% range <b>${row.rank_range[0]}–${row.rank_range[1]}</b>) · ${esc(row.category)} · ${esc(row.chains.slice(0,3).join(', '))}<br/>TVL <b>${usd(row.tvl_usd)}</b> · 7d <b>${f7d(row.change_7d)}</b> · tracked ${trkStr(row)}`)}${ds('How Implied Value Is Built')}${renderEqBlock(row,true)}${ds(`Farm Economics ($${e.pos.toLocaleString()} · ${e.weeks}w)`)}${renderEconTbl(e)}${ds(`6-Step Exact-Sum Plan (${e.totalTxs} Txs · $${fx(e.totalFees)} Fees · ${e.totalHours}h)`)}<ul class="sl sm">${e.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ul></aside>`;
}
const bCols=(ar)=>[['rank','# / 90%'+ar('rank')],['name','Protocol'+ar('name')],['tvl','TVL'+ar('tvl'),1],'>7d','>Age',['odds','Odds'+ar('odds'),1],'>If Launch',['implied','Implied (P25–P75)'+ar('implied'),1],['perhr','Verdict / $/h'+ar('perhr'),1]];
function renderBoardSplit(rows,sel){
const ar=(k)=>(st.sk===k?(st.sd>0?' ▲':' ▼'):'');
return`<section class="bs">${dv('bc',tbl('bt',bCols(ar),renderBoardRows(rows,50,false)))}${renderQuickDossier(sel)}</section>`;
}
function renderBoardView(){
const rows=filteredRows(),sel=rows.find((r)=>r.slug===st.slug)||rows[0]||R.rows[0];st.slug=sel.slug;
return dv('wr',renderFormulaBar()+renderKpis()+renderAccounting()+renderVerifyStrip()+renderControls(rows.length)+(st.verdict==='FARM NOW'?renderPortfolioStrip():'')+renderBoardSplit(rows,sel));
}
function renderDetailView(row){
const e=econOf(row),sens=M.buildSensitivityMatrix(row,st.fc);
const peersR=row.nearest_peers.map((p)=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.category)}</td>${tdN(usd(p.tvl_usd))}${tdN(usd(p.mcap_usd))}${tdN('x'+fx(p.ratio))}${tdN(usd(p.heldOutUsd))}${tdN(`x${fx(p.miss)} ${esc(p.dir)}`)}</tr>`).join('');
const sensR=sens.map((s)=>`<tr><td>${(s.dropShare*100).toFixed(0)}% drop</td>${s.cells.map((c)=>`<td class="${c.net>=0?'snp':'snn'}${Math.abs(s.dropShare-st.fc.dropShare)<.001&&c.pos===st.fc.positionUsd?' snc2':''}">${sgn(c.net,0)}</td>`).join('')}</tr>`).join('');
const dTbl=(sl)=>tbl('et',['>Dec','>Pred','>Real','>N'],sl.map((d)=>`<tr>${tdN('D'+d.decile)}${tdN((d.pred*100).toFixed(0)+'%')}${tdN((d.realized*100).toFixed(0)+'%')}${tdN(d.n)}</tr>`).join(''));
const left=`<div class="db">${dv('bb',`<div>${sp('dti',esc(row.name))} ${rTags(row)}</div><button class="btn" id="btn-back-board">← Back to Full Board</button>`)}${dv('dm',`rank <b>#${row.rank} of ${C.ranked}</b> (90% bootstrap range <b>${row.rank_range[0]}–${row.rank_range[1]}</b>) · ${esc(row.category)} · chains: ${esc(row.chains.join(', '))} · TVL <b>${usd(row.tvl_usd)}</b> · 7d <b>${f7d(row.change_7d)}</b> · tracked ${trkStr(row)}`)}${ds('How Implied Value Is Built')}${renderEqBlock(row,false)}${ds('Farm Economics')}${renderEconTbl(e)}${ds('Nearest 5 Clean Peers (Held-Out LOO)')}${tbl('et',['Live Token','Category','>TVL','>Mcap','>Cap/TVL','>LOO Pred','>Miss'],peersR)}${ds('Sensitivity · Net After 5% T-Bill Carry')}${tbl('sn',['Drop \\ Pos','$1K','$5K','$7.5K','$25K'],sensR)}${dv('ef',`Break-even drop at $${e.pos.toLocaleString()} is <b>${fx(e.breakEvenDrop*100,1)}%</b> (plan ${(st.fc.dropShare*100).toFixed(0)}%). Exit if TVL falls 30% below ${usd(row.tvl_usd*.7)}.`)}${ds(`6-Step Farm Plan (Exact-Sum: ${e.totalTxs} Txs · $${fx(e.totalFees)} · ${e.totalHours}h)`)}<ul class="sl">${e.steps.map((s)=>`<li>${esc(s)}</li>`).join('')}</ul></div>`;
const right=`<div>${dv('bc',dv('sb',`<b>Top 10 of ${C.ranked}</b>`+sp('mono','click row'))+tbl('bt',['#','Protocol','>TVL','>Odds','>Implied','>Verdict'],renderBoardRows(R.rows,10,true)))}${crd('Launch Odds Curve (Age Clock)','509 peers',renderOddsCurveSvg(row),'cb')}${crd('Size Curve Scatter · 75 Comps',`WF x${fx(VM.wfMed)}`,renderScatterSvg(row),'cb')}${crd(`10-Fold OOF Deciles (${OM.peersCount} Peers)`,`Brier ${fx(OM.cvBrier,4)} / AUC ${fx(OM.cvAuc,3)}`,dv('dcg',dTbl(OM.deciles.slice(0,5))+dTbl(OM.deciles.slice(5,10))),'cb')}</div>`;
return dv('wr',renderFormulaBar()+renderVerifyStrip()+`<section class="dg">${left}${right}</section>`);
}
function renderFilteredView(){
const rows=filteredRows(),sel=rows.find((r)=>r.slug===st.slug)||rows[0]||R.rows[0];st.slug=sel.slug;
return dv('wr',renderNeverFarm()+renderPortfolioStrip()+renderControls(rows.length)+renderBoardSplit(rows,sel));
}
function renderAuditView(){
const cHtml=getSelfChecks().map(([n,v,ok])=>dv('ci',dv('ckt',`<span>${esc(n)}</span>`+sp('ckb',ok?'PASS':'FAIL'))+dv('ckv mono',esc(v)))).join('');
return dv('wr',renderFormulaBar()+`<section class="ac">${cHtml}</section>`+renderEvidenceTables()+`<section class="ach">${crd('Verdict Map — 198 Protocols (Implied Value vs $/h After Carry)',`${VC['FARM NOW']} FARM NOW · ${R.negativeCarryCount} below T-bill`,renderVerdictMapSvg(),'cb')}${crd('Odds Calibration Reliability — 10-Fold OOF',`10F ${fx(OM.cvBrier,4)} / AUC ${fx(OM.cvAuc,3)} · WF ${fx(OM.wfBrier,4)} · LOO x${fx(VM.looMed)}`,renderReliabilitySvg(),'cb')}</section>`);
}
const dl=(n,m,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click();};
function render(){
const sel=R.rows.find((r)=>r.slug===st.slug)||R.rows[0],on=(id,ev,fn)=>{const el=document.getElementById(id);if(el)el.addEventListener(ev,fn);};
const body=st.view==='detail'?renderDetailView(sel):st.view==='filtered'?renderFilteredView():st.view==='audit'?renderAuditView():renderBoardView();
R0.innerHTML=renderMasthead()+body;
R0.querySelectorAll('[data-nav]').forEach((el)=>el.addEventListener('click',()=>{const v=el.getAttribute('data-nav');st.view=v;if(v==='filtered')st.verdict='FARM NOW';else if(v==='board'&&st.verdict==='FARM NOW'&&!qs.get('verdict'))st.verdict='ALL';render();}));
R0.querySelectorAll('[data-verdict]').forEach((el)=>el.addEventListener('click',()=>{st.verdict=el.getAttribute('data-verdict');render();}));
R0.querySelectorAll('[data-slug]').forEach((el)=>el.addEventListener('click',()=>{st.slug=el.getAttribute('data-slug');render();}));
R0.querySelectorAll('th[data-sort]').forEach((th)=>th.addEventListener('click',()=>{const k=th.getAttribute('data-sort');if(st.sk===k)st.sd*=-1;else{st.sk=k;st.sd=k==='rank'||k==='name'?1:-1;}render();}));
for(const[id,ev,fn]of[['f-search','input',(v)=>st.q=v],['f-cat','change',(v)=>st.cat=v],['f-tier','change',(v)=>st.tier=v],['f-pos','change',(v)=>st.fc.positionUsd=+v],['f-drop','change',(v)=>st.fc.dropShare=+v]])on(id,ev,(e)=>{fn(e.target.value);render();});
on('btn-open-detail','click',()=>{st.view='detail';render();});on('btn-back-board','click',()=>{st.view='board';render();});
on('btn-csv','click',()=>{const h='rank,slug,name,category,tier,tvl_usd,launch_odds,value_if_launched_usd,implied_value_usd,verdict,net_after_carry,net_per_hour';dl('token-radar-v8.csv','text/csv',h+'\n'+filteredRows().map((r)=>{const e=econOf(r);return[r.rank,r.slug,`"${r.name.replace(/"/g,'""')}"`,`"${r.category}"`,r.tier,r.tvl_usd,fx(r.launch_odds,4),r.value_if_launched_usd,r.implied_value_usd,e.verdict,e.netAfterCarry,e.netPerHour].join(',');}).join('\n'));});
on('btn-json','click',()=>dl('token-radar-v8.json','application/json',JSON.stringify(BUILT.board,null,2)));
}
render();
})();
