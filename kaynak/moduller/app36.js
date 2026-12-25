/* ================= Modül 50 — Yapay zekâ satış deneyimi · Paket 4: Çeyiz & bebek paket sihirbazı =================
   Şablonlar `bundles` koleksiyonunda (yönetici yazar, personel okur; maliyet içermez). 4 adım: Kategori & profil → Bütçe & tercih → Önerilen kombin → Tek tık aktarım.
   Hesap çekirdeği paket.js (saf, birim testli). Tutar kuruş, metre kalem cm. Hiçbir şey onaysız satılmaz: aktarım sepete/teklife/çeyize/ön siparişe gider, satış yine kasada tamamlanır. Önek: PK*. */
COLS.push('bundles');if(!S.bundles)S.bundles={};
if(typeof FEAT!=='undefined'){const g=FEAT.find(([n])=>/Yapay/.test(n)),it=['ai_paket','Çeyiz ve bebek paket sihirbazı','a:pktAc,pktSablon'];if(g){g[1].push(it);FEATS.push({k:it[0],n:it[1],g:g[0],...featSpec(it[2])})}}
const PK_ACIK=()=>(typeof ffOn!=='function'||ffOn('ai_paket'))&&!['tailor','screen'].includes(ROLE);
const PK_PROFIL={ceyiz:['çift kişilik','tek kişilik','king','pamuk','saten'],bebek:['kız','erkek','0-3 ay','3-6 ay','6-12 ay'],oda:['çocuk','genç','yatak odası'],ozel:[]};
const PK_ADIM=['Kategori ve profil','Bütçe ve tercih','Önerilen kombin','Aktarım'];
let PK={adim:0};
const pkTL=k=>nf.format((k||0)/100);
function pkSablonlar(k){return vals('bundles').filter(b=>b.aktif!==false&&(!k||b.kategori===k)).sort((a,b)=>a.ad.localeCompare(b.ad,'tr'))}
function pkOneri(){const b=S.bundles[PK.bid];if(!b)return null;PK.oneri=PAKET.oner(b,S.products,calc().st,{tercih:PK.tercih,anahtar:PK.anahtar,butceK:PK.butceK});return PK.oneri}
function pkCiz(){const b=S.bundles[PK.bid],a=PK.adim,ust=UX.adimlar(PK_ADIM,a)+(a?`<button type="button" class="btn s" data-a="pktGeri" style="margin:6px 0 10px">‹ Geri</button>`:'');let g='',ok='İleri';
  if(a===0){const ks=PAKET.KAT.filter(k=>pkSablonlar(k).length);
    if(!ks.length)g=UX.bos({ikon:'🎁',baslik:'Henüz paket şablonu yok',metin:ADMIN?'Çeyiz, bebek ya da oda paketini bir kez tanımlayın; sihirbaz her satışta önerir.':'Yöneticiniz paket şablonu eklediğinde burada görünür.',eylem:ADMIN?{a:'pktSablon',l:'Şablon ekle'}:null});
    else{if(!ks.includes(PK.kat))PK.kat=ks[0];const ss=pkSablonlar(PK.kat);if(!ss.some(x=>x.id===PK.bid))PK.bid=ss[0].id;
      g=`<fieldset style="border:0;padding:0;margin:0"><legend class="muted" style="font-size:13px">Kategori</legend><div class="acts" style="flex-wrap:wrap">${ks.map(k=>`<button type="button" class="btn s${k===PK.kat?' p':''}" data-a="pktKat" data-k="${k}" aria-pressed="${k===PK.kat}">${esc(PAKET.KAT_AD[k])} (${pkSablonlar(k).length})</button>`).join('')}</div></fieldset>
       <label class="field"><span>Paket</span><select id="pkBid">${ss.map(x=>`<option value="${esc(x.id)}" ${x.id===PK.bid?'selected':''}>${esc(x.ad)} · ${x.kalemler.length} kalem</option>`).join('')}</select></label>
       <label class="field"><span>Profil (isteğe bağlı: uyan ürün öne çıkar)</span><input id="pkAnah" value="${esc(PK.anahtar||'')}" placeholder="ör. çift kişilik" list="pkPrf"><datalist id="pkPrf">${(PK_PROFIL[PK.kat]||[]).map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
       ${(PK_PROFIL[PK.kat]||[]).length?`<div class="acts" style="flex-wrap:wrap">${PK_PROFIL[PK.kat].map(x=>`<button type="button" class="btn s${PK.anahtar===x?' p':''}" data-a="pktPrf" data-v="${esc(x)}" aria-pressed="${PK.anahtar===x}">${esc(x)}</button>`).join('')}</div>`:''}
       ${ADMIN?`<p style="margin-top:12px"><button type="button" class="btn s" data-a="pktSablon">⚙ Şablonları düzenle</button></p>`:''}`}
    if(!ks.length)ok=''}
  else if(a===1){if(PK.butceK==null)PK.butceK=b.hedefButceK||0;const cs=vals('customers').sort((x,y)=>x.name.localeCompare(y.name,'tr'));
    g=`<p><b>${esc(b.ad)}</b> <span class="muted">· ${esc(PAKET.KAT_AD[b.kategori])}</span></p>
     <label class="field"><span>Bütçe (TL, boş = sınırsız)</span><input id="pkBut" inputmode="decimal" value="${PK.butceK?pkTL(PK.butceK):''}" placeholder="ör. 25.000"></label>
     <fieldset style="border:0;padding:0;margin:8px 0"><legend class="muted" style="font-size:13px">Tercih</legend><div class="acts">${[['dengeli','Dengeli'],['ekonomik','Ekonomik'],['premium','Premium']].map(([v,t])=>`<label class="btn s${(PK.tercih||'dengeli')===v?' p':''}" style="cursor:pointer"><input type="radio" name="pkTer" value="${v}" ${(PK.tercih||'dengeli')===v?'checked':''} style="margin-right:6px">${t}</label>`).join('')}</div></fieldset>
     <label class="field"><span>Müşteri (çeyiz listesi ve teklif için)</span><select id="pkCid"><option value="">Seçilmedi</option>${cs.map(c=>`<option value="${esc(c.id)}" ${c.id===PK.cid?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
     ${b.indirim&&b.indirim.tip!=='yok'?`<p class="muted" style="font-size:13px">Paket indirimi: ${b.indirim.tip==='yuzde'?'%'+nf.format(b.indirim.deger/100):TL(b.indirim.deger)} (tüm zorunlu kalemler alınırsa)</p>`:''}`}
  else if(a===2){const o=PK.oneri||pkOneri();
    g=`<div style="overflow-x:auto" tabindex="0" role="region" aria-label="Önerilen kombin"><table class="tcTab"><thead><tr><th><span class="sr-only">Pakette</span></th><th>Kalem</th><th>Miktar</th><th class="r">Tutar</th><th>Stok</th></tr></thead><tbody>
     ${o.satirlar.map((s,i)=>{const lbl=s.etiket||(s.adaylar[0]?.ad)||'Kalem '+(i+1);return `<tr style="${s.dahil?'':'opacity:.55'}"><td><input type="checkbox" data-pkd="${i}" ${s.dahil?'checked':''} ${s.secilen?'':'disabled'} aria-label="${esc(lbl)} pakette"></td>
      <td>${s.adaylar.length>1?`<select data-pks="${i}" aria-label="${esc(lbl)} için ürün">${s.adaylar.map(c=>`<option value="${esc(c.pid)}" ${s.secilen&&c.pid===s.secilen.pid?'selected':''}>${esc(c.ad)} · ${TL(c.tutarK)}${c.stokVar?'':' · stok yok'}</option>`).join('')}</select>`:esc(s.secilen?s.secilen.ad:'Ürün bulunamadı')}${s.zorunlu?' '+UX.rozet('Zorunlu',''):''}</td>
      <td style="white-space:nowrap">${esc(fq(s.qty,s.u))}</td><td class="r">${s.secilen?TL(s.secilen.tutarK):'—'}</td><td>${!s.secilen?UX.rozet('Yok','kotu'):s.secilen.stokVar?UX.rozet('Var','ok'):UX.rozet('Ön sipariş','uyari')}</td></tr>`}).join('')}</tbody></table></div>
     <div class="tsTop"><div>Ara toplam<b>${TL(o.araK)}</b></div><div>Paket indirimi<b>${o.indirimK?'−'+TL(o.indirimK):'—'}</b></div><div>Toplam<b>${TL(o.toplamK)}</b></div>${o.butceK?`<div>Bütçeye göre<b style="color:${o.butceFarkK<0?'var(--red)':'var(--green)'}">${o.butceFarkK<0?'+'+TL(-o.butceFarkK)+' aşıyor':TL(o.butceFarkK)+' kalıyor'}</b></div>`:''}</div>
     ${o.uyari.length?`<ul class="muted" style="font-size:13px">${o.uyari.map(u=>`<li>${esc(u)}</li>`).join('')}</ul>`:''}${!o.tam&&b.indirim&&b.indirim.tip!=='yok'?`<p class="muted" style="font-size:13px">Zorunlu kalem çıkarıldığı için paket indirimi uygulanmıyor.</p>`:''}`;
    if(!PAKET.aktarim(o).length)ok=''}
  else{const o=PK.oneri,ls=PAKET.aktarim(o),yok=ls.filter(l=>!l.stokVar),c=S.customers[PK.cid];ok='';
    g=`<p>${ls.length} kalem · <b>${TL(o.toplamK)}</b>${o.indirimK?' <span class="muted">(paket indirimi '+TL(o.indirimK)+' dahil)</span>':''}</p>
     <div style="display:grid;gap:8px">
      <button type="button" class="btn p" data-a="pktSepet">🛒 Sepete aktar ve kasaya geç</button>
      <button type="button" class="btn" data-a="pktTeklif">📄 Fiyat teklifi hazırla</button>
      <button type="button" class="btn" data-a="pktCeyiz" ${c?'':'disabled aria-describedby="pkCyN"'}>💍 ${c?esc(c.name)+' için çeyiz listesi oluştur':'Çeyiz listesi oluştur'}</button>${c?'':'<span id="pkCyN" class="muted" style="font-size:12px">Çeyiz listesi için 2. adımda müşteri seçin.</span>'}
     </div>
     ${yok.length?`<h3 style="margin-top:16px">Stokta olmayanlar (${yok.length})</h3><p class="muted" style="font-size:13px">Sepete eklenmezler; kapora ile ön sipariş açabilirsiniz.</p>${yok.map(l=>`<div class="row" style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin:6px 0"><span>${esc(S.products[l.pid]?.name||'')} · ${esc(fq(l.qty,l.u))}</span><button type="button" class="btn s" data-a="pktOnSip" data-p="${esc(l.pid)}">Ön sipariş</button></div>`).join('')}`:''}`}
  sheet('🎁 Paket sihirbazı',ust+g,ok,async()=>{if(!pkIleri())return false;return false},'pk')}
function pkIleri(){const a=PK.adim;
  if(a===0){PK.bid=$('#pkBid')?.value||PK.bid;PK.anahtar=($('#pkAnah')?.value||'').trim().slice(0,40);if(!S.bundles[PK.bid])return toast('Paket seçin.',1);PK.butceK=null}
  if(a===1){const v=($('#pkBut')?.value||'').trim(),k=v?parseTL(v):0;if(v&&!(k>=0&&Number.isInteger(k)))return toast('Bütçeyi kontrol edin.',1);PK.butceK=k;PK.tercih=($('[name=pkTer]:checked')?.value)||'dengeli';PK.cid=$('#pkCid')?.value||'';pkOneri()}
  if(a===2&&!PAKET.aktarim(PK.oneri).length)return toast('Pakette en az bir kalem olmalı.',1);
  PK.adim=Math.min(3,a+1);pkCiz();return true}
A.pktAc=()=>{if(!PK_ACIK())return;PK={adim:0,kat:PK.kat,cid:UI.cid||''};pkCiz()};
A.pktGeri=()=>{PK.adim=Math.max(0,PK.adim-1);pkCiz()};
A.pktKat=b=>{PK.kat=b.dataset.k;PK.bid=null;PK.anahtar='';pkCiz()};
A.pktPrf=b=>{const i=$('#pkAnah');PK.anahtar=PK.anahtar===b.dataset.v?'':b.dataset.v;PK.bid=$('#pkBid')?.value||PK.bid;if(i)i.value=PK.anahtar;pkCiz()};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!PK.oneri||PK.adim!==2)return;const b=S.bundles[PK.bid];
  if(t.dataset.pks!=null){PK.oneri=PAKET.degistir(b,PK.oneri,+t.dataset.pks,t.value);pkCiz()}else if(t.dataset.pkd!=null){PK.oneri=PAKET.degistir(b,PK.oneri,+t.dataset.pkd,null,t.checked);pkCiz()}else if(t.id==='pkBid')PK.bid=t.value});
function pkSepeteYaz(){const ls=PAKET.aktarim(PK.oneri).filter(l=>l.stokVar);if(!ls.length){toast('Stokta olan kalem yok; ön sipariş açın.',1);return false}
  for(const l of ls){const p=S.products[l.pid],x=UI.cart.find(c=>c.pid===l.pid&&!c.svc);if(x)x.qty+=l.qty;else UI.cart.push({pid:l.pid,name:p.name,var:pvar(p),priceK:p.priceK,qty:l.qty,u:l.u})}
  const ind=PAKET.sepetIndirimK(S.bundles[PK.bid],PK.oneri);PK.sepetInd=ind;if(ind){const once=parseTL(UI.disc)||0;UI.disc=nf.format((once+ind)/100)}if(PK.cid&&!UI.cid)UI.cid=PK.cid;return ls.length}
A.pktSepet=()=>{const n=pkSepeteYaz();if(!n)return;closeSheet();toast('🎁 '+n+' kalem sepete eklendi'+(PK.sepetInd?' · paket indirimi '+TL(PK.sepetInd):''));if(route()!=='satis')location.hash='satis';else schedule()};
A.pktTeklif=()=>{if(!pkSepeteYaz())return;closeSheet();if(route()!=='satis')location.hash='satis';setTimeout(()=>quoteSheet(),250)};
A.pktCeyiz=async()=>{const c=S.customers[PK.cid];if(!c)return toast('Önce müşteri seçin.',1);const b=S.bundles[PK.bid],ls=PAKET.aktarim(PK.oneri),id=rid();
  if(!(await ask(`${c.name} için ${ls.length} kalemli çeyiz listesi oluşturulsun mu? Stokta olan kalemler rezerve edilir.`,'Oluştur')))return;
  await put('dowry',id,{cid:PK.cid,title:b.ad,target:'',items:ls.map(l=>({pid:l.pid,qty:l.qty,st:l.stokVar?'rez':'ist'})),at:nowISO(),paket:PK.bid});
  closeSheet();UI.dw=id;toast('💍 Çeyiz listesi oluşturuldu');location.hash='ceyiz'};
A.pktOnSip=b=>{const cid=PK.cid||UI.cid||'';closeSheet();setTimeout(()=>{preSheet(cid);setTimeout(()=>{const s=$('#shB [name=pid]');if(s){s.value=b.dataset.p;s.dispatchEvent(new Event('change',{bubbles:true}))}},50)},120)};

/* ---------- Şablon yönetimi (yalnızca sahip/yönetici) ---------- */
let PKS=null;
A.pktSablon=()=>{if(!ADMIN)return toast('Şablonları yalnızca yönetici düzenler.',1);const ls=vals('bundles').sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));
  sheet('Paket şablonları',`${ls.length?`<div class="list">${ls.map(b=>`<div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0"><div><b>${esc(b.ad)}</b><div class="muted" style="font-size:13px">${esc(PAKET.KAT_AD[b.kategori]||'')} · ${b.kalemler.length} kalem${b.hedefButceK?' · hedef '+TL(b.hedefButceK):''}${b.aktif===false?' · pasif':''}</div></div><div class="acts"><button type="button" class="btn s" data-a="pktDuz" data-id="${esc(b.id)}">Düzenle</button><button type="button" class="btn s" data-a="pktSil" data-id="${esc(b.id)}" aria-label="${esc(b.ad)} şablonunu sil">Sil</button></div></div>`).join('')}</div>`:UX.bos({ikon:'🎁',baslik:'Şablon yok',metin:'Ör. “Çeyiz temel”: nevresim, yorgan, havlu seti, tül perde.'})}
   <p><button type="button" class="btn p" data-a="pktDuz">+ Yeni şablon</button></p>`,'',null)};
A.pktSil=async b=>{const x=S.bundles[b.dataset.id];if(!x||!(await ask('“'+x.ad+'” şablonu silinsin mi?','Sil',1)))return;await del('bundles',b.dataset.id);audit('Paket şablonu silindi',x.ad);A.pktSablon()};
A.pktDuz=b=>{const id=b.dataset.id||'',x=id?clone(S.bundles[id]):{ad:'',kategori:'ceyiz',kalemler:[{pid:'',qty:1,u:'a',zorunlu:true,alternatifler:[]}],hedefButceK:0,indirim:{tip:'yok',deger:0},aktif:true};PKS={id,x};pksCiz()};
function pksUrunler(){return vals('products').filter(p=>!p.deleted).sort((a,b)=>a.name.localeCompare(b.name,'tr'))}
function pksCiz(){const x=PKS.x,ps=pksUrunler(),op=sel=>ps.map(p=>`<option value="${esc(p.id)}" ${p.id===sel?'selected':''}>${esc(p.name)}${p.bc?' · '+esc(p.bc):''}</option>`).join(''),d=x.indirim||{tip:'yok'};
  sheet(PKS.id?'Şablonu düzenle':'Yeni paket şablonu',`<label class="field"><span>Paket adı</span><input name="ad" value="${esc(x.ad)}" maxlength="80" required></label>
   <div class="cols"><label class="field"><span>Kategori</span><select name="kategori">${PAKET.KAT.map(k=>`<option value="${k}" ${x.kategori===k?'selected':''}>${PAKET.KAT_AD[k]}</option>`).join('')}</select></label>
   <label class="field"><span>Hedef bütçe (TL)</span><input name="but" inputmode="decimal" value="${x.hedefButceK?pkTL(x.hedefButceK):''}"></label></div>
   <div class="cols"><label class="field"><span>Paket indirimi</span><select name="itip"><option value="yok" ${d.tip==='yok'?'selected':''}>Yok</option><option value="yuzde" ${d.tip==='yuzde'?'selected':''}>Yüzde</option><option value="tutar" ${d.tip==='tutar'?'selected':''}>Tutar (TL)</option></select></label>
   <label class="field"><span>İndirim değeri</span><input name="ideg" inputmode="decimal" value="${d.tip==='yuzde'?nf.format(d.deger/100):d.tip==='tutar'?pkTL(d.deger):''}"></label></div>
   <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" name="aktif" ${x.aktif!==false?'checked':''}> Sihirbazda görünsün</label>
   <h3>Kalemler</h3><p class="muted" style="font-size:13px">Metre ürünlerde miktarı metre yazın (3,5); santimetre olarak saklanır. Alternatifler Ctrl/⌘ ile çoklu seçilir.</p>
   ${x.kalemler.map((k,i)=>`<fieldset style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0"><legend>${i+1}. kalem</legend>
     <label class="field"><span>Ürün</span><select data-pkk="${i}" data-f="pid"><option value="">Seçin</option>${op(k.pid)}</select></label>
     <div class="cols"><label class="field"><span>Miktar (${k.u==='m'?'metre':'adet'})</span><input data-pkk="${i}" data-f="qty" inputmode="decimal" value="${esc(q2in(k.qty,k.u))}"></label>
     <label class="field"><span>Etiket</span><input data-pkk="${i}" data-f="etiket" value="${esc(k.etiket||'')}" placeholder="ör. Nevresim"></label></div>
     <label class="field"><span>Alternatifler</span><select multiple size="3" data-pkk="${i}" data-f="alternatifler">${ps.filter(p=>p.id!==k.pid).map(p=>`<option value="${esc(p.id)}" ${(k.alternatifler||[]).includes(p.id)?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
     <div style="display:flex;justify-content:space-between;align-items:center"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-pkk="${i}" data-f="zorunlu" ${k.zorunlu?'checked':''}> Zorunlu</label><button type="button" class="btn s" data-a="pksKalSil" data-i="${i}" aria-label="${i+1}. kalemi çıkar">Çıkar</button></div></fieldset>`).join('')}
   <button type="button" class="btn s" data-a="pksKalEk">+ Kalem ekle</button>`,'Kaydet',async f=>{pksOku();const o={...PKS.x,ad:f.ad.trim(),kategori:f.kategori,aktif:!!f.aktif};
    const but=(f.but||'').trim();o.hedefButceK=but?parseTL(but):0;const iv=(f.ideg||'').trim();
    o.indirim=f.itip==='yok'?{tip:'yok',deger:0}:{tip:f.itip,deger:f.itip==='yuzde'?Math.round(Number(iv.replace(/\./g,'').replace(',','.'))*100):parseTL(iv)};
    o.kalemler=o.kalemler.filter(k=>k.pid);const h=PAKET.dogrula(o);if(h.length){toast(h[0],1);return false}
    const id=PKS.id||rid();delete o.id;await put('bundles',id,o);audit(PKS.id?'Paket şablonu güncellendi':'Paket şablonu oluşturuldu',o.ad+' · '+o.kalemler.length+' kalem');toast('Şablon kaydedildi');setTimeout(()=>A.pktSablon(),50);return false})}
function pksOku(){document.querySelectorAll('#shB [data-pkk]').forEach(el=>{const k=PKS.x.kalemler[+el.dataset.pkk];if(!k)return;const f=el.dataset.f;
  if(f==='pid'){if(k.pid!==el.value){k.pid=el.value;const p=S.products[k.pid];const u=U(p);if(u!==k.u){k.u=u;k.qty=u==='m'?100:1}}}
  else if(f==='qty'){const q=parseQ(el.value,k.u);k.qty=Number.isFinite(q)?q:0}
  else if(f==='zorunlu')k.zorunlu=el.checked;else if(f==='etiket')k.etiket=el.value.trim().slice(0,40);else if(f==='alternatifler')k.alternatifler=[...el.selectedOptions].map(o=>o.value).slice(0,8)});
  const fm=$('#sf');if(fm){const g=n=>fm.querySelector(`[name=${n}]`);PKS.x.ad=g('ad')?.value||'';PKS.x.kategori=g('kategori')?.value||PKS.x.kategori;const bt=(g('but')?.value||'').trim();PKS.x.hedefButceK=bt?parseTL(bt):0;PKS.x.aktif=!!g('aktif')?.checked;
    const it=g('itip')?.value||'yok',iv=(g('ideg')?.value||'').trim();PKS.x.indirim=it==='yok'?{tip:'yok',deger:0}:{tip:it,deger:it==='yuzde'?Math.round(Number(iv.replace(/\./g,'').replace(',','.'))*100)||0:parseTL(iv)||0}}}
A.pksKalEk=()=>{pksOku();PKS.x.kalemler.push({pid:'',qty:1,u:'a',zorunlu:false,alternatifler:[]});pksCiz()};
A.pksKalSil=b=>{pksOku();PKS.x.kalemler.splice(+b.dataset.i,1);if(!PKS.x.kalemler.length)PKS.x.kalemler.push({pid:'',qty:1,u:'a',zorunlu:true,alternatifler:[]});pksCiz()};
document.addEventListener('change',e=>{if(PKS&&e.target.dataset&&e.target.dataset.f==='pid'&&e.target.dataset.pkk!=null){pksOku();pksCiz()}});

/* ---------- Giriş noktaları: kasa düğmesi, Ctrl+K ---------- */
const satisPK=V.satis;V.satis=()=>{const h=satisPK();if(!PK_ACIK()||!vals('bundles').length&&!ADMIN)return h;return h.replace(/(<input[^>]*id="sq"[^>]*>\s*<\/label>)/,`$1<button type="button" class="btn s" data-a="pktAc" aria-label="Paket sihirbazı" title="Çeyiz / bebek paket sihirbazı" style="flex:none">🎁</button>`)};
const kpPK=kpAra;kpAra=function(q){const out=kpPK(q);try{if(!PK_ACIK())return out;const n=KP_NORM(q);if(n&&('paket sihirbazi ceyiz bebek'.includes(n)||KP_NORM('paket').includes(n)||n.includes('paket')||n.includes('ceyiz paketi')))
  {out.unshift({t:'Paket sihirbazı',d:'Çeyiz, bebek, oda paketi öner',ik:'🎁',f:()=>A.pktAc()});if(ADMIN)out.push({t:'Paket şablonları',d:'Ayarlar · sihirbaz şablonları',ik:'⚙',f:()=>A.pktSablon()})}}catch(e){}return out};
