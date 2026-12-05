const CATEGORIES = {
  expense: ["Food & groceries","Transport","Housing","Study materials","Health","Entertainment","Subscriptions","Personal care","Other"],
  income: ["Salary / part-time job","Scholarship","Family support","Freelance","Other income"]
};
const $ = id => document.getElementById(id);
const today = new Date();
const dateString = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const monthKey = d => d.slice(0,7);
const currentMonth = monthKey(dateString(today));
let data = {transactions:[],budgets:{},currency:"ARS"};
try { const saved=JSON.parse(localStorage.getItem("openstudent-budget")||"null"); if(saved) data={...data,...saved}; } catch {}
let transactionType = "expense", toastTimer;
const locale = {ARS:"es-AR",USD:"en-US",EUR:"de-DE",BRL:"pt-BR"};
const money = n => new Intl.NumberFormat(locale[data.currency],{style:"currency",currency:data.currency,maximumFractionDigits:2}).format(Number(n)||0);
const monthTitle = m => new Date(m+"-02T12:00:00").toLocaleDateString("en",{month:"long",year:"numeric"});
const monthTransactions = type => data.transactions.filter(t=>t.date.slice(0,7)===currentMonth&&(!type||t.type===type));
const total = list => list.reduce((s,t)=>s+Number(t.amount),0);
const safe = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function save(){localStorage.setItem("openstudent-budget",JSON.stringify(data));}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2200);}
function categories(type,selected){$("category").innerHTML=CATEGORIES[type].map(c=>`<option ${c===selected?"selected":""}>${c}</option>`).join("");}
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===name));document.querySelectorAll(".nav").forEach(v=>v.classList.toggle("active",v.dataset.view===name));$("page-title").textContent=({overview:"Your overview",transactions:"Transactions",budgets:"Monthly budgets"})[name];}
function transactionRow(t){return `<div class="transaction"><div class="symbol ${t.type}">${t.type==="income"?"↗":"↘"}</div><div><div class="tx-title">${safe(t.description)}</div><div class="tx-meta">${safe(t.category)} · ${new Date(t.date+"T12:00:00").toLocaleDateString()}</div></div><div class="tx-amount ${t.type}">${t.type==="income"?"+":"−"}${money(t.amount)}</div><button class="delete" data-delete="${t.id}" aria-label="Delete transaction">×</button></div>`;}
function spent(category){return total(monthTransactions("expense").filter(t=>t.category===category));}
function renderOverview(){
 const income=total(monthTransactions("income")),expenses=total(monthTransactions("expense"));
 const balance=total(data.transactions.filter(t=>t.type==="income"))-total(data.transactions.filter(t=>t.type==="expense"));
 $("balance").textContent=money(balance);$("income").textContent=money(income);$("expenses").textContent=money(expenses);$("savings").textContent=money(income-expenses);
 $("savings-note").textContent=income?`${((income-expenses)/income*100).toFixed(1)}% of income retained`:"Income minus expenses";
 $("month-label").textContent=monthTitle(currentMonth);
 const totals={};monthTransactions("expense").forEach(t=>totals[t.category]=(totals[t.category]||0)+Number(t.amount));
 const entries=Object.entries(totals).sort((a,b)=>b[1]-a[1]),max=entries[0]?.[1]||1;
 $("category-chart").className=entries.length?"":"empty";
 $("category-chart").innerHTML=entries.length?entries.map(([cat,value],i)=>`<div class="bar-row"><span>${safe(cat)}</span><div class="bar-track"><div class="bar-fill" style="width:${value/max*100}%;background:${["#7889ee","#36a987","#e6a064","#9b83d5","#5aa8bd"][i%5]}"></div></div><b class="bar-value">${money(value)}</b></div>`).join(""):"Add an expense to see your spending breakdown.";
 const budgetEntries=Object.entries(data.budgets);
 $("budget-preview").className=budgetEntries.length?"":"empty";
 $("budget-preview").innerHTML=budgetEntries.length?budgetEntries.slice(0,4).map(([cat,limit])=>{const used=spent(cat),pct=used/limit*100;return `<div class="budget-item"><div class="budget-top"><span>${safe(cat)}</span><span>${money(used)} / ${money(limit)}</span></div><div class="track"><div class="fill ${pct>100?"over":""}" style="width:${Math.min(pct,100)}%"></div></div></div>`}).join(""):"Set a monthly budget to track your goals.";
 const recent=[...data.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
 $("recent-list").className=recent.length?"":"empty";$("recent-list").innerHTML=recent.length?recent.map(transactionRow).join(""):"No transactions yet. Add your first one to get started.";
}
function renderTransactions(){
 const q=$("search").value.toLowerCase(),type=$("type-filter").value;
 const list=[...data.transactions].filter(t=>(type==="all"||t.type===type)&&(`${t.description} ${t.category} ${t.notes||""}`).toLowerCase().includes(q)).sort((a,b)=>b.date.localeCompare(a.date));
 $("all-list").className=list.length?"":"empty";$("all-list").innerHTML=list.length?list.map(transactionRow).join(""):"No transactions match your search.";
}
function renderBudgets(){
 const entries=Object.entries(data.budgets),expenses=total(monthTransactions("expense")),limits=total(entries.map(([,v])=>({amount:v})));
 $("budget-summary").innerHTML=[["Total budget",money(limits)],["Spent this month",money(expenses)],["Remaining",money(limits-expenses)]].map(([label,value])=>`<div class="summary"><span>${label}</span><strong>${value}</strong></div>`).join("");
 $("budget-list").className=entries.length?"budget-grid":"budget-grid empty";
 $("budget-list").innerHTML=entries.length?entries.map(([cat,limit])=>{const used=spent(cat),pct=used/limit*100;return `<article class="budget-card"><div class="budget-card-head"><strong>${safe(cat)}</strong><button data-remove-budget="${safe(cat)}">Remove</button></div><div class="budget-top"><span>${money(used)} spent</span><span>${money(limit)} limit</span></div><div class="track"><div class="fill ${pct>100?"over":""}" style="width:${Math.min(pct,100)}%"></div></div><div class="budget-bottom"><span>${pct>100?"Over budget":money(Math.max(0,limit-used))+" left"}</span><span>${pct.toFixed(0)}%</span></div></article>`}).join(""):"No budgets yet. Set a limit for a category.";
}
function render(){renderOverview();renderTransactions();renderBudgets();}
function openTransaction(){ $("transaction-form").reset();$("date").value=dateString(today);transactionType="expense";document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("selected",b.dataset.type==="expense"));categories("expense");$("transaction-modal").showModal();}
function openBudget(){ $("budget-category").innerHTML=CATEGORIES.expense.map(c=>`<option>${c}</option>`).join("");$("budget-limit").value="";$("budget-modal").showModal();}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("add-btn").onclick=$("add-btn-2").onclick=openTransaction;$("budget-btn").onclick=openBudget;
$("currency").value=data.currency;$("currency").addEventListener("change",e=>{data.currency=e.target.value;save();render();});
document.querySelectorAll("[data-type]").forEach(b=>b.addEventListener("click",()=>{transactionType=b.dataset.type;document.querySelectorAll("[data-type]").forEach(x=>x.classList.toggle("selected",x===b));categories(transactionType);}));
$("transaction-form").addEventListener("submit",e=>{e.preventDefault();const amount=Number($("amount").value);if(!amount||amount<=0)return;data.transactions.push({id:crypto.randomUUID(),type:transactionType,description:$("description").value.trim(),amount,date:$("date").value,category:$("category").value,notes:$("notes").value.trim()});save();$("transaction-modal").close();render();toast("Transaction saved");});
$("budget-form").addEventListener("submit",e=>{e.preventDefault();const amount=Number($("budget-limit").value);if(!amount||amount<=0)return;data.budgets[$("budget-category").value]=amount;save();$("budget-modal").close();render();toast("Budget saved");});
$("search").addEventListener("input",renderTransactions);$("type-filter").addEventListener("change",renderTransactions);
document.addEventListener("click",e=>{const del=e.target.closest("[data-delete]");if(del){data.transactions=data.transactions.filter(t=>t.id!==del.dataset.delete);save();render();toast("Transaction deleted");}const remove=e.target.closest("[data-remove-budget]");if(remove){delete data.budgets[remove.dataset.removeBudget];save();render();toast("Budget removed");}});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
render();
