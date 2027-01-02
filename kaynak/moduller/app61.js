/* ================= Modül 78 — Kullanışlılık: renkli liste, yeni eklenenler, telefon üst çubuğu =================
   Yalnızca görünüm; veri ve yetki değişmez.
   - Renkli liste (app55): bilgisayarda önizleme + Yazdır/PDF sağda sabit durur; az kullanılan ayarlar açılır bölümlerde (açık olan UI.flrAc'de hatırlanır).
   - Yeni eklenenler (app59): dönem çipleri, tek satır özet, kaydırınca üstte kalan toplu işlem çubuğu; telefonda ad tam genişlikte.
   - Telefonda üst çubuk: başlık zilin altına girmez, arama simge olur, eşitleme yalnızca sorun varken yazıyla çıkar. */
(()=>{const s=document.createElement('style');s.textContent=`
.flrEk{display:grid;gap:16px;align-items:start;grid-template-columns:minmax(0,1fr)}.flrEk>.card{margin:0!important}
.flrIki{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.flrIki select{width:100%;min-width:0;text-overflow:ellipsis}
.flrCks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.flrCk{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}.flrCk input{flex:none}
.flrYz{display:flex;gap:8px;flex-wrap:wrap}.flrYz .btn{flex:1;min-width:110px;white-space:nowrap}#flrSay{margin:10px 0}
.flrD{border-bottom:1px solid var(--line)}.flrD:last-of-type{border-bottom:0}.flrD>summary{list-style:none;min-height:56px;color:var(--ink);display:flex;align-items:center;justify-content:space-between;gap:12px}.flrD>summary::-webkit-details-marker{display:none}
.flrD>summary b{display:block;font-weight:600}.flrD>summary small{display:block;font-size:13px;font-weight:400;color:light-dark(#6E6E73,#98989D)}.flrD>summary::after{content:"›";font-size:22px;color:var(--sub);transition:transform .2s;flex:none}.flrD[open]>summary::after{transform:rotate(90deg)}.flrDi{padding:4px 0 14px}
.yuDn{margin-bottom:12px}.yuDn .uxCip{min-height:40px;padding:6px 16px;flex:none}
.yuSz{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px 12px;align-items:end}.yuSz>.btn{margin:0 0 14px;min-height:46px}
.yuOz{display:flex;flex-wrap:wrap;gap:4px 18px;margin:10px 0;color:light-dark(#6E6E73,#98989D);font-size:14px}.yuOz b{font-size:18px;color:var(--ink)}.yuOz .ek,.yuOz .ek b{color:light-dark(#B3261E,#FF8A80)}
.yuTp{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;position:sticky;top:72px;z-index:4;background:var(--card);padding:8px 0;border-bottom:1px solid var(--line)}.yuTp .chk{display:flex;gap:8px;align-items:center;min-height:44px;margin:0}.yuDg{display:flex;gap:6px;flex-wrap:wrap}
.yuF{display:flex;align-items:center;gap:16px;flex:none}.yuFy{text-align:right}
@media(min-width:1100px){.flrEk{grid-template-columns:minmax(0,1fr) minmax(380px,46%);grid-template-rows:auto 1fr}.flrA{grid-area:1/1}.flrC{grid-area:2/1}.flrB{grid-area:1/2/3/3;position:sticky;top:84px}.flrB #flrOn img{max-height:calc(100vh - 230px);width:auto!important;max-width:100%!important}}
@media(max-width:820px){
 .top{gap:8px}.top h1{font-size:25px;min-width:0;overflow-wrap:anywhere}.top #kpBtn{font-size:0;min-width:44px;min-height:44px;padding:0;justify-content:center}.top #kpBtn::before{content:"⌕";font-size:22px;line-height:1}.top #kpBtn kbd{display:none}#sync.on span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 .yuTp{top:64px}.yuDg{flex-wrap:nowrap;overflow-x:auto;width:100%;padding-bottom:4px}.yuDg .btn{flex:none}#yuSay{margin-left:auto}
 .yuSz{grid-template-columns:repeat(2,minmax(0,1fr))}.yuSz>.field:first-child{grid-column:1/-1}.yuSz select{width:100%;min-width:0}
 .yuR{flex-wrap:wrap}.yuR>.m{flex:1 1 0;min-width:0}.yuF{flex:1 0 100%;justify-content:space-between;padding-left:34px}.yuFy{text-align:left}
 .flrLg{flex-wrap:wrap}.flrLg>.m{flex:1 1 150px}}
`;document.head.appendChild(s)})();
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches||!d.matches('details.flrD'))return;UI.flrAc={...(UI.flrAc||{}),[d.dataset.flrD]:d.open}},true);
