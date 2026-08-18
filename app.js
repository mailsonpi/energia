const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const DBKEY='solarFaturasHTML_v1';
const db=JSON.parse(localStorage.getItem(DBKEY)||'null')||{clients:[],invoices:[],logs:[],settings:{defaultDiscount:'',defaultShare:50,autoClients:true,autoEnabled:false,emailEnabled:false,cron:'0 8 * * *'}};
const save=()=>localStorage.setItem(DBKEY,JSON.stringify(db));
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=v=>Number(String(v??'').replace(/\./g,'').replace(',','.'))||0;
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2500)};
function go(id){$$('.page').forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active');$$('.nav').forEach(x=>x.classList.toggle('active',x.dataset.page===id));$('#title').textContent={dashboard:'Dashboard',importar:'Importar PDF',clientes:'Clientes',faturas:'Faturas',automacao:'Automação',config:'Configurações'}[id];renderAll()}
$$('.nav').forEach(b=>b.onclick=()=>go(b.dataset.page));

function calc(d){const consumption=Math.max(0,Number(d.curr||0)-Number(d.prev||0));const kwh=Number(d.tusd||0)+Number(d.te||0);const gross=consumption*kwh;const discount=gross*(Number(d.discount||0)/100);const discounted=gross-discount;const share=Number(d.bill||0)*(Number(d.share??50)/100);return {consumption,kwh,gross,discount,discounted,share,final:discounted+share}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function renderAll(){renderDashboard();renderClients();renderInvoices();renderSettings();renderLogs()}
function renderDashboard(){const pending=db.invoices.filter(i=>i.status==='pending');const paid=db.invoices.filter(i=>i.status==='paid');$('#sClients').textContent=db.clients.length;$('#sInvoices').textContent=db.invoices.length;$('#sReceivable').textContent=money(pending.reduce((a,b)=>a+b.final,0));$('#sPaid').textContent=money(paid.reduce((a,b)=>a+b.final,0));$('#sReview').textContent=db.invoices.filter(i=>i.status==='review').length;$('#recent').innerHTML=db.invoices.slice(-6).reverse().map(i=>`<div class="recent-row"><div><b>${esc(i.clientName||'Cliente')}</b><small>${esc(i.reference||'-')}</small></div><strong>${money(i.final)}</strong><span class="badge ${i.status==='paid'?'ok':i.status==='review'?'warn':'info'}">${labelStatus(i.status)}</span></div>`).join('')||'<div class="empty">Nenhuma fatura ainda.</div>'}
function labelStatus(s){return s==='paid'?'PAGA':s==='review'?'REVISAR':'PENDENTE'}
function esc(s){return String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}
function renderClients(){const q=($('#clientSearch')?.value||'').toLowerCase();$('#clientsBody').innerHTML=db.clients.filter(c=>[c.name,c.installation,c.code].join(' ').toLowerCase().includes(q)).map(c=>`<tr><td><b>${esc(c.name)}</b><small>${esc(c.unit||'')}</small></td><td>${esc(c.installation||'-')}</td><td>${esc(c.code||'-')}</td><td>${c.discount===''?'—':c.discount+'%'}</td><td>${c.share}%</td><td><button class="mini" onclick="openClient('${c.id}')">Editar</button> <button class="mini danger" onclick="delClient('${c.id}')">Excluir</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nenhum cliente cadastrado.</td></tr>'}
$('#clientSearch').oninput=renderClients;
function openClient(id){const c=db.clients.find(x=>x.id===id)||{id:'',name:'',installation:'',code:'',phone:'',email:'',discount:db.settings.defaultDiscount,share:db.settings.defaultShare||50,unit:'',address:''};$('#cid').value=c.id;$('#cname').value=c.name;$('#cinst').value=c.installation;$('#ccode').value=c.code;$('#cphone').value=c.phone;$('#cemail').value=c.email;$('#cdiscount').value=c.discount;$('#cshare').value=c.share;$('#cunit').value=c.unit;$('#caddress').value=c.address;$('#modal').classList.add('open')}
function closeModal(){$('#modal').classList.remove('open')}
$('#clientForm').onsubmit=e=>{e.preventDefault();const id=$('#cid').value||uid();const c={id,name:$('#cname').value.trim(),installation:$('#cinst').value.trim(),code:$('#ccode').value.trim(),phone:$('#cphone').value.trim(),email:$('#cemail').value.trim(),discount:$('#cdiscount').value,share:Number($('#cshare').value||50),unit:$('#cunit').value.trim(),address:$('#caddress').value.trim()};const ix=db.clients.findIndex(x=>x.id===id);ix>=0?db.clients[ix]=c:db.clients.push(c);save();closeModal();renderAll();toast('Cliente salvo')}
function delClient(id){if(confirm('Excluir este cliente?')){db.clients=db.clients.filter(x=>x.id!==id);save();renderAll()}}

function renderInvoices(){const st=$('#status')?.value||'all';$('#invoicesBody').innerHTML=db.invoices.filter(i=>st==='all'||i.status===st).slice().reverse().map(i=>`<tr><td><b>${esc(i.clientName)}</b></td><td>${esc(i.reference||'-')}</td><td>${i.consumption.toFixed(2)} kWh</td><td>${i.discount}%</td><td><b>${money(i.final)}</b></td><td>${esc(i.source||'PDF')}</td><td><span class="badge ${i.status==='paid'?'ok':i.status==='review'?'warn':'info'}">${labelStatus(i.status)}</span></td><td><div class="actions"><button class="mini" onclick="openInvoice('${i.id}')">Baixar fatura</button><button class="mini" onclick="togglePaid('${i.id}')">${i.status==='paid'?'Reabrir':'Marcar paga'}</button><button class="mini danger" onclick="delInvoice('${i.id}')">Excluir</button></div></td></tr>`).join('')||'<tr><td colspan="8" class="empty">Nenhuma fatura.</td></tr>'}
$('#status').onchange=renderInvoices;
function togglePaid(id){const i=db.invoices.find(x=>x.id===id);if(i){i.status=i.status==='paid'?'pending':'paid';save();renderAll()}}
function delInvoice(id){if(confirm('Excluir esta fatura?')){db.invoices=db.invoices.filter(x=>x.id!==id);save();renderAll()}}

function renderSettings(){if(!$('#defaultShare'))return;$('#defaultDiscount').value=db.settings.defaultDiscount;$('#defaultShare').value=db.settings.defaultShare;$('#autoClients').checked=db.settings.autoClients;$('#autoEnabled').checked=db.settings.autoEnabled;$('#cron').value=db.settings.cron;$('#emailEnabled').checked=db.settings.emailEnabled}
$('#settingsForm').onsubmit=e=>{e.preventDefault();db.settings={defaultDiscount:$('#defaultDiscount').value,defaultShare:Number($('#defaultShare').value||50),autoClients:$('#autoClients').checked,autoEnabled:$('#autoEnabled').checked,emailEnabled:$('#emailEnabled').checked,cron:$('#cron').value};save();toast('Configurações salvas')}
function log(msg){db.logs.unshift({at:new Date().toLocaleString('pt-BR'),msg});db.logs=db.logs.slice(0,50);save();renderLogs()}
function renderLogs(){$('#logs').innerHTML=db.logs.map(l=>`<div class="log"><small>${esc(l.at)}</small><span>${esc(l.msg)}</span></div>`).join('')||'<div class="empty">Nenhuma execução ainda.</div>'}
$('#runAuto').onclick=()=>{log('Verificação manual executada. Em versão HTML pura, o navegador só processa arquivos enviados enquanto a página está aberta.');$('#autoResult').innerHTML='<div class="notice">Verificação concluída. Para buscar sozinho no site da Coelba com o computador desligado, é necessário backend/servidor.</div>'}

async function extractPdf(file){if(!window.pdfjsLib)throw new Error('Biblioteca PDF não carregou. Verifique sua internet.');const buf=await file.arrayBuffer();const pdf=await pdfjsLib.getDocument({data:buf}).promise;let text='';for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);const tc=await page.getTextContent();text+='\n'+tc.items.map(x=>x.str).join(' ')}return text}
function match(text,re){const m=text.match(re);return m?m[1].trim():''}
function parseNeoenergia(text){const clean=text.replace(/\s+/g,' ');
 const name=match(clean,/NOME DO CLIENTE:?\s*([A-ZÀ-Ú0-9 .'-]+?)\s+(?:CPF|CNPJ|ENDEREÇO)/i);
 const installation=match(clean,/C[ÓO]DIGO DA INSTALA[ÇC][ÃA]O\s*([0-9]+)/i);
 const code=match(clean,/C[ÓO]DIGO DO CLIENTE\s*([0-9]+)/i);
 const reference=match(clean,/REF:?M[ÊE]S\/ANO\s*([0-9]{2}\/20[0-9]{2})/i)||match(clean,/\b([0-9]{2}\/20[0-9]{2})\b/);
 const due=match(clean,/VENCIMENTO\s*([0-9]{2}\/[0-9]{2}\/20[0-9]{2})/i);
 const total=num(match(clean,/TOTAL A PAGAR R\$\s*([0-9.,]+)/i));
 let prev=0,curr=0;
 const meter=clean.match(/LEITURA\s+ANTERIOR\s+ATUAL.*?([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})\s+([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})\s+1,00000/i);
 if(meter){prev=num(meter[1]);curr=num(meter[2])} else {const m=clean.match(/Energia Ativa.*?([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})\s+([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/i);if(m){prev=num(m[1]);curr=num(m[2])}}
 const tusd=num(match(clean,/Consumo-TUSD\s+kWh\s+[0-9.,]+\s+([0-9.,]+)/i));
 const te=num(match(clean,/Consumo-TE\s+kWh\s+[0-9.,]+\s+([0-9.,]+)/i));
 return {name,installation,code,reference,due,total,prev,curr,tusd,te,text:clean}
}

let pending=null;
$('#pdf').onchange=e=>handleFile(e.target.files[0]);
['dragenter','dragover'].forEach(ev=>$('#drop').addEventListener(ev,e=>{e.preventDefault();$('#drop').classList.add('hover')}));
['dragleave','drop'].forEach(ev=>$('#drop').addEventListener(ev,e=>{e.preventDefault();$('#drop').classList.remove('hover')}));
$('#drop').addEventListener('drop',e=>handleFile(e.dataTransfer.files[0]));
async function handleFile(file){if(!file)return;if(file.type!=='application/pdf'){toast('Envie um PDF');return}$('#uploadProgress').classList.remove('hidden');$('#uploadProgress div').style.width='35%';$('#preview').innerHTML='<div class="empty">Lendo o PDF...</div>';try{const text=await extractPdf(file);$('#uploadProgress div').style.width='75%';const p=parseNeoenergia(text);let client=db.clients.find(c=>(p.installation&&c.installation===p.installation)||(p.code&&c.code===p.code));if(!client&&db.settings.autoClients&&p.name){client={id:uid(),name:p.name,installation:p.installation,code:p.code,phone:'',email:'',discount:db.settings.defaultDiscount,share:db.settings.defaultShare||50,unit:'',address:''};db.clients.push(client);save();log('Cliente criado automaticamente: '+p.name)}pending={...p,fileName:file.name,client};renderPreview();$('#uploadProgress div').style.width='100%';setTimeout(()=>$('#uploadProgress').classList.add('hidden'),500)}catch(err){$('#preview').innerHTML=`<div class="notice danger">Não consegui ler este PDF: ${esc(err.message)}</div>`;$('#uploadProgress').classList.add('hidden')}}
function renderPreview(){const p=pending;if(!p)return;const discount=p.client?.discount!==''&&p.client?.discount!=null?p.client.discount:db.settings.defaultDiscount;const share=p.client?.share??db.settings.defaultShare??50;const c=calc({prev:p.prev,curr:p.curr,tusd:p.tusd,te:p.te,bill:p.total,discount,share});$('#preview').innerHTML=`<div class="preview-grid"><div><small>Cliente</small><b>${esc(p.name||'Não identificado')}</b></div><div><small>Instalação</small><b>${esc(p.installation||'-')}</b></div><div><small>Referência</small><b>${esc(p.reference||'-')}</b></div><div><small>Vencimento</small><b>${esc(p.due||'-')}</b></div><div><small>Leitura anterior</small><b>${p.prev||'-'}</b></div><div><small>Leitura atual</small><b>${p.curr||'-'}</b></div><div><small>TUSD</small><b>${p.tusd||'-'}</b></div><div><small>TE</small><b>${p.te||'-'}</b></div><div><small>Conta Coelba</small><b>${money(p.total)}</b></div><div><small>Consumo calculado</small><b>${c.consumption.toFixed(2)} kWh</b></div></div><button class="btn primary full" onclick="openReviewFromPending()">Revisar e gerar cobrança</button><small class="muted">Confira os campos antes de confirmar, pois PDFs podem variar de layout.</small>`}
function openReviewFromPending(){const p=pending;if(!p)return;$('#rid').value='';$('#rprev').value=p.prev;$('#rcurr').value=p.curr;$('#rtusd').value=p.tusd;$('#rte').value=p.te;$('#rbill').value=p.total;$('#rdisc').value=p.client?.discount!==''&&p.client?.discount!=null?p.client.discount:db.settings.defaultDiscount;$('#rshare').value=p.client?.share??db.settings.defaultShare??50;$('#reviewModal').classList.add('open');updateLive()}
function closeReview(){$('#reviewModal').classList.remove('open')}
['rprev','rcurr','rtusd','rte','rbill','rdisc','rshare'].forEach(id=>$('#'+id).oninput=updateLive);
function updateLive(){const c=calc({prev:$('#rprev').value,curr:$('#rcurr').value,tusd:$('#rtusd').value,te:$('#rte').value,bill:$('#rbill').value,discount:$('#rdisc').value,share:$('#rshare').value});$('#liveCalc').innerHTML=`<div><small>Consumo</small><b>${c.consumption.toFixed(2)} kWh</b></div><div><small>kWh (TUSD + TE)</small><b>${money(c.kwh)}</b></div><div><small>Energia antes desconto</small><b>${money(c.gross)}</b></div><div><small>Desconto</small><b>- ${money(c.discount)}</b></div><div><small>Parcela da conta</small><b>+ ${money(c.share)}</b></div><div class="total"><small>VALOR FINAL</small><strong>${money(c.final)}</strong></div>`}
$('#reviewForm').onsubmit=e=>{e.preventDefault();if(!pending)return;let client=pending.client;if(!client){client=db.clients.find(c=>c.installation===pending.installation||c.code===pending.code);if(!client){client={id:uid(),name:pending.name||'Cliente sem nome',installation:pending.installation,code:pending.code,phone:'',email:'',discount:$('#rdisc').value,share:Number($('#rshare').value),unit:'',address:''};db.clients.push(client)}}const data={prev:Number($('#rprev').value),curr:Number($('#rcurr').value),tusd:Number($('#rtusd').value),te:Number($('#rte').value),bill:Number($('#rbill').value),discount:Number($('#rdisc').value),share:Number($('#rshare').value)};const c=calc(data);const duplicate=db.invoices.some(i=>i.clientId===client.id&&i.reference===pending.reference);if(duplicate&&!confirm('Já existe uma fatura deste cliente para esta referência. Salvar mesmo assim?'))return;db.invoices.push({id:uid(),clientId:client.id,clientName:client.name,reference:pending.reference,due:pending.due,source:'PDF',fileName:pending.fileName,status:'pending',...data,...c,createdAt:new Date().toISOString()});save();log(`Fatura ${pending.reference||''} processada para ${client.name}: ${money(c.final)}`);closeReview();pending=null;$('#pdf').value='';$('#preview').innerHTML='<div class="empty">Fatura salva com sucesso.</div>';renderAll();go('dashboard');toast('Cobrança gerada')}



let currentInvoiceId=null;
function fmtDateBR(v){if(!v)return '-';if(/^\d{2}\/\d{2}\/\d{4}$/.test(v))return v;const d=new Date(v);return Number.isNaN(d.getTime())?v:d.toLocaleDateString('pt-BR')}
function openInvoice(id){
  const i=db.invoices.find(x=>x.id===id); if(!i)return;
  currentInvoiceId=id;
  const c=db.clients.find(x=>x.id===i.clientId)||{};
  const totalBeforeDiscount=Number(i.gross||0)+Number(i.share||0);
  const economy=Math.max(0,totalBeforeDiscount-Number(i.final||0));
  const shareLabel=`${Number(i.share===undefined?50:(i.bill?((i.share/i.bill)*100):50)).toLocaleString('pt-BR',{maximumFractionDigits:2})}% DA CONTA`;
  $('#invoicePaper').innerHTML=`
  <section class="mnt-invoice">
    <div class="mnt-head">
      <div class="mnt-brand"><div class="mnt-bolt">⚡</div><div><strong>MNT<br>ENERGY</strong></div></div>
      <div class="mnt-title"><small>Aluguel de<br>Placas Solares</small><span>Relatório de <b>ECONOMIA</b></span></div>
      <div class="mnt-discount"><small>Desconto aprovado e aplicado:</small><b>${Number(i.discount||0).toLocaleString('pt-BR',{maximumFractionDigits:2})}% DE DESCONTO</b></div>
    </div>
    <div class="mnt-rule"></div>
    <div class="mnt-customer">
      <div><small>Nome do Cliente:</small><b>${esc(i.clientName||'Cliente')}</b><small>CPF/CNPJ:</small><span>${esc(c.document||'Não informado')}</span><small>Endereço:</small><span>${esc(c.address||'Não informado')}</span></div>
      <div class="mnt-dates"><small>VENCIMENTO</small><b>${esc(fmtDateBR(i.due))}</b><small>REF: MÊS/ANO</small><strong>${esc(i.reference||'-')}</strong></div>
    </div>

    <div class="mnt-main">
      <div class="mnt-left">
        <h4>CONSUMO TOTAL</h4>
        <div class="mnt-kwh"><b>KWH</b><strong>${Math.round(Number(i.consumption||0)).toLocaleString('pt-BR')}</strong></div>
        <div class="mnt-breakdown">
          <div><small>VALOR DO CONSUMO</small><b>${money(i.gross)}</b></div>
          <div><small>${shareLabel}</small><b>${money(i.share)}</b></div>
        </div>
        <div class="mnt-total-before"><small>VALOR TOTAL SEM DESCONTO</small><b>${money(totalBeforeDiscount)}</b></div>
        <div class="mnt-alert">ALERTA DE<br>ECONOMIA</div>
      </div>
      <div class="mnt-right">
        <h4>VALOR À PAGAR</h4>
        <div class="mnt-pay"><div><span>R$</span><strong>${Number(i.final||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div><b>COM DESCONTO!</b></div>
        <div class="mnt-saving"><small>ESSE MÊS SUA ECONOMIA FOI DE:</small><strong>${money(economy)}</strong></div>
      </div>
    </div>
    <div class="mnt-rule"></div>
    <div class="mnt-footer">
      <div><h3>PAGUE VIA PIX</h3><b>CHAVE TELEFONE:</b><strong>75 98198-6136</strong><small>OU ESCANEIE O QRCODE PIX AO LADO:</small></div>
      <div class="mnt-qr">QR<br>CODE</div>
      <div><b>Agradecemos por escolher economizar com a MNT ENERGY!</b><small>Nossa parceria é essencial!</small><hr><small>Está com dúvidas?<br>Entre em contato com nosso suporte.</small></div>
    </div>
    <p class="mnt-note">Relatório gerado automaticamente pelo sistema MNT Energy • Referência ${esc(i.reference||'-')}</p>
  </section>`;
  $('#invoiceModal').classList.add('open');
}
function closeInvoice(){$('#invoiceModal').classList.remove('open');currentInvoiceId=null}
async function downloadCurrentInvoice(){
  if(!currentInvoiceId)return;
  const paper=$('#invoicePaper .mnt-invoice');
  if(!paper||!window.html2canvas||!window.jspdf){toast('Biblioteca de PDF não carregada');return}
  toast('Gerando PDF...');
  const canvas=await html2canvas(paper,{scale:2,backgroundColor:'#ffffff',useCORS:true});
  const img=canvas.toDataURL('image/png');
  const {jsPDF}=window.jspdf;
  const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
  const pageW=210,pageH=297; const ratio=Math.min(pageW/canvas.width,pageH/canvas.height); const w=canvas.width*ratio,h=canvas.height*ratio;
  pdf.addImage(img,'PNG',(pageW-w)/2,0,w,h);
  const inv=db.invoices.find(x=>x.id===currentInvoiceId);
  const safe=(inv?.clientName||'cliente').replace(/[^a-z0-9áàâãéèêíïóôõöúçñ _-]/gi,'').replace(/\s+/g,'_');
  pdf.save(`fatura_${safe}_${(inv?.reference||'').replace('/','-')}.pdf`);
}

window.go=go;window.openClient=openClient;window.closeModal=closeModal;window.delClient=delClient;window.togglePaid=togglePaid;window.delInvoice=delInvoice;window.closeReview=closeReview;window.openReviewFromPending=openReviewFromPending;window.openInvoice=openInvoice;window.closeInvoice=closeInvoice;window.downloadCurrentInvoice=downloadCurrentInvoice;
renderAll();
