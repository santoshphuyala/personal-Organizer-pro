
// app.js - merged functionality for Personal Organizer Pro (PWA-ready)
// Simple state management + import/export + PDF autoTable integration
const STATE_KEY = 'pog_v2_state_v1';
let state = { income: [], spending: [], todos: [], shopping: [], settings: { currency: 'USD', pin: null, pinEnabled: false } };

function loadState(){ try{ const raw = localStorage.getItem(STATE_KEY); if(raw) state = JSON.parse(raw); } catch(e){ console.error(e); } }
function saveState(){ localStorage.setItem(STATE_KEY, JSON.stringify(state)); renderAll(); }

// Basic adds (wired to quick add buttons)
function quickAddIncome(){ const amt = parseFloat(document.getElementById('quickIncomeAmount').value); const src = document.getElementById('quickIncomeSource').value; const cat = document.getElementById('quickIncomeCategory').value; if(!amt || isNaN(amt)){ alert('Enter valid amount'); return; } state.income.push({id:Date.now(), date:new Date().toISOString(), amount:amt, source:src||'Unknown', category:cat||'Other'}); document.getElementById('quickIncomeAmount').value=''; saveState(); }
function quickAddExpense(){ const amt = parseFloat(document.getElementById('quickAmount').value); const cat = document.getElementById('quickCategory').value; if(!amt || isNaN(amt)){ alert('Enter valid amount'); return; } state.spending.push({id:Date.now(), date:new Date().toISOString(), amount:amt, description:'', category:cat||'Other'}); document.getElementById('quickAmount').value=''; saveState(); }
function quickAddTask(){ const t = document.getElementById('quickTaskTitle').value; const p = document.getElementById('quickTaskPriority').value; if(!t){ alert('Enter task title'); return; } state.todos.push({id:Date.now(), title:t, priority:p, completed:false}); document.getElementById('quickTaskTitle').value=''; saveState(); }
function quickAddShoppingItem(){ const n = document.getElementById('quickItemName').value; const q = parseInt(document.getElementById('quickItemQuantity').value)||1; if(!n){ alert('Enter item name'); return; } state.shopping.push({id:Date.now(), name:n, qty:q, status:'pending'}); document.getElementById('quickItemName').value=''; saveState(); }

// Render functions
function renderAll(){ try{
  // Income
  const incBody = document.getElementById('incomeTableBody'); if(incBody){ incBody.innerHTML=''; state.income.slice().reverse().forEach(i=>{ const tr=document.createElement('tr'); tr.innerHTML = `<td><input type="checkbox" class="select-checkbox"></td><td>${new Date(i.date).toLocaleString()}</td><td>${escapeHtml(i.source)}</td><td>${escapeHtml(i.category)}</td><td>${formatCurrency(i.amount)}</td><td></td><td><button onclick="removeIncome(${i.id})" class="btn btn-danger btn-sm">Delete</button></td>`; incBody.appendChild(tr); }); }
  // Spending
  const spBody = document.getElementById('spendingTableBody'); if(spBody){ spBody.innerHTML=''; state.spending.slice().reverse().forEach(s=>{ const tr=document.createElement('tr'); tr.innerHTML = `<td><input type="checkbox" class="select-checkbox"></td><td>${new Date(s.date).toLocaleString()}</td><td>${escapeHtml(s.description||'')}</td><td>${escapeHtml(s.category||'')}</td><td>${formatCurrency(s.amount)}</td><td>${escapeHtml(s.payment||'')}</td><td></td><td><button onclick="removeSpending(${s.id})" class="btn btn-danger btn-sm">Delete</button></td>`; spBody.appendChild(tr); }); }
  // Todos
  const tdBody = document.getElementById('todoTableBody'); if(tdBody){ tdBody.innerHTML=''; state.todos.slice().reverse().forEach(t=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td><input type="checkbox" ${t.completed?'checked':''} onchange="toggleTodo(${t.id})"></td><td>${escapeHtml(t.title)}</td><td>${escapeHtml(t.category||'')}</td><td>${escapeHtml(t.priority||'')}</td><td>${t.dueDate||''}</td><td>${t.reminder||''}</td><td></td><td><button onclick="removeTodo(${t.id})" class="btn btn-danger btn-sm">Delete</button></td>`; tdBody.appendChild(tr); }); }
  // Shopping
  const shBody = document.getElementById('shoppingTableBody'); if(shBody){ shBody.innerHTML=''; state.shopping.slice().reverse().forEach(s=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td><input type="checkbox" class="select-checkbox"></td><td>${escapeHtml(s.status||'')}</td><td>${escapeHtml(s.name)}</td><td>${s.qty}</td><td>${escapeHtml(s.category||'')}</td><td>${s.price||''}</td><td>${s.reminder||''}</td><td><button onclick="removeShopping(${s.id})" class="btn btn-danger btn-sm">Delete</button></td>`; shBody.appendChild(tr); }); }
  // Stats
  const totalInc = state.income.reduce((a,b)=>a+(b.amount||0),0); const totalSpend = state.spending.reduce((a,b)=>a+(b.amount||0),0);
  const elInc = document.getElementById('totalIncome'); if(elInc) elInc.innerText = formatCurrency(totalInc);
  const elSpend = document.getElementById('totalSpending'); if(elSpend) elSpend.innerText = formatCurrency(totalSpend);
  const elNet = document.getElementById('netBalance'); if(elNet) elNet.innerText = formatCurrency(totalInc - totalSpend);
  renderCharts(totalInc, totalSpend);
} catch(err){ console.error('renderAll', err); } }

function removeIncome(id){ state.income = state.income.filter(i=>i.id!==id); saveState(); }
function removeSpending(id){ state.spending = state.spending.filter(s=>s.id!==id); saveState(); }
function removeTodo(id){ state.todos = state.todos.filter(t=>t.id!==id); saveState(); }
function removeShopping(id){ state.shopping = state.shopping.filter(s=>s.id!==id); saveState(); }
function toggleTodo(id){ const t = state.todos.find(x=>x.id===id); if(t){ t.completed = !t.completed; saveState(); } }

// Charts
let _chart1=null;
function renderCharts(totalInc, totalSpend){ const ctx = document.getElementById('incomeExpenseChart'); if(!ctx) return; if(_chart1) _chart1.destroy(); _chart1 = new Chart(ctx, { type:'doughnut', data:{ labels:['Income','Spending'], datasets:[{ data:[totalInc, totalSpend], backgroundColor:['#10b981','#ef4444'] }] }, options:{ plugins:{ legend:{ position:'bottom' } } } }); }

// Backup & Restore
function backupData(){ const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json'}); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='pog_backup_'+(new Date()).toISOString().slice(0,19)+'.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
function restoreData(evt){ const file = evt && evt.target && evt.target.files && evt.target.files[0]; if(!file) return; const reader=new FileReader(); reader.onload=e=>{ try{ state = JSON.parse(e.target.result); saveState(); alert('Restore complete'); } catch(err){ alert('Invalid backup file'); } }; reader.readAsText(file); }

// CSV import/export functions
function bulkImportCSV(target){ const input = event.target; const file = input.files && input.files[0]; if(!file) return alert('No file'); const reader=new FileReader(); reader.onload=e=>{ const rows = parseCSV(e.target.result); const headers = rows[0].map(h=>h.toLowerCase().trim()); for(let i=1;i<rows.length;i++){ const r=rows[i]; if(!r||r.length===0) continue; const obj={}; headers.forEach((h,idx)=> obj[h]=r[idx]); if(target==='income') state.income.push({id:Date.now()+i,date: obj.date||new Date().toISOString(), amount:parseFloat(obj.amount||0), source:obj.source||'', category:obj.category||''}); if(target==='spending') state.spending.push({id:Date.now()+i,date: obj.date||new Date().toISOString(), amount:parseFloat(obj.amount||0), description:obj.description||'', category:obj.category||''}); if(target==='todo') state.todos.push({id:Date.now()+i,title:obj.title||obj.task||'Imported', priority:obj.priority||'low', completed:(obj.completed==='true')}); if(target==='shopping') state.shopping.push({id:Date.now()+i,name:obj.name||obj.item||'Imported', qty:parseInt(obj.qty||obj.quantity||1)||1}); } saveState(); alert('Imported '+(rows.length-1)+' rows to '+target); }; reader.readAsText(file); }
function parseCSV(text){ const lines = text.split(/\r?\n/).filter(l=>l.trim()!=='' ); return lines.map(l=>{ const cells=[]; let cur='', inQ=false; for(let i=0;i<l.length;i++){ const ch=l[i]; if(ch==='\"'){ inQ=!inQ; continue;} if(ch===',' && !inQ){ cells.push(cur); cur=''; continue;} cur+=ch;} cells.push(cur); return cells.map(c=>c.trim()); }); }
function exportToCSV(target){ let rows=[]; if(target==='income'){ rows.push(['date','source','category','amount']); state.income.forEach(i=> rows.push([i.date,i.source,i.category,i.amount])); } else if(target==='spending'){ rows.push(['date','description','category','amount']); state.spending.forEach(s=> rows.push([s.date,s.description,s.category,s.amount])); } else if(target==='todo'){ rows.push(['title','priority','completed']); state.todos.forEach(t=> rows.push([t.title,t.priority,t.completed])); } else if(target==='shopping'){ rows.push(['name','qty']); state.shopping.forEach(s=> rows.push([s.name,s.qty])); } const csv = rows.map(r=> r.map(cell=>`"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n'); const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='pog_'+target+'_'+(new Date()).toISOString().slice(0,19)+'.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }

// Excel export
function exportToExcel(target){ try{ const wb = XLSX.utils.book_new(); if(target==='all' || target==='income'){ const data = state.income.map(i=>({date:i.date,source:i.source,category:i.category,amount:i.amount})); const ws = XLSX.utils.json_to_sheet(data); XLSX.utils.book_append_sheet(wb, ws, 'Income'); } if(target==='all' || target==='spending'){ const data = state.spending.map(s=>({date:s.date,description:s.description,category:s.category,amount:s.amount})); const ws = XLSX.utils.json_to_sheet(data); XLSX.utils.book_append_sheet(wb, ws, 'Spending'); } if(target==='all' || target==='todo'){ const data = state.todos.map(t=>({title:t.title,priority:t.priority,completed:t.completed})); const ws = XLSX.utils.json_to_sheet(data); XLSX.utils.book_append_sheet(wb, ws, 'Todos'); } if(target==='all' || target==='shopping'){ const data = state.shopping.map(s=>({name:s.name,qty:s.qty})); const ws = XLSX.utils.json_to_sheet(data); XLSX.utils.book_append_sheet(wb, ws, 'Shopping'); } const wbout = XLSX.write(wb,{bookType:'xlsx', type:'array'}); const blob = new Blob([wbout], {type:'application/octet-stream'}); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='pog_export_'+(new Date()).toISOString().slice(0,19)+'.xlsx'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }catch(err){ console.error(err); alert('Excel export failed: '+err.message); } }

// PDF export using jsPDF + autotable
function exportToPDF(target){ try{ const { jsPDF } = window.jspdf; const doc = new jsPDF('p','pt','a4'); doc.setFontSize(14); doc.text('Personal Organizer Pro - Export: '+target, 40, 40); let columns=[], data=[]; if(target==='income'){ columns=['Date','Source','Category','Amount']; data = state.income.map(i=>[new Date(i.date).toLocaleString(), i.source, i.category, formatCurrency(i.amount)]); } else if(target==='spending'){ columns=['Date','Description','Category','Amount']; data = state.spending.map(s=>[new Date(s.date).toLocaleString(), s.description, s.category, formatCurrency(s.amount)]); } else if(target==='todo'){ columns=['Done','Title','Priority']; data = state.todos.map(t=>[t.completed? 'Yes':'No', t.title, t.priority]); } else if(target==='shopping'){ columns=['Item','Qty','Status']; data = state.shopping.map(s=>[s.name, s.qty, s.status||'']); } else { alert('Unsupported PDF target'); return; } doc.autoTable({ head:[columns], body:data, startY:70, styles:{ fontSize:10 }, headStyles:{ fillColor:[43,155,218] }, theme:'striped' }); doc.save('pog_'+target+'_'+(new Date()).toISOString().slice(0,19)+'.pdf'); }catch(err){ console.error(err); alert('PDF export failed: '+err.message); } }

// PIN & settings
function togglePinLock(){ const cb = document.getElementById('enablePinLock'); const el = document.getElementById('pinSetupSection'); if(cb && el) el.style.display = cb.checked ? 'block' : 'none'; state.settings.pinEnabled = !!(cb && cb.checked); saveState(); }
function setNewPin(){ const p = document.getElementById('newPin').value; if(!/^[0-9]{4}$/.test(p)) return alert('PIN must be 4 digits'); state.settings.pin = p; state.settings.pinEnabled = true; document.getElementById('enablePinLock').checked = true; saveState(); alert('PIN saved'); }
function lockApp(){ if(state.settings.pinEnabled && state.settings.pin){ document.getElementById('lockScreen').classList.add('active'); document.getElementById('pinEntry').value=''; } else alert('Enable PIN in settings first'); }
function unlockApp(){ const v = document.getElementById('pinEntry').value; if(v === state.settings.pin){ document.getElementById('lockScreen').classList.remove('active'); } else document.getElementById('lockMessage').innerText = 'Incorrect PIN'; }
function changePin(){ const p = prompt('Enter new 4-digit PIN'); if(p && /^[0-9]{4}$/.test(p)){ state.settings.pin = p; saveState(); alert('PIN changed'); } else alert('Invalid PIN'); }

// utils
function formatCurrency(v){ const sym = document.getElementById('currencySymbol')?.value || '$'; return sym + Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}); }
function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// service worker registration
if('serviceWorker' in navigator){ window.addEventListener('load', ()=>{ navigator.serviceWorker.register('service-worker.js').then(()=>console.log('SW registered')).catch(e=>console.warn(e)); }); }

// init
loadState(); renderAll();
window.saveState = saveState;
