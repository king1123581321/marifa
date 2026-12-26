// Sahte dış servisler (iyzico, Trendyol, Netgsm SMS/sesli arama, WhatsApp). Yalnızca uçtan uca testler içindir.
// Ortam: E2E_DIR (sertifika, günlük ve tetik dosyaları), E2E_MOCK_PORT (varsayılan 9444).
const https=require('https'),fs=require('fs'),crypto=require('crypto'),path=require('path');
const D=process.env.E2E_DIR||'/tmp/marifa-e2e',P=+(process.env.E2E_MOCK_PORT||9444),F=n=>path.join(D,n);
const L=o=>fs.appendFileSync(F('sahte.log'),JSON.stringify(o)+'\n');
let CB='',INIT=null,tyVerildi=false;const SEC='test-secret';
https.createServer({key:fs.readFileSync(F('sertifika.key')),cert:fs.readFileSync(F('sertifika.crt'))},(q,r)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{
 const u=new URL(q.url,'https://x');L({m:q.method,p:u.pathname+u.search,auth:(q.headers.authorization||'').slice(0,20),body:b.slice(0,3000)});
 const J=o=>{r.setHeader('content-type','application/json');r.end(JSON.stringify(o))};
 if(u.pathname==='/payment/iyzipos/checkoutform/initialize/auth/ecom'){
   const a=Buffer.from(q.headers.authorization.split(' ')[1],'base64').toString(),m=Object.fromEntries(a.split('&').map(x=>x.split(':')));
   const ok=crypto.createHmac('sha256',SEC).update(m.randomKey+u.pathname+b).digest('hex')===m.signature;
   INIT=JSON.parse(b);CB=INIT.callbackUrl;L({imzaDogru:ok,price:INIT.price,items:INIT.basketItems.map(i=>i.price)});
   if(!ok)return J({status:'failure',errorMessage:'imza'});return J({status:'success',token:'tok123',paymentPageUrl:'https://localhost:'+P+'/odeme?token=tok123'})}
 if(u.pathname==='/odeme'){r.setHeader('content-type','text/html');return r.end(`<html><body><h1>iyzico deneme</h1><form id=f method=post action="${CB.replace('192.0.2.2','localhost')}"><input name=token value=tok123><button id=ode>Öde</button></form></body></html>`)}
 if(u.pathname==='/payment/iyzipos/checkoutform/auth/ecom/detail'){const x=JSON.parse(b);const res={status:'success',paymentStatus:'SUCCESS',paymentId:'P1',currency:'TRY',basketId:INIT.basketId,conversationId:x.conversationId,paidPrice:+INIT.price,price:+INIT.price,token:x.token,fraudStatus:1,installment:1};
   res.signature=crypto.createHmac('sha256',SEC).update([res.paymentStatus,res.paymentId,res.currency,res.basketId,res.conversationId,res.paidPrice,res.price,res.token].join(':')).digest('hex');return J(res)}
 if(u.pathname.startsWith('/integration/order/sellers/')&&q.method==='GET'){const st=u.searchParams.get('status');
   if(st==='Created'&&fs.existsSync(F('ty_on'))&&!tyVerildi){tyVerildi=true;return J({totalPages:1,content:[{id:777001,orderNumber:'10293847',orderDate:Date.now(),customerFirstName:'Zeynep',customerLastName:'Kaya',shipmentAddress:{fullName:'Zeynep Kaya',fullAddress:'Atatürk Cd. No:5 Daire 3',city:'Ankara',district:'Çankaya'},totalPrice:1499.9,cargoProviderName:'Trendyol Express',cargoTrackingNumber:'7330001',lines:[{id:55501,productName:'Ranforce Nevresim',barcode:process.env.BC||'',quantity:1,price:1499.9,productColor:'Mavi',productSize:'Çift'}]}]})}
   if(st==='Shipped,Delivered'&&fs.existsSync(F('ty_ship')))return J({totalPages:1,content:[{id:777001,cargoTrackingNumber:'7330001',cargoProviderName:'Trendyol Express'}]});
   return J({totalPages:1,content:[]})}
 if(u.pathname.includes('/shipment-packages/'))return J({});
 if(u.pathname==='/voicesms/send'){r.setHeader('content-type','text/plain');return r.end('00 998877')}
 // Sahte Anthropic (piyasa fiyatı araştırması): web_search aracı istenmeli; anahtar 'test-anthropic'
 if(u.pathname==='/v1/messages'){const x=JSON.parse(b||'{}');L({anthropic:1,tools:(x.tools||[]).map(t=>t.type),istem:String(((x.messages||[])[0]||{}).content||'')});if(q.headers['x-api-key']!=='test-anthropic')return J({error:{message:'yetkisiz'}},401);
  return J({content:[{type:'text',text:'Buldum: '+JSON.stringify({teklifler:[{site:'Mağaza A',url:'https://a.example/havlu',fiyat:'279,90 TL',baslik:'Havlu'},{site:'Mağaza B',url:'https://b.example/havlu',fiyat:'299,00',baslik:'Havlu'},{site:'Mağaza C',url:'https://c.example/havlu',fiyat:'289,00 TL',baslik:'Havlu'},{site:'Hatalı',url:'https://d.example/x',fiyat:'9.999,00',baslik:'Başka ürün'}],not:'sahte'})}]})}
 if(/\/messages$/.test(u.pathname))return J({messages:[{id:'wamid.1'}]});
 if(u.pathname==='/sms/rest/v2/send')return J({code:'00',jobid:'J1'});
 J({})})}).listen(P);
// Sahte Meilisearch (düz HTTP, E2E_MEILI_PORT, varsayılan 9445): indeks, ayar, belge ekle/sil, basit arama. Anahtar 'test-meili' beklenir.
const http=require('http');const MD=new Map();let MS={};
http.createServer((q,r)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{const J=(o,c)=>{r.writeHead(c||200,{'content-type':'application/json'});r.end(JSON.stringify(o))};
  if((q.headers.authorization||'')!=='Bearer test-meili')return J({message:'yetkisiz'},401);const u=new URL(q.url,'http://x');
  if(u.pathname==='/indexes'&&q.method==='POST')return J({taskUid:1},202);
  if(u.pathname==='/indexes/marifa/settings'){MS=JSON.parse(b||'{}');return J({taskUid:2},202)}
  if(u.pathname==='/indexes/marifa/documents'&&q.method==='DELETE'){MD.clear();return J({taskUid:3},202)}
  if(u.pathname==='/indexes/marifa/documents'&&q.method==='POST'){for(const d of JSON.parse(b))MD.set(d.id,d);return J({taskUid:4},202)}
  if(u.pathname==='/indexes/marifa/documents/delete-batch'){for(const id of JSON.parse(b))MD.delete(id);return J({taskUid:5},202)}
  if(u.pathname==='/indexes/marifa/search'){const x=JSON.parse(b),n=s=>String(s||'').toLocaleLowerCase('tr');const es=(MS.synonyms||{})[n(x.q)]||[];const qs=[n(x.q),...es];
    const hits=[...MD.values()].filter(d=>qs.some(w=>n(d.baslik+' '+d.alt+' '+(d.ara||'')+' '+(d.kod||[]).join(' ')).includes(w))).slice(0,x.limit||20);fs.appendFileSync(F('sahte.log'),JSON.stringify({meili:x.q,n:hits.length})+'\n');return J({hits})}
  J({},404)})}).listen(+(process.env.E2E_MEILI_PORT||9445));
// Sahte whisper.cpp sunucusu (E2E_WHISPER_PORT, varsayılan 9446): /inference → whisper.txt içeriği
http.createServer((q,r)=>{let n=0;q.on('data',c=>n+=c.length);q.on('end',()=>{if(q.url!=='/inference'){r.writeHead(404);return r.end()}let t='';try{t=fs.readFileSync(F('whisper.txt'),'utf8')}catch(e){}fs.appendFileSync(F('sahte.log'),JSON.stringify({whisper:n})+'\n');r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify({text:t}))})}).listen(+(process.env.E2E_WHISPER_PORT||9446));
