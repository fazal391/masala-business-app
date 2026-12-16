const KEY="masalaBusinessManager_v1";
const blank=()=>({products:[],purchases:[],sales:[],customerPayments:[],supplierPayments:[]});
let db=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||blank()}catch{return blank()}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));render()}
function money(n){return "Rs "+(Number(n)||0).toLocaleString("en-PK",{maximumFractionDigits:2})}
function num(v){return Number(v)||0}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(s){const t=document.getElementById("toast");t.textContent=s;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function today(){return new Date().toISOString().slice(0,10)}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.getElementById(b.dataset.tab).classList.add("active")}));
function stock(p){return num(p.opening)+db.purchases.filter(x=>x.productId===p.id).reduce((a,x)=>a+x.qty,0)-db.sales.filter(x=>x.productId===p.id).reduce((a,x)=>a+x.qty,0)}
function productName(id){return db.products.find(p=>p.id===id)?.name||"حذف شدہ مصنوعہ"}
function table(headers,rows){if(!rows.length)return '<p class="hint">ابھی کوئی ریکارڈ موجود نہیں۔</p>';return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`}
function balances(type){
 const names=new Set(type==="customer"?[...db.sales.map(x=>x.customer),...db.customerPayments.map(x=>x.name)]:[...db.purchases.map(x=>x.supplier),...db.supplierPayments.map(x=>x.name)]);
 return [...names].filter(Boolean).map(name=>{
  const due=type==="customer"?db.sales.filter(x=>x.customer===name).reduce((a,x)=>a+x.total-x.received,0)-db.customerPayments.filter(x=>x.name===name).reduce((a,x)=>a+x.amount,0):db.purchases.filter(x=>x.supplier===name).reduce((a,x)=>a+x.total-x.paid,0)-db.supplierPayments.filter(x=>x.name===name).reduce((a,x)=>a+x.amount,0);
  return `<tr><td>${esc(name)}</td><td>${money(Math.max(0,due))}</td></tr>`;
 });
}
function render(){
 const pCount=db.products.length, totalStock=db.products.reduce((a,p)=>a+stock(p),0), revenue=db.sales.reduce((a,x)=>a+x.total,0);
 const cogs=db.sales.reduce((a,x)=>a+x.qty*x.costAtSale,0), profit=revenue-cogs;
 const receivable=balances("customer").reduce((a,r)=>a+Number(r.match(/Rs ([\d,.]+)/)?.[1]?.replace(/,/g,"")||0),0);
 const payable=balances("supplier").reduce((a,r)=>a+Number(r.match(/Rs ([\d,.]+)/)?.[1]?.replace(/,/g,"")||0),0);
 document.getElementById("statProducts").textContent=pCount;
 document.getElementById("statStock").textContent=totalStock.toLocaleString("en-PK");
 document.getElementById("statSales").textContent=money(revenue);
 document.getElementById("statProfit").textContent=money(profit);
 document.getElementById("statReceivable").textContent=money(receivable);
 document.getElementById("statPayable").textContent=money(payable);
 const opts='<option value="">مصالحہ منتخب کریں</option>'+db.products.map(p=>`<option value="${p.id}">${esc(p.name)} — اسٹاک: ${stock(p)} ${esc(p.unit)}</option>`).join("");
 document.getElementById("purchaseProduct").innerHTML=opts;document.getElementById("saleProduct").innerHTML=opts;
 document.getElementById("productsTable").innerHTML=table(["نام","یونٹ","موجودہ اسٹاک","اوسط/ابتدائی لاگت"],db.products.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.unit)}</td><td>${stock(p)}</td><td>${money(p.cost)}</td></tr>`));
 document.getElementById("purchasesTable").innerHTML=table(["تاریخ","کمپنی","مصالحہ","مقدار","کل رقم","ادا","بقایا"],db.purchases.slice().reverse().map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.supplier)}</td><td>${esc(productName(x.productId))}</td><td>${x.qty}</td><td>${money(x.total)}</td><td>${money(x.paid)}</td><td>${money(x.total-x.paid)}</td></tr>`));
 document.getElementById("salesTable").innerHTML=table(["تاریخ","کسٹمر","مصالحہ","مقدار","کل رقم","وصول","بقایا"],db.sales.slice().reverse().map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.customer)}</td><td>${esc(productName(x.productId))}</td><td>${x.qty}</td><td>${money(x.total)}</td><td>${money(x.received)}</td><td>${money(x.total-x.received)}</td></tr>`));
 document.getElementById("customerBalances").innerHTML=table(["کسٹمر","بقایا رقم"],balances("customer"));
 document.getElementById("supplierBalances").innerHTML=table(["کمپنی / سپلائر","بقایا رقم"],balances("supplier"));
 const recent=[...db.purchases.map(x=>({date:x.date,kind:"خریداری",party:x.supplier,total:x.total})),...db.sales.map(x=>({date:x.date,kind:"فروخت",party:x.customer,total:x.total}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
 document.getElementById("recent").innerHTML=table(["تاریخ","قسم","نام","رقم"],recent.map(x=>`<tr><td>${esc(x.date)}</td><td>${x.kind}</td><td>${esc(x.party)}</td><td>${money(x.total)}</td></tr>`));
}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
document.getElementById("productForm").addEventListener("submit",e=>{e.preventDefault();const d=formData(e.target);db.products.push({id:crypto.randomUUID(),name:d.name.trim(),unit:d.unit.trim(),opening:num(d.opening),cost:num(d.cost)});e.target.reset();e.target.unit.value="کلو";e.target.opening.value=0;e.target.cost.value=0;save();toast("مصنوعات محفوظ ہوگئی")});
document.getElementById("purchaseForm").addEventListener("submit",e=>{e.preventDefault();const d=formData(e.target),p=db.products.find(x=>x.id===d.productId);if(!p)return toast("پہلے مصنوعات شامل کریں");const qty=num(d.qty),cost=num(d.cost),total=qty*cost,paid=num(d.paid);if(qty<=0||paid>total)return toast("مقدار یا ادا شدہ رقم درست درج کریں");db.purchases.push({id:crypto.randomUUID(),supplier:d.supplier.trim(),productId:p.id,qty,cost,total,paid,date:d.date});p.cost=cost;e.target.reset();e.target.date.value=today();save();toast("خریداری اور اسٹاک محفوظ ہوگئے")});
document.getElementById("saleForm").addEventListener("submit",e=>{e.preventDefault();const d=formData(e.target),p=db.products.find(x=>x.id===d.productId);if(!p)return toast("پہلے مصنوعات شامل کریں");const qty=num(d.qty),price=num(d.price),total=qty*price,received=num(d.received);if(qty<=0||qty>stock(p))return toast("اسٹاک ناکافی ہے");if(received>total)return toast("وصول شدہ رقم کل رقم سے زیادہ نہیں ہوسکتی");db.sales.push({id:crypto.randomUUID(),customer:d.customer.trim(),productId:p.id,qty,price,total,received,costAtSale:num(p.cost),date:d.date});e.target.reset();e.target.date.value=today();save();toast("فروخت محفوظ ہوگئی")});
document.getElementById("customerPaymentForm").addEventListener("submit",e=>{e.preventDefault();const d=formData(e.target);db.customerPayments.push({name:d.name.trim(),amount:num(d.amount),date:d.date});e.target.reset();e.target.date.value=today();save();toast("کسٹمر کی وصولی محفوظ ہوگئی")});
document.getElementById("supplierPaymentForm").addEventListener("submit",e=>{e.preventDefault();const d=formData(e.target);db.supplierPayments.push({name:d.name.trim(),amount:num(d.amount),date:d.date});e.target.reset();e.target.date.value=today();save();toast("کمپنی کی ادائیگی محفوظ ہوگئی")});
document.querySelectorAll('input[type="date"]').forEach(x=>x.value=today());
document.getElementById("exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="masala-business-backup.json";a.click();URL.revokeObjectURL(a.href)});
document.getElementById("importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(!data.products||!data.purchases||!data.sales)throw Error();if(confirm("موجودہ ڈیٹا بیک اپ سے تبدیل ہوجائے گا۔ جاری رکھیں؟")){db={...blank(),...data};save();toast("بیک اپ بحال ہوگیا")}}catch{toast("یہ درست بیک اپ فائل نہیں ہے")}e.target.value=""});
document.getElementById("resetBtn").addEventListener("click",()=>{if(confirm("کیا واقعی تمام کاروباری ڈیٹا ختم کرنا چاہتے ہیں؟ پہلے بیک اپ ضرور بنائیں۔")){db=blank();save();toast("تمام ڈیٹا ختم کردیا گیا")}});
render();
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
