/* ================= Modül 74 — Fatura penceresinden Excel/CSV =================
   "Fatura / irsaliyeden ekle" penceresinde "Bilgisayardan dosya seç" artık Excel (.xlsx/.xls/.ods) ve CSV dosyalarını da gösterir.
   Seçilen tablo dosyası, fotoğraf okumaya gitmez; "Excel fiyat listesi" akışına (Modül 41/60: sütun eşleme, yeni ürün, mal kabul,
   alış faturası) aktarılır. Pencerede seçili firma, Excel'deki "Tedarikçi" alanına yazılır. Yalnızca sahip/yönetici (xlsImp kuralı).
   PDF seçilirse okunmaz; fotoğrafını çekmesi ya da ekran görüntüsü alması söylenir. */
const FX_TABLO=/\.(xlsx|xls|csv|ods)$/i;
function fxFirmaAdi(){const s=$('#fatFirma');if(!s)return '';if(s.value==='__yeni')return String($('#fatFirmaYeni')?.value||'').trim();if(!s.value)return '';const f=S.firms&&S.firms[s.value];return String((f&&f.name)||s.options[s.selectedIndex]?.text||'').trim()}
document.addEventListener('change',async e=>{const t=e.target;if(!t||t.id!=='fatDosya')return;const fs=[...(t.files||[])];
  if(fs.some(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf'))toast('PDF fatura doğrudan okunamıyor: sayfaların fotoğrafını çekin ya da ekran görüntüsü alıp seçin. Excel/CSV dosyası da seçebilirsiniz.',1);
  const tb=fs.find(f=>FX_TABLO.test(f.name||''));if(!tb)return;
  if(!ADMIN){toast('Excel dosyasını yalnızca yönetici içe aktarır.',1);return}
  const firma=fxFirmaAdi();if(typeof fatKapa==='function')fatKapa();A.xlsImp();
  await new Promise(r=>setTimeout(r,60));const inp=$('#xlF');if(!inp)return;
  try{const dt=new DataTransfer();dt.items.add(tb);inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}))}catch(x){toast('Dosyayı bu pencerede yeniden seçin.',1);return}
  if(firma)for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,250));const k=$('#xlFirma');if(k){if(!k.value)k.value=firma;break}}},true);
