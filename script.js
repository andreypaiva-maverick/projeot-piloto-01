import { db, timestamp } from './firebase-config.js';
import { collection, addDoc, updateDoc, query, orderBy, onSnapshot, doc, getDocs } from "https://www.gstatic.com/firebasejs/10.6.1/firebase-firestore.js";

// ===== VARIÁVEIS =====
const el = id => document.getElementById(id);
let selectedType = '';
let currentClient = null;

// ===== LOGIN =====
function clearHighlights() { ['btn-recep','btn-cad','btn-admin'].forEach(id=>el(id).classList.remove('operator-selected')); }
el('btn-recep').onclick = () => { selectedType='Recepcionista'; el('room').classList.add('d-none'); el('table').classList.add('d-none'); el('admin-pass').classList.add('d-none'); clearHighlights(); el('btn-recep').classList.add('operator-selected'); };
el('btn-cad').onclick = () => { selectedType='Cadastrador'; el('room').classList.remove('d-none'); el('table').classList.remove('d-none'); el('admin-pass').classList.add('d-none'); clearHighlights(); el('btn-cad').classList.add('operator-selected'); };
el('btn-admin').onclick = () => { selectedType='Administrador'; el('room').classList.add('d-none'); el('table').classList.add('d-none'); el('admin-pass').classList.remove('d-none'); clearHighlights(); el('btn-admin').classList.add('operator-selected'); };
el('btn-login').onclick = () => { if(!selectedType){ alert('Selecione um tipo de operador'); return; } if(selectedType==='Administrador' && el('admin-pass').value.trim()!=='486914'){ alert('Senha incorreta'); return; } postLogin(); };
function postLogin(){
  el('operator-type-display').textContent = selectedType + (selectedType==='Cadastrador' ? ` (Sala ${el('room').value} — Mesa ${el('table').value})` : '');
  el('btn-login').textContent='SAIR';
  updateViewsAccess();
}
function updateViewsAccess(){
  el('view-client').style.display='none';
  el('view-panel').style.display='none';
  el('view-dashboard').style.display='none';
  if(selectedType==='Recepcionista'){ el('view-client').style.display='block'; el('view-panel').style.display='block'; }
  if(selectedType==='Cadastrador'){ el('view-dashboard').style.display='block'; el('view-panel').style.display='block'; }
  if(selectedType==='Administrador'){ el('view-client').style.display='block'; el('view-panel').style.display='block'; el('view-dashboard').style.display='block'; }
}

// ===== TICKETS =====
const ticketsCol = collection(db,'tickets');
el('btn-get-ticket').onclick = async ()=>{
  const name = el('client-name-input').value.trim();
  const type = el('ticket-type').value;
  const ticket = { type, name:name||'', status:'waiting', room: el('room')?.value||'', table: el('table')?.value||'', ts: timestamp() };
  const docRef = await addDoc(ticketsCol,ticket);
  currentClient = {...ticket,id:docRef.id};

  // QR code
  const link = `${location.origin}${location.pathname}?ticket=${docRef.id}`;
  el('client-ticket').style.display='block';
  el('client-code').textContent = docRef.id;
  el('client-name-display').textContent = ticket.name;
  el('qrcode').innerHTML='';
  new QRCode(el('qrcode'),{text:link,width:128,height:128});
  el('btn-share-wa').onclick = ()=>{ window.open(`https://wa.me/?text=${encodeURIComponent(`Minha senha é ${docRef.id} — ${ticket.name}: ${link}`)}`,'_blank'); };
  el('btn-copy-link').onclick = ()=>{ navigator.clipboard.writeText(link).then(()=>alert('Link copiado!')); };
};

// ===== REALTIME SNAPSHOT =====
onSnapshot(query(ticketsCol, orderBy('ts')), (snapshot)=>{
  const queues = {G:[],P:[],S:[]};
  const history = [];
  let current = null;
  snapshot.docs.forEach(docSnap=>{
    const t = {id:docSnap.id,...docSnap.data()};
    if(t.status==='waiting') queues[t.type]?.push(t);
    if(t.status==='called') current = t;
    if(t.status==='done') history.push(t);
  });
  ['G','P','S'].forEach(tp=>{
    const ul = el('queue-'+tp); ul.innerHTML=''; queues[tp].forEach(t=>{ const li = document.createElement('li'); li.className='list-group-item'; li.textContent = t.id; ul.appendChild(li); });
  });
  if(current){
    el('panel-current').textContent = current.id;
    el('panel-name').textContent = current.name;
    el('panel-room-table').textContent = current.room?`Sala ${current.room} — Mesa ${current.table}`:'';
    el('dashboard-current').textContent = current.id;
    el('dashboard-room-table').textContent = current.room?`Sala ${current.room} — Mesa ${current.table}`:'';
  } else {
    el('panel-current').textContent = '—'; el('panel-name').textContent = ''; el('panel-room-table').textContent = '';
    el('dashboard-current').textContent = '—'; el('dashboard-room-table').textContent = '';
  }
  const hEl = el('dashboard-history'); hEl.innerHTML=''; history.slice(-10).forEach(t=>{ const li = document.createElement('li'); li.className='list-group-item small'; li.textContent = `${t.id} — ${t.name}`; hEl.appendChild(li); });
  el('panel-history').innerHTML = history.slice(-5).map(t=>`${t.id} (${t.name})`).join(' • ');
});

// ===== BOTÕES DASHBOARD =====
el('btn-next').onclick = async ()=>{
  const q = await getDocs(query(ticketsCol, orderBy('ts')));
  let next = q.docs.find(d=>d.data().status==='waiting' && (d.data().type==='G'||d.data().type==='P'));
  if(next) await updateDoc(doc(ticketsCol,next.id), {status:'called', room: el('room')?.value||'', table: el('table')?.value||''});
  else alert('Filas G/P vazias');
};
el('btn-sibec').onclick = async ()=>{
  const q = await getDocs(query(ticketsCol, orderBy('ts')));
  let next = q.docs.find(d=>d.data().status==='waiting' && d.data().type==='S');
  if(next) await updateDoc(doc(ticketsCol,next.id), {status:'called', room: el('room')?.value||'', table: el('table')?.value||''});
  else alert('Fila SIBEC vazia');
};
el('btn-recall').onclick = async ()=>{ if(currentClient) await updateDoc(doc(ticketsCol,currentClient.id), {recalled:true}); };
el('btn-complete').onclick = async ()=>{ if(currentClient) await updateDoc(doc(ticketsCol,currentClient.id), {status:'done'}); };
