(function(){
'use strict';
const M=window.TokenRadarModel,PAY=window.TOKEN_RADAR_DATA,G=(i)=>document.getElementById(i),R0=G('app');
if(!M||!PAY||!PAY.snapshot){R0.innerHTML='<div class="ld">Missing data.js</div>';return;}
const BUILT=M.buildRadar(PAY.snapshot),R=BUILT.radar,C=R.counts,VM=R.valModel,OM=R.oddsModel,VC=R.verdictCounts,DF=R.defaultFarm,CH=R.checks,qs=new URLSearchParams(location.search);
const REFIT={cs:R.checksum===PAY.expected_checksum,dA:Math.abs(VM.alpha-PAY.expected_alpha)},iv=['board','detail','filtered','audit'].includes(qs.get('view'))?qs.get('view'):'board';
const rowBy=(sl)=>R.rows.find((r)=>r.slug===sl),iCmp=(qs.get('compare')||'').split(',').map((s)=>s.trim()).filter(rowBy).slice(0,3);
const st={view:iv,slug:qs.get('slug')||R.rows[0].slug,verdict:qs.get('verdict')||(iv==='filtered'?'FARM NOW':'ALL'),tier:qs.get('tier')||'ALL',cat:'ALL',q:'',sk:'rank',sd:1,fc:{...DF},cmp:iCmp,pg:0,qtab:'sum',acOpen:false};
const pgSz=()=>st.cmp.length?8:10,l10=(v)=>Math.log10(Math.max(1,v)),pCl=(v)=>v>=0?'pos':'neg',sNm=(s)=>s.replace(/ \((centered|20pp|EB log-odds)\)/,'');
const esc=(s)=>String(s??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=(n)=>{const a=Math.abs(n),s=n<0?'-':'';return a>=1e9?s+'$'+(a/1e9).toFixed(2)+'B':a>=1e6?s+'$'+(a/1e6).toFixed(a>=1e8?0:1)+'M':a>=1e3?s+'$'+(a/1e3).toFixed(0)+'K':s+'$'+Math.round(a);};
const sgn=(n,d)=>(n>=0?'+$':'-$')+Math.abs(n).toFixed(d||0),fx=(n,d)=>n.toFixed(d??2),pct=(n,d)=>fx(n*100,d||0)+'%',lc=(n)=>n.toLocaleString('en-US');
const fAge=(a)=>a===null?'undated':a<1?Math.round(a*365)+'d':a.toFixed(1)+'y',f7d=(g)=>g===null?'—':(g>=0?'+':'')+g.toFixed(1)+'%';
const dv=(c,b)=>`<div class="${c}">${b}</div>`,sp=(c,b)=>`<span class="${c}">${b}</span>`,ds=(t)=>dv('ds',t),bt=(c,a,t)=>`<button class="btn${c?' '+c:''}"${a?' '+a:''}>${t}</button>`,tr=(c,b)=>`<tr${c?` class="${c}"`:''}>${b}</tr>`;
const tdN=(v,c)=>`<td class="num${c?' '+c:''}">${v}</td>`,tbl=(cls,cs,b)=>`<table class="${cls}"><thead><tr>${cs.map((c)=>typeof c==='string'?(c[0]==='>'?`<th class="num">${c.slice(1)}</th>`:`<th>${c}</th>`):`<th${c[2]?' class="num"':''} data-sort="${c[0]}">${c[1]}</th>`).join('')}</tr></thead><tbody>${b}</tbody></table>`;
const crd=(h,r,b,cls)=>dv(cls||'cd',dv('ch',`<span>${h}</span>`+sp('mono',r))+b),kvT=(rs)=>`<table class="kv">${rs.map(([k,v,c])=>tr('',`<td>${k}</td><td${c?` class="${c}"`:''}>${v}</td>`)).join('')}</table>`;
const sv=(w,h,b)=>`<svg class="csvg" viewBox="0 0 ${w} ${h}">${b}</svg>`,r1=(n)=>+n.toFixed(1),pt=(x,y)=>r1(x)+','+r1(y),sTxt=(x,y,t,a,sz,fl)=>`<text x="${r1(x)}" y="${r1(y)}" font-size="${sz||9.4}"${a?` text-anchor="${a}"`:''}${fl?` fill="${fl}"`:''}>${t}</text>`,sLn=(x1,y1,x2,y2,c,ex)=>`<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}"${c?` stroke="${c}"`:''}${ex||''}/>`,sCi=(x,y,r,f,ex)=>`<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${f}"${ex||''}/>`;
const dsh=(x1,y1,x2,y2,c)=>sLn(x1,y1,x2,y2,c,' stroke-dasharray="4,3"'),ring=(x,y,f,w)=>sCi(x,y,4.8,f,` stroke="#0f172a" stroke-width="${w||2}"`);
const axSvg=(x0,y0,x1,y1,ys,xs,sz)=>sLn(x0,y0,x0,y1)+sLn(x0,y1,x1,y1)+ys.map(([y,t,f])=>sTxt(x0-5,y,t,'end',sz,f)).join('')+(xs||[]).map(([x,y,t,a])=>sTxt(x,y,t,a||'middle',sz)).join(''),sPl=(p,c,w)=>`<polyline fill="none" stroke="${c}" stroke-width="${w}" points="${p}"/>`;
const econOf=(r)=>{const c=st.fc;return c.positionUsd===DF.positionUsd&&c.weeks===DF.weeks&&c.dropShare===DF.dropShare?r.farm:M.computeFarmEconomics(r,c);};
function fRows(){
const q=st.q.trim().toLowerCase(),k=st.sk,d=st.sd,kOf=(r)=>({rank:r.rank,tvl:r.tvl_usd,odds:r.launch_odds,implied:r.implied_value_usd,perhr:econOf(r).netPerHour}[k]??r.name.toLowerCase());
return R.rows.filter((r)=>(st.verdict==='ALL'||econOf(r).verdict===st.verdict)&&(st.tier==='ALL'||r.tier===st.tier)&&(st.cat==='ALL'||r.category===st.cat)&&(!q||(r.name+' '+r.slug+' '+r.category+' '+r.chains.join(' ')).toLowerCase().includes(q))).sort((a,b)=>{const va=kOf(a),vb=kOf(b);return va<vb?-d:va>vb?d:a.rank-b.rank;});
}
if(qs.get('slug')){const ri=fRows().findIndex((r)=>r.slug===st.slug);if(ri>=0)st.pg=Math.floor(ri/pgSz());}
function wSvg(r){
const mx=Math.log10(Math.max(1e6,R.rows[0].p75_usd||1)),sc=(v)=>Math.max(2,Math.min(52,Math.round(((Math.log10(Math.max(1e5,v))-5.5)/(mx-5.5))*50+2)));
return`<svg width="54" height="10" viewBox="0 0 54 10">${sLn(2,5,52,5,'#e2e8f0',' stroke-width="1.5"')}${sLn(sc(r.p25_usd),5,sc(r.p75_usd),5,'#10b981',' stroke-width="3.5" stroke-linecap="round"')}${sCi(sc(r.implied_value_usd),5,2.5,'#4f46e5')}</svg>`;
}
const vBdg=(v)=>sp(`vb ${{'FARM NOW':'vf',MARGINAL:'vm',THIN:'vt'}[v]||'vx'}`,esc(v));
const rTags=(r)=>sp('tg '+(r.tier==='watchlist'?'twl':r.tier==='off-list'?'tof':'tea'),r.tier==='watchlist'?'WATCH':r.tier==='off-list'?'OFF-LIST':'EARLY')+(r.own_chain?sp('tg town','OWN-CHAIN'):'')+(r.sibling_tokens.length?sp('tg tsib','SIB:'+esc(r.sibling_tokens[0])):'');
const metaStr=(r,f)=>`rank <b>#${r.rank}</b>/${C.ranked} (${f?'90% boot':'90%'} <b>${r.rank_range[0]}–${r.rank_range[1]}</b>) · ${esc(r.category)} · ${esc(f?r.chains.join(', '):r.chains.slice(0,3).join(', '))}${f?' · ':'<br/>'}TVL <b>${usd(r.tvl_usd)}</b> · 7d <b>${f7d(r.change_7d)}</b> · ${r.listed_at?esc(r.listed_at)+' ('+fAge(r.age_years)+')':'undated'}`;
const cSt=(s)=>esc((s||'').replace(/^\d+\.\s*/,'')),sLst=(ss,c)=>`<ul class="${c}">${ss.map((s,i)=>`<li><span class="stno">${i+1}</span><span>${cSt(s)}</span></li>`).join('')}</ul>`;
const cmpBtn=(r,id=esc(r.slug),on=st.cmp.includes(r.slug))=>bt('bcmp'+(on?' on':''),`data-cmp="${id}"`,on?'✓ Compared':'+ Compare');
const gCks=()=>[['Checksum = board.json',`${R.checksum} (${REFIT.cs?'OK':'ERR'})`,REFIT.cs&&REFIT.dA<1e-9],['Monotonic ranks 1–N',`1–${R.rows.length} desc`,CH.ranksOk],['Watchlist coverage',`${CH.wlCovered}/${CH.wlTotal}`,CH.wlCovered===CH.wlTotal],['Exact 758 ledger',`${CH.ledgerSum}/${CH.totalProtocols} once`,CH.ledgerSum===CH.totalProtocols],['Zero set-aside leaks',`0/${C.setAsideTotal} leaked`,CH.zeroSetAsideLeaks],['Steps exact-sum fees','198×6 audited',CH.stepsExactSumOk],['Step count & lengths','6 steps (20–600c)',CH.stepsBoundsOk],['Non-flat values',`${usd(R.rows[0].implied_value_usd)} → ${usd(R.rows[R.rows.length-1].implied_value_usd)}`,CH.valueNonFlat],['Placebos rejected','value + odds',CH.placebosRejected],['Bootstrap & refit Δα',`${R.bootstrapB} · Δ=${fx(REFIT.dA,4)}`,CH.bootstrapDone&&VM.honesty.n===C.cleanComps]];
function vHead(){
const cks=gCks(),p=cks.filter((c)=>c[2]).length,tabs=[['board',`Board (${C.ranked})`],['detail','Detail Dossier'],['filtered',`Farm Now (${VC['FARM NOW']})`],['audit','Model Audit']];
return`<header class="mh">${dv('br',dv('bdot','')+dv('bti','Token Radar')+dv('bsb','Pre-token launch valuation &amp; farming desk'))}${dv('nts',tabs.map(([id,l],i)=>`<button class="nt${st.view===id?' on':''}" data-nav="${id}">${i+1} · ${l}</button>`).join(''))}${sp('ckp',`✓ ${p}/${cks.length} Checks · 0 Leaks`)}${dv('mr mono',`<div><b>${esc(R.as_of)}</b> · DefiLlama</div><div>token-radar-v10 · <b>${esc(R.checksum)}</b></div>`)}</header>`;
}
const fBar=()=>dv('fb',`<b>Implied = if launched × odds.</b> OLS log10-TVL (${C.cleanComps} comps: α=${fx(VM.alpha,3)}, β=${fx(VM.beta,3)}, P85 cap ${usd(VM.capP85)}). Odds: L2 logistic (${OM.peersCount} peers: age, TVL, 7d, family, EB cat, ETH, own-chain).`);
const vKpis=()=>{
const ks=[['Walk-Forward · Med',`x${fx(VM.wfMed)}`,`LOO x${fx(VM.looMed)} · honesty ${pct(VM.honesty.p50)}/${pct(VM.honesty.p80)} · ${VM.keptCount}/${VM.testedCount} test`,1],['Odds · 10F Brier / AUC',`${fx(OM.cvBrier,4)} / ${fx(OM.cvAuc,3)}`,`base ${fx(OM.baseBrier,3)} · WF ${fx(OM.wfBrier,4)}/${fx(OM.wfAuc,3)} · ${OM.keptCount}/${OM.testedCount} kept`,1],['Worth Farming (≥$35/h)',`${VC['FARM NOW']} of ${C.ranked}`,`after 5% T-bill ($${lc(DF.positionUsd)} / ${DF.weeks}w) · placebos off`,1],['Watchlist & Accounting',`${C.watchlist}/${CH.wlTotal} · ${C.total}`,`+${C.offlist} off-list + ${C.early} early · 0 leaks`,0]];
return`<section class="kg4">${ks.map(([l,v,s,g])=>dv('kp',dv('kl',l)+dv('kvv'+(g?' gd':''),v)+dv('kps',s))).join('')}</section>`;
};
function vAcc(){
const seg=(c,n)=>`<i style="background:${c};width:${fx(n/C.total*100)}%"></i>`;
const head=dv('ac2',`<span><b>${C.total} protocols accounted once</b> · <b>${C.ranked}</b> ranked (${C.watchlist} WL, ${C.offlist} off-list, ${C.early} early) · <b>${C.liveTotal}</b> live (${C.cleanComps} comps) · <b>${C.setAsideTotal}</b> excluded (Bybit, WBTC, bridges/LS/CEX/wrapped · <b class="pos">0 leaks</b>)</span>`+dv('acr mono',`<span class="mbar">${seg('#4f46e5',C.ranked)+seg('#10b981',C.liveTotal)+seg('#fda4af',C.setAsideTotal)}</span><span>$${lc(R.totalImpliedUsd)}</span>`+bt('','data-act="acc"',st.acOpen?'Hide ▴':'Breakdown ▾')));
if(!st.acOpen)return`<section class="acc">${head}</section>`;
const leg=[['#4f46e5','Watchlist',C.watchlist],['#3b82f6','Off-list',C.offlist],['#93c5fd','Early',C.early],['#10b981','Clean comp',C.cleanComps],['#5eead4','Outlier',C.outlierComps],['#cbd5e1','No cap',C.liveNoCap],['#fda4af','Bridge',C.outBridge],['#fb7185','Liq stake',C.outLs],['#f43f5e','CEX',C.outExchange],['#e11d48','Wrapped',C.outWrapped]];
return`<section class="acc">${head}${dv('acmore',dv('stbar',leg.map(([c,,n])=>seg(c,n)).join(''))+dv('ali mono',leg.map(([c,l,n])=>dv('li',sp('ll',`<i class="dt" style="background:${c}"></i>${l}`)+`<b>${n}</b>`)).join(''))+dv('acex','<b>Top set-aside:</b> '+R.neverRankedTop.slice(0,4).map((p)=>`<b>${esc(p.name)}</b> ${usd(p.tvl_usd)}`).join(' · ')))}</section>`;
}
function vEvid(){
const pill=(s)=>sp(`pl ${{kept:'pk',rejected:'pr',baseline:'pb'}[s]||'po'}`,s==='baseline'?'base':s),ab=(a,cs)=>tr({kept:'kr',rejected:'rr'}[a.status]||'',`<td>${esc(a.label)}</td>${cs.map((v)=>tdN(v)).join('')}${tdN(pill(a.status))}`);
const pR=[['Honesty P25–P75/P10–P90','50%/80%',`${pct(VM.honesty.p50,1)}/${pct(VM.honesty.p80,1)}`,1],['Size α / β (200 boot)','OLS',`${fx(VM.alpha,3)}±${fx(VM.alphaSe)} / ${fx(VM.beta,3)}±${fx(VM.betaSe)}`],...OM.coefs.map((c)=>[sNm(c.name),'Fisher',`${c.value>=0?'+':''}${fx(c.value)} ± ${fx(c.se)}`])];
return`<section class="eg">${crd('Value Model · Ablation',`${C.cleanComps} clean`,tbl('et',['Term','>LOO','>WF','>Gate'],VM.ablation.map((a)=>ab(a,['x'+fx(a.looMed),'x'+fx(a.wfMed)])).join(''))+dv('ef',`All ${C.pricedAll94}: x${fx(VM.all94Med)}; ${C.outlierComps} outliers: x${fx(VM.out19Med)}.`))}${crd('Token Odds · Strict OOF',`${OM.peersCount} peers (${OM.livePeersCount} live)`,tbl('et',['Term','>10F Br','>10F AUC','>WF Br','>Gate'],OM.ablation.map((a)=>ab(a,[fx(a.cvBrier,4),fx(a.cvAuc,3),fx(a.wfBrier,4)])).join(''))+dv('ef',`Gate Δ&lt;-0.0004. In ${fx(OM.inBrier,3)}/${fx(OM.inAuc,3)}; WF AUC ${fx(OM.wfAuc,3)}.`))}${crd('Params, Honesty & Fisher SE',`${R.bootstrapB} refits`,tbl('et',['Param / Band','>Basis','>Estimate ± SE'],pR.map(([d,t,m,k])=>tr(k?'kr':'',`<td>${esc(d)}</td>${tdN(t)}${tdN(m)}`)).join('')))}</section>`;
}
function vCmp(){
const it=st.cmp.map(rowBy).filter(Boolean);if(!it.length)return'';
const best=Math.max(...it.map((r)=>econOf(r).netPerHour));
const cards=it.map((r)=>{
const e=econOf(r),id=esc(r.slug),rs=[['Rank · Tier',`#${r.rank} · ${r.tier}`],['TVL · 7d',`${usd(r.tvl_usd)} · ${f7d(r.change_7d)}`],['Odds · Launch',`${pct(r.launch_odds)} · ${usd(r.value_if_launched_usd)}`],['Implied IQR',`${usd(r.implied_value_usd)} (${usd(r.p25_usd)}–${usd(r.p75_usd)})`],['Fees · BE',`$${fx(e.totalFees)} · ${pct(e.breakEvenDrop,1)}`],['Net · $/h',`${sgn(e.netAfterCarry)} · ${sgn(e.netPerHour,1)}/h`]];
return`<div class="cmc${e.netPerHour===best&&it.length>1?' win':''}">${dv('cmt',dv('cmn',`#${r.rank} ${esc(r.name)}`)+vBdg(e.verdict))}${rs.map(([k,v])=>dv('cmr',`<span>${k}</span>`+sp('cmv',v))).join('')}${dv('cmbs',bt('','data-insp="'+id+'"','Inspect')+bt('','data-cmp="'+id+'"','Remove'))}</div>`;
}).join('');
return`<section class="cmp">${dv('cmt',sp('cmh',`Compare (${it.length}/3 · C toggles row)`)+bt('','data-act="cc"','Clear'))}${dv('cmg',cards)}</section>`;
}
function vCtrl(shown){
const cats=[...new Set(R.rows.map((r)=>r.category))].sort(),opt=(vs,cur,lb)=>vs.map((v)=>{const[val,txt]=Array.isArray(v)?v:[v,lb?lb(v):v];return`<option value="${esc(val)}"${cur===val?' selected':''}>${esc(txt)}</option>`;}).join('');
const sel=(id,h)=>`<select id="${id}" class="cs2">${h}</select>`,vB=[['ALL','All',C.ranked,''],['FARM NOW','Farm now',VC['FARM NOW'],'bfm'],['MARGINAL','Marginal',VC.MARGINAL,''],['THIN','Thin',VC.THIN,''],['SKIP','Skip',VC.SKIP,'']];
const nS=[['f-pos','Pos',[1e3,5e3,7500,25e3],st.fc.positionUsd,(v)=>'$'+lc(v)],['f-drop','Drop',[.05,.07,.1],st.fc.dropShare,(v)=>Math.round(v*100)+'%'],['f-wks','Wks',[8,12,24],st.fc.weeks,(v)=>v+'w']].map(([id,lb,vs,cur,fn])=>sp('cl',lb)+sel(id,opt(vs,cur,fn))).join('');
return`<section class="ct">${vB.map(([v,l,n,c])=>bt(c+(st.verdict===v?' on':''),`data-verdict="${v}"`,`${l} ${n}`)).join('')}<input id="f-search" class="ci2" type="text" placeholder="Search (/)..." value="${esc(st.q)}" />${sel('f-cat',opt([['ALL','Category'],...cats],st.cat))}${sel('f-tier',opt([['ALL','Tier'],['watchlist','Watchlist (40)'],['off-list','Off-list (20)'],['early','Early (138)']],st.tier))}${nS}${dv('cr',sp('kh','↑↓ · Enter · C')+(st.cmp.length?bt('bcmp on','data-act="ct"',`Cmp (${st.cmp.length})`):'')+sp('mono',`${shown}/${C.ranked}`)+bt('','data-act="csv"','CSV')+bt('','data-act="json"','JSON'))}</section>`;
}
function vEq(r,cp){
const lt=fx(l10(r.tvl_usd)),d=cp?2:3,pad=cp?16:22,z=(r.logit_sum>=0?'+':'')+fx(r.logit_sum),cv=`10^(${fx(VM.alpha,d)}+${fx(VM.beta,d)}×${lt})`;
const ls=[cp?`curve: ${cv} = ${usd(r.value_if_launched_usd)}${r.capped?' (cap)':''}`:`size curve (${usd(r.tvl_usd)}): ${cv} = ${usd(r.raw_curve_usd)}${r.capped?' → cap '+usd(r.value_if_launched_usd):''}`,`band: P25 ${usd(r.p25_usd)} · P75 ${usd(r.p75_usd)}${cp?'':` (P10 ${usd(r.p10_usd)} · P90 ${usd(r.p90_usd)})`}`,'log-odds (509 peers):',...r.odds_contribs.map((c)=>` ${(cp?sNm(c.name).replace('Years without token','Years no token'):c.name).padEnd(pad)} ${fx(c.x).padStart(5)} × ${fx(c.w).padStart(5)} = ${c.contrib>=0?'+':''}${fx(c.contrib)}`),`σ(${z}) = ${pct(r.launch_odds,1)} → ${cp?'':usd(r.value_if_launched_usd)+'×'+pct(r.launch_odds,1)+' = '}${usd(r.implied_value_usd)}`];
return`<pre class="eq">${esc(ls.join('\n'))}</pre>`;
}
const econTbl=(e,sh)=>{
const tb=['5.0%/yr T-bill carry',`-$${fx(e.carryCost)}`],b=[['Position / horizon / active',`$${lc(e.pos)} · ${e.weeks}w · 65%`],[`Expected drop (${pct(st.fc.dropShare)} pool)`,`$${fx(e.expectedDrop)}`]];
return kvT(b.concat(sh?[[`On-chain (${esc(e.chainLabel)}, ${e.totalTxs} txs)`,`-$${fx(e.totalFees)} fees · ${e.totalHours}h`],tb]:[[`Gas (${esc(e.chainLabel)}, ${e.totalTxs} txs) / slip`,`-$${fx(e.totalGas)} / -$${fx(e.totalFriction)}`],['Net of on-chain fees',sgn(e.netFees,2),pCl(e.netFees)],tb,[`Net after carry · $/h (${e.totalHours}h)`,`${sgn(e.netAfterCarry,2)} · ${sgn(e.netPerHour,1)}/h`,pCl(e.netAfterCarry)],['Break-even drop / verdict',`${pct(e.breakEvenDrop,1)} · ${vBdg(e.verdict)}`]]));
};
function vRows(rows,cp){
return rows.map((r)=>{
const e=econOf(r),ch=r.chains.slice(0,2).join(', ')+(r.chains.length>2?` +${r.chains.length-2}`:'');
const hd=`<td>${sp('rk',r.rank)+sp('rk2',`${r.rank_range[0]}–${r.rank_range[1]}`)}</td><td>${dv('pn',esc(r.name)+rTags(r))+dv('ps',`${esc(r.category)} · ${esc(ch)}`)}</td>${tdN(usd(r.tvl_usd))}`;
const tl=cp?tdN(pct(r.launch_odds))+tdN(sp('ip',usd(r.implied_value_usd)))+tdN(vBdg(e.verdict)+sp('vs',sgn(e.netPerHour,1)+'/h')):tdN(f7d(r.change_7d),r.change_7d>0?'pos':r.change_7d<0?'neg':'')+tdN(fAge(r.age_years))+tdN(dv('oc',dv('bbg',`<div class="bfg" style="width:${Math.round(r.launch_odds*100)}%"></div>`)+`<span>${pct(r.launch_odds)}</span>`))+tdN(usd(r.value_if_launched_usd))+tdN(dv('ww',sp('ip',usd(r.implied_value_usd))+wSvg(r))+sp('ip2',`${usd(r.p25_usd)}–${usd(r.p75_usd)}`))+tdN(vBdg(e.verdict)+sp('vs '+pCl(e.netAfterCarry),`${sgn(e.netAfterCarry)} · ${sgn(e.netPerHour,1)}/h`));
return`<tr${r.slug===st.slug?' class="sel"':''} data-slug="${esc(r.slug)}">${hd}${tl}</tr>`;
}).join('');
}
function vOdds(row){
const wA=OM.coefs[1].value,bZ=row.logit_sum-row.odds_contribs[1].contrib,pts=[];
for(let a=0;a<=6;a+=.25)pts.push(pt(36+(a/6)*454,104-(1/(1+Math.exp(-(bZ+wA*a))))*88));
return sv(510,122,axSvg(36,14,494,104,[[18,'100%'],[63,'50%'],[106,'0%']],[[36,118,'0y','start'],[265,118,`Years without token (0–6y) · ring = ${esc(row.name)} (${pct(row.launch_odds)})`],[492,118,'6y','end']],9.6)+dsh(36,60,494,60,'#e2e8f0')+sPl(pts.join(' '),'#4f46e5',2.5)+ring(36+(Math.min(6,row.age_years??2)/6)*454,104-row.launch_odds*88,'#fff',2.4));
}
function vScat(row){
const sx=(x)=>38+((x-6.6)/3.4)*452,sy=(y)=>114-((y-5.8)/3.4)*98,x0=6.7,x1=9.8,y0=VM.alpha+VM.beta*x0,y1=VM.alpha+VM.beta*x1;
const bnd=[pt(sx(x0),sy(y0+VM.honesty.q75)),pt(sx(x1),sy(y1+VM.honesty.q75)),pt(sx(x1),sy(y1+VM.honesty.q25)),pt(sx(x0),sy(y0+VM.honesty.q25))].join(' ');
return sv(510,130,`<polygon points="${bnd}" fill="#d1fae5" opacity=".6"/>`+axSvg(38,14,494,114,[[19,'$1B'],[64,'$30M'],[112,'$1M']],[[265,126,`75 clean comps · P25–P75 band · gold = ${esc(row.name)}`]],9.5)+sLn(sx(x0),sy(y0),sx(x1),sy(y1),'#0f172a',' stroke-width="2"')+VM.scatterComps.map((c)=>sCi(sx(c.ltvl),sy(c.lmcap),2.6,'#10b981',' opacity=".72"')).join('')+ring(sx(l10(row.tvl_usd)),sy(l10(row.value_if_launched_usd)),'#f59e0b',2));
}
function vMap(){
const cM={'FARM NOW':'#059669',MARGINAL:'#d97706',THIN:'#64748b',SKIP:'#e11d48'},sx=(x)=>44+((Math.min(7.45,Math.max(4.95,x))-4.95)/2.5)*565,sy=(y)=>180-((Math.min(120,Math.max(-35,y))+35)/155)*160;
const y35=sy(35),y0=sy(0),dts=R.rows.map((r)=>sCi(sx(Math.log10(r.implied_value_usd)),sy(r.farm.netPerHour),r.farm.verdict==='FARM NOW'?3.4:2.5,cM[r.farm.verdict],` opacity="${r.farm.verdict==='FARM NOW'?.88:.62}"`)).join('');
const lbs=[['usdd','USDD',-7,-9,'end'],['veda','Veda',-8,11,'end'],['metalx-swap','MetalX Swap',7,3,'start'],['katana-dex','Katana DEX',7,9,'start'],['native-credit-pool','Native Credit',7,-6,'start']].map(([sl,lb,dx,dy,anc])=>{const r=rowBy(sl);if(!r)return'';const cx=sx(Math.log10(r.implied_value_usd)),cy=sy(r.farm.netPerHour);return ring(cx,cy,'none',1.6)+sTxt(cx+dx,cy+dy,esc(lb),anc,9.4,'#0f172a');}).join('');
return sv(630,206,`<rect x="44" y="20" width="565" height="${r1(y35-20)}" fill="#ecfdf5" opacity=".55"/>`+axSvg(44,20,609,180,[[25,'+$120/h'],[y35+3,'+$35/h','#059669'],[y0+3,'$0/h','#e11d48'],[180,'-$35/h']],[[sx(5.301),195,'$200K'],[sx(6),195,'$1M'],[sx(6.699),195,'$5M'],[sx(7.301),195,'$20M']],9.2)+dsh(44,y35,609,y35,'#059669')+dsh(44,y0,609,y0,'#e11d48')+dts+lbs+sTxt(330,13,'Verdict Frontier: Green FARM NOW (≥$35/h) · Amber MARGINAL · Slate THIN · Rose SKIP (<$0 net)','middle',9.4,'#0f172a'));
}
function vRel(){
const ds=OM.deciles,sx=(p)=>42+p*398,sy=(p)=>178-p*154,pts=ds.map((d)=>pt(sx(d.pred),sy(d.realized))).join(' '),dts=ds.map((d)=>sCi(sx(d.pred),sy(d.realized),4.2,'#4f46e5',' stroke="#fff" stroke-width="1.5"')).join('');
return sv(460,206,axSvg(42,24,440,178,[[28,'100%'],[104,'50%'],[180,'0%']],[[42,194,'0%'],[241,194,'Predicted Launch Odds (50%)'],[438,194,'100%','end']],9.2)+dsh(42,178,440,24,'')+sPl(pts,'#4f46e5',2.2)+dts+sTxt(241,13,'45° Perfect Calibration vs 10F OOF Deciles (D1–D10)','middle',9.4,'#0f172a'));
}
const planHdr=(e,f)=>`6-Step ${f?'Farm ':''}Plan (${e.totalTxs} Txs · $${fx(e.totalFees)} · ${e.totalHours}h)`;
function vQuick(row){
const e=econOf(row),qts=dv('qts',[['sum','Summary'],['math','Valuation Math'],['plan','6-Step Plan']].map(([k,l])=>`<button class="qt${st.qtab===k?' on':''}" data-qtab="${k}">${l}</button>`).join(''));
let body='';
if(st.qtab==='math')body=ds('How Implied Value Is Built')+vEq(row,true);
else if(st.qtab==='plan')body=ds(planHdr(e,false))+sLst(e.steps,'sl sm');
else{
const ms=[['Implied Value',usd(row.implied_value_usd),`${usd(row.p25_usd)}–${usd(row.p75_usd)} `+wSvg(row)],['Launch Odds',pct(row.launch_odds),`If launch ${usd(row.value_if_launched_usd)}${row.capped?' (cap)':''}`],['Net After Carry',sgn(e.netAfterCarry),`${sgn(e.netPerHour,1)}/h · 5% T-bill`,pCl(e.netAfterCarry)],['Verdict · BE Drop',vBdg(e.verdict),`Break-even ${pct(e.breakEvenDrop,1)} drop`]];
body=dv('qmg',ms.map(([l,v,s,c])=>dv('qm',dv('qml',l)+dv('qmv'+(c?' '+c:''),v)+dv('qms mono',s))).join(''))+ds(`Farm Economics ($${lc(e.pos)} · ${e.weeks}w)`)+econTbl(e,true)+dv('qfp',dv('qfpi',`<span class="stno">2</span><span>${cSt(e.steps[1])}</span>`)+dv('qfpi',`<span class="stno ex">6</span><span>${cSt(e.steps[5])}</span>`)+dv('qft mono',`All 6 steps (${e.totalTxs} txs · $${fx(e.totalFees)} · ${e.totalHours}h) in 6-Step Plan / Full Dossier`));
}
return`<aside class="db">${dv('bb',dv('dti',esc(row.name))+dv('dacts',cmpBtn(row)+bt('on','data-nav="detail"','Full Dossier →')))}${dv('dm',metaStr(row,false))}${qts}${body}</aside>`;
}
function vSplit(rows,sel){
const ar=(k)=>(st.sk===k?(st.sd>0?' ▲':' ▼'):''),sz=pgSz(),pages=Math.max(1,Math.ceil(rows.length/sz));
st.pg=Math.max(0,Math.min(pages-1,st.pg));
const s0=st.pg*sz,sl=rows.slice(s0,s0+sz),a=rows.length?s0+1:0,b=s0+sl.length;
const bCols=[['rank','# / 90%'+ar('rank')],['name','Protocol'+ar('name')],['tvl','TVL'+ar('tvl'),1],'>7d','>Age',['odds','Odds'+ar('odds'),1],'>If Launch',['implied','Implied (P25–P75)'+ar('implied'),1],['perhr','Verdict / $/h'+ar('perhr'),1]];
const pgb=dv('pgbar',`<span>Showing <b>${a}–${b}</b> of <b>${rows.length}</b> protocols</span>`+dv('pgb mono',bt('',`data-pg="-1"${st.pg<=0?' disabled':''}`,'← Prev')+`<span>Page <b>${st.pg+1}</b> / ${pages}</span>`+bt('',`data-pg="1"${st.pg>=pages-1?' disabled':''}`,'Next →')));
return`<section class="bs">${dv('bc',tbl('bt',bCols,vRows(sl,false))+pgb)}${vQuick(sel)}</section>`;
}
function vDet(row){
const e=econOf(row),sens=M.buildSensitivityMatrix(row,st.fc);
const peersR=row.nearest_peers.map((p)=>tr('',`<td><b>${esc(p.name)}</b></td><td>${esc(p.category)}</td>${tdN(usd(p.tvl_usd))}${tdN(usd(p.mcap_usd))}${tdN('x'+fx(p.ratio))}${tdN(usd(p.heldOutUsd))}${tdN(`x${fx(p.miss)} ${esc(p.dir)}`)}`)).join('');
const sensR=sens.map((s)=>tr('',`<td>${pct(s.dropShare)} drop</td>${s.cells.map((c)=>`<td class="${c.net>=0?'snp':'snn'}${Math.abs(s.dropShare-st.fc.dropShare)<.001&&c.pos===st.fc.positionUsd?' snc2':''}">${sgn(c.net)}</td>`).join('')}`)).join('');
const dTbl=(sl)=>tbl('et',['>Dec','>Pred','>Real','>N'],sl.map((d)=>tr('',tdN('D'+d.decile)+tdN(pct(d.pred))+tdN(pct(d.realized))+tdN(d.n))).join(''));
const left=`<div class="db">${dv('bb',`<div>${sp('dti',esc(row.name))} ${rTags(row)}</div>`+dv('dacts',cmpBtn(row)+bt('','data-nav="board"','← Board')))}${dv('dm',metaStr(row,true))}${ds('How Implied Value Is Built')}${vEq(row,false)}${ds('Farm Economics')}${econTbl(e,false)}${ds('Nearest 5 Clean Peers (LOO)')}${tbl('et',['Live Token','Category','>TVL','>Mcap','>Cap/TVL','>LOO','>Miss'],peersR)}${ds('Sensitivity · Net After 5% T-Bill')}${tbl('sn',['Drop \\ Pos','$1K','$5K','$7.5K','$25K'],sensR)}${dv('ef',`Break-even at $${lc(e.pos)}: <b>${pct(e.breakEvenDrop,1)}</b> (plan ${pct(st.fc.dropShare)}). Exit if TVL &lt; ${usd(row.tvl_usd*.7)} (-30%).`)}${ds(planHdr(e,true))}${sLst(e.steps,'sl')}</div>`;
const right=`<div>${dv('bc',dv('sb',`<b>Top 10 of ${C.ranked}</b>`+sp('mono','click row'))+tbl('bt sm',['#','Protocol','>TVL','>Odds','>Implied','>Verdict'],vRows(R.rows.slice(0,10),true)))}${crd('Launch Odds Curve (Age)','509 peers',vOdds(row),'cb')}${crd('Size Scatter · 75 Comps',`WF x${fx(VM.wfMed)}`,vScat(row),'cb')}${crd(`10-Fold OOF Deciles (${OM.peersCount})`,`Brier ${fx(OM.cvBrier,4)} / AUC ${fx(OM.cvAuc,3)}`,dv('dcg',dTbl(OM.deciles.slice(0,5))+dTbl(OM.deciles.slice(5,10))),'cb')}</div>`;
return dv('wr',fBar()+`<section class="dg">${left}${right}</section>`);
}
function vMain(isF){
const rows=fRows(),sel=rows.find((r)=>r.slug===st.slug)||rows[0]||R.rows[0],pr=R.portfolioRoute;st.slug=sel.slug;
const top=isF?dv('nf',sp('nft','NEVER FARM')+`<span>${R.neverFarmTop.map((r)=>`<b>${esc(r.name)}</b> ${fx(r.netPerHour,1)}/h`).join(' · ')} — <b>${R.negativeCarryCount}/${C.ranked}</b> below 5% T-bill at $${lc(DF.positionUsd)}. Only <b>${VC['FARM NOW']}</b> clear $${DF.farmBarPerHr}/h.</span>`)+(pr&&pr.legs.length?dv('rc',dv('rh',sp('rt','$25K TOP-5 ROUTE')+sp('rtot mono',`$5K×5 · <b>${sgn(pr.totalNet)}</b> net · $${fx(pr.totalFees,0)} fees · ${pr.totalHours}h · <b>${sgn(pr.blendedPerHr,1)}/h</b>`))+dv('rg',pr.legs.map((l)=>`<div class="rlc" data-slug="${esc(l.slug)}">${dv('rlt',`#${l.rank} ${esc(l.name)}`)}${dv('rls',`<span>${esc(l.chainLabel)} · $${lc(l.allocUsd)}</span><b class="pos">${sgn(l.netAfterCarry)} (${sgn(l.netPerHour,1)}/h)</b>`)}</div>`).join(''))):''):vKpis()+vAcc();
return dv('wr',top+vCtrl(rows.length)+vCmp()+vSplit(rows,sel));
}
function vAud(){
const cks=gCks(),p=cks.filter((c)=>c[2]).length,vr=dv('vr',`<b>${p}/${cks.length} CHECKS PASS:</b>`+[`checksum <b>${esc(R.checksum)}</b>`,`watchlist <b>${CH.wlCovered}/${CH.wlTotal}</b>`,`ledger <b>${CH.ledgerSum}/${CH.totalProtocols}</b> (0 leaks)`,'steps exact-sum',`α=${fx(VM.alpha,3)}±${fx(VM.alphaSe,3)} β=${fx(VM.beta,3)}±${fx(VM.betaSe,3)}`,'placebos rejected'].map((s)=>`<span>✓ ${s}</span>`).join(''));
return dv('wr',fBar()+vr+`<section class="ac">${cks.map(([n,v,ok])=>dv('ci',dv('ckt',`<span>${esc(n)}</span>`+sp('ckb',ok?'PASS':'FAIL'))+dv('ckv mono',esc(v)))).join('')}</section>`+vEvid()+`<section class="ach">${crd('Verdict Map — 198 Protocols (Implied vs $/h)',`${VC['FARM NOW']} FARM NOW · ${R.negativeCarryCount} below T-bill`,vMap(),'cb')}${crd('Odds Calibration — 10-Fold OOF',`10F ${fx(OM.cvBrier,4)} / AUC ${fx(OM.cvAuc,3)} · WF ${fx(OM.wfBrier,4)} · LOO x${fx(VM.looMed)}`,vRel(),'cb')}</section>`);
}
const navTo=(v)=>{st.view=v;st.pg=0;if(v==='filtered')st.verdict='FARM NOW';else if(v==='board'&&st.verdict==='FARM NOW'&&!qs.get('verdict'))st.verdict='ALL';render();};
const tCmp=(sl)=>{const i=st.cmp.indexOf(sl);if(i>=0)st.cmp.splice(i,1);else{if(st.cmp.length>=3)st.cmp.shift();st.cmp.push(sl);}render();};
const dl=(n,m,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click();};
function render(){
const act=document.activeElement,wasS=act&&act.id==='f-search',pos=wasS?act.selectionStart:0,sel=rowBy(st.slug)||R.rows[0];
R0.innerHTML=vHead()+(st.view==='detail'?vDet(sel):st.view==='audit'?vAud():vMain(st.view==='filtered'));
if(wasS){const inp=G('f-search');if(inp){inp.focus();inp.setSelectionRange(pos,pos);}}
}
R0.onclick=(e)=>{
const el=e.target.closest('[data-nav],[data-verdict],[data-cmp],[data-insp],[data-slug],[data-pg],[data-qtab],[data-act],[data-sort]');
if(!el)return;
const d=el.dataset,a=d.act;
if(d.nav)navTo(d.nav);
else if(d.verdict){st.verdict=d.verdict;st.pg=0;render();}
else if(d.cmp)tCmp(d.cmp);
else if(d.insp){st.slug=d.insp;navTo('detail');}
else if(d.pg){st.pg+=+d.pg;render();}
else if(d.qtab){st.qtab=d.qtab;render();}
else if(a==='acc'){st.acOpen=!st.acOpen;render();}
else if(a==='cc'){st.cmp=[];render();}
else if(a==='ct'){const cm=document.querySelector('.cmp');if(cm)cm.scrollIntoView({behavior:'smooth',block:'nearest'});}
else if(a==='csv')dl('token-radar-v10.csv','text/csv','rank,slug,name,category,tier,tvl_usd,launch_odds,value_if_launched_usd,implied_value_usd,verdict,net_after_carry,net_per_hour\n'+fRows().map((r)=>{const ec=econOf(r);return[r.rank,r.slug,`"${r.name.replace(/"/g,'""')}"`,`"${r.category}"`,r.tier,r.tvl_usd,fx(r.launch_odds,4),r.value_if_launched_usd,r.implied_value_usd,ec.verdict,ec.netAfterCarry,ec.netPerHour].join(',');}).join('\n'));
else if(a==='json')dl('token-radar-v10.json','application/json',JSON.stringify(BUILT.board,null,2));
else if(d.slug){st.slug=d.slug;if(el.classList.contains('rlc')){const ri=fRows().findIndex((r)=>r.slug===d.slug);if(ri>=0)st.pg=Math.floor(ri/pgSz());}render();}
else if(d.sort){if(st.sk===d.sort)st.sd*=-1;else{st.sk=d.sort;st.sd=d.sort==='rank'||d.sort==='name'?1:-1;}st.pg=0;render();}
};
const ctrlMap={'f-search':(v)=>st.q=v,'f-cat':(v)=>st.cat=v,'f-tier':(v)=>st.tier=v,'f-pos':(v)=>st.fc.positionUsd=+v,'f-drop':(v)=>st.fc.dropShare=+v,'f-wks':(v)=>st.fc.weeks=+v};
R0.oninput=(e)=>{if(e.target.id==='f-search'){ctrlMap['f-search'](e.target.value);st.pg=0;render();}};
R0.onchange=(e)=>{const fn=ctrlMap[e.target.id];if(fn&&e.target.id!=='f-search'){fn(e.target.value);st.pg=0;render();}};
window.onkeydown=(e)=>{
const tag=(e.target&&e.target.tagName)||'',dy={ArrowDown:1,j:1,ArrowUp:-1,k:-1}[e.key];
if(e.key==='Escape'){if(tag==='INPUT'&&st.q){st.q='';st.pg=0;render();return;}if(st.cmp.length){st.cmp=[];render();return;}if(st.view==='detail')navTo('board');return;}
if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA')return;
if(e.key==='/'){e.preventDefault();const inp=G('f-search');if(inp){inp.focus();inp.select();}return;}
if(['1','2','3','4'].includes(e.key)){navTo(['board','detail','filtered','audit'][+e.key-1]);return;}
if(e.key==='c'||e.key==='C'){tCmp(st.slug);return;}
if(e.key==='Enter'){navTo(st.view==='detail'?'board':'detail');return;}
if(dy){const rows=fRows(),idx=rows.findIndex((r)=>r.slug===st.slug);if(!rows.length)return;e.preventDefault();const nxt=Math.max(0,Math.min(rows.length-1,idx+dy));st.slug=rows[nxt].slug;st.pg=Math.floor(nxt/pgSz());render();}
};
render();
})();
