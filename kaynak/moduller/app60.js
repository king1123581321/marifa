/* ================= Modül 77 — Yeni eklenenler: ürünleri tek tek düzenleme =================
   - Yeni eklenenler satırında "✏️ Düzenle"; satıra basınca da ürünün düzenleme penceresi açılır, ekrandan çıkılmaz (app59 satırı, A.prod).
   - Ürün formunda Kategori: kullanılan bütün kategoriler listelenir; ürünün kendi kategorisi listede yoksa da korunur
     (eskiden "Havlu" gibi sonradan atanan kategori, kaydedince listedeki ilk kategoriye dönüyordu). Yönetici yeni kategori yazabilir.
   - Ürün formunda Marka alanı (yalnızca sahip/yönetici; toplu marka atama ile aynı yetki). Ürünle tek yazımda kaydedilir + audit. */
const DZ_YENI='__yeni';let DZ=null;
const dzDeger=a=>[...new Set(vals('products').map(p=>String(p[a]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
const ps77=prodSheet;prodSheet=function(id,...r){const x=ps77.call(this,id,...r);try{const sel=$('#shB select[name=cat]');if(!sel||sel.dataset.dz)return x;sel.dataset.dz='1';
  const p=id&&S.products[id]||null,su=p?String(p.cat||'').trim()||'Diğer':sel.value,hep=[...new Set([...CATS,...dzDeger('cat'),su])];
  sel.innerHTML=hep.map(k=>`<option value="${esc(k)}" ${k===su?'selected':''}>${esc(k)}</option>`).join('')+(ADMIN?`<option value="${DZ_YENI}">➕ Yeni kategori yaz…</option>`:'');
  sel.addEventListener('change',()=>{if(sel.value!==DZ_YENI)return;const i=document.createElement('input');i.name='cat';i.required=true;i.maxLength=40;i.placeholder='Kategori adı';i.autocomplete='off';sel.replaceWith(i);i.focus()});
  const fo=$('#shB [data-a=prodPhoto]')?.closest('.row'),tm=$('#pf_temel');if(fo&&tm&&fo.parentElement!==tm)tm.prepend(fo);/* fotoğraf düğmesi ilk sekmede */
  if(!ADMIN)return x;
  sel.closest('label').insertAdjacentHTML('afterend',`<label class="field"><span>Marka</span><input name="marka" maxlength="40" autocomplete="off" list="dzMarka" value="${esc(p&&p.marka||'')}"></label><datalist id="dzMarka">${dzDeger('marka').map(m=>`<option value="${esc(m)}">`).join('')}</datalist>`);
  const kay=onSub;if(!kay)return x;
  onSub=async f=>{f.cat=String(f.cat||'').trim().slice(0,40);if(!f.cat)return toast('Kategori adını yazın.',1);
    const yeni=String(f.marka||'').trim().slice(0,40),eski=String(id&&S.products[id]&&S.products[id].marka||'').trim();DZ={id:id||null,marka:yeni};
    try{const s=await kay(f);if(s===true&&id&&yeni!==eski)audit('Ürün markası değişti',f.name+': '+(eski||'—')+' → '+(yeni||'—'),id);return s}finally{DZ=null}};
  }catch(e){console.warn('MARİFA ürün formu',e)}return x};
const dzPut=put;put=async function(col,id,d,...r){if(DZ&&col==='products'&&d&&(DZ.id?DZ.id===id:!S.products[id])){d={...d};if(DZ.marka)d.marka=DZ.marka;else delete d.marka}return dzPut.call(this,col,id,d,...r)};
