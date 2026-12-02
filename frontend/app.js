(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const rupiah = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
  const shortDate = value => { const d=new Date(value+"T00:00:00"); return d.toLocaleDateString("id-ID",{day:"numeric",month:"short"}); };
  const initialTransactions = [
    {id:1,date:"2026-10-02",kind:"Pemasukan",category:"Penjualan",description:"Penjualan tunai",amount:3000000},
    {id:2,date:"2026-10-05",kind:"Pengeluaran",category:"Gaji",description:"Gaji pekerja",amount:800000},
    {id:3,date:"2026-10-10",kind:"Pengeluaran",category:"Perlengkapan",description:"Pembelian Perlengkapan",amount:1200000},
    {id:4,date:"2026-10-15",kind:"Pemasukan",category:"Penjualan",description:"Penjualan tunai",amount:2500000},
    {id:5,date:"2026-10-20",kind:"Pengeluaran",category:"Listrik",description:"Pembayaran listrik",amount:300000},
    {id:6,date:"2026-10-25",kind:"Pemasukan",category:"Penjualan",description:"Penjualan Tunai",amount:1500000},
    {id:7,date:"2026-10-28",kind:"Pemasukan",category:"Penjualan",description:"Penjualan Tunai",amount:2700000}
  ];
  const stored = (key, fallback) => { try { const v=localStorage.getItem(key); return v?JSON.parse(v):fallback; } catch { return fallback; } };
  let transactions = stored("umkumaju_transactions", initialTransactions);
  let points = stored("umkumaju_points", 300);
  let journals = [];
  let currentReport = "income";
  let transactionKind = "Pemasukan";
  const save = () => { localStorage.setItem("umkumaju_transactions",JSON.stringify(transactions)); localStorage.setItem("umkumaju_points",JSON.stringify(points)); };
  let toastTimer;
  function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600);}
  function navigate(page){
    $$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
    $$(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    $("#mainNav").classList.remove("open");
    window.scrollTo({top:0,behavior:"smooth"});
    if(page==="jurnal") renderJournal();
    if(page==="laporan") renderReport(currentReport);
    if(page==="reward") renderReward();
  }
  document.addEventListener("click",e=>{
    const nav=e.target.closest("[data-page]");
    if(nav){e.preventDefault();navigate(nav.dataset.page);}
  });
  $("#menuToggle").addEventListener("click",()=>$("#mainNav").classList.toggle("open"));
  function totals(){
    const income=transactions.filter(t=>t.kind==="Pemasukan").reduce((a,t)=>a+t.amount,0);
    const expense=transactions.filter(t=>t.kind==="Pengeluaran").reduce((a,t)=>a+t.amount,0);
    return {income,expense,net:income-expense};
  }
  function renderTransactions(){
    const body=$("#transactionRows");body.innerHTML="";
    transactions.slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{
      const tr=document.createElement("tr");
      tr.innerHTML=`<td>${shortDate(t.date)}</td><td>${escapeHtml(t.description)}</td><td>${escapeHtml(t.category)}</td><td><span class="kind ${t.kind==="Pemasukan"?"in":"out"}">${t.kind}</span></td><td class="align-right amount">${rupiah(t.amount)}</td><td><button class="delete-tx" title="Hapus transaksi" aria-label="Hapus transaksi" data-delete="${t.id}">×</button></td>`;
      body.appendChild(tr);
    });
    const t=totals();$("#totalIncome").textContent=rupiah(t.income);$("#totalExpense").textContent=rupiah(t.expense);$("#netTotal").textContent=rupiah(t.net);$("#transactionCount").textContent=transactions.length+" transaksi";
    $("#dashboardPoints").textContent=points;$("#dashboardPointRupiah").textContent=rupiah(points*1000);
  }
  function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  $$(".segment").forEach(b=>b.addEventListener("click",()=>{$$(".segment").forEach(x=>x.classList.remove("active"));b.classList.add("active");transactionKind=b.dataset.kind;$("#txKind").value=transactionKind;}));
  $("#transactionForm").addEventListener("submit",e=>{
    e.preventDefault();
    const amount=Number($("#txAmount").value);
    if(!Number.isFinite(amount)||amount<=0){toast("Masukkan jumlah transaksi yang valid.");return;}
    transactions.push({id:Date.now(),date:$("#txDate").value,kind:transactionKind,category:$("#txCategory").value,description:$("#txDescription").value.trim(),amount});
    save();renderTransactions();e.target.reset();$("#txDate").value="2026-10-28";$("#txKind").value=transactionKind;toast("Transaksi berhasil disimpan.");
  });
  $("#transactionRows").addEventListener("click",e=>{
    const b=e.target.closest("[data-delete]");if(!b)return;
    if(confirm("Hapus transaksi ini?")){transactions=transactions.filter(t=>String(t.id)!==b.dataset.delete);save();renderTransactions();toast("Transaksi dihapus.");}
  });
  function accountFor(t){
    if(t.kind==="Pemasukan")return {debit:"Kas",credit:"Pendapatan penjualan"};
    const map={Gaji:"Beban gaji",Perlengkapan:"Beban perlengkapan",Listrik:"Beban listrik",Sewa:"Beban sewa","Bahan baku":"Beban bahan baku"};
    return {debit:map[t.category]||"Beban operasional",credit:"Kas"};
  }
  function makeJournals(){
    journals=[];
    transactions.slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{
      const a=accountFor(t);
      journals.push({date:t.date,account:a.debit,description:t.description,debit:t.amount,credit:0});
      journals.push({date:t.date,account:a.credit,description:"",debit:0,credit:t.amount});
    });
    renderJournal();toast("Jurnal umum berhasil dibuat dari "+transactions.length+" transaksi.");
  }
  function renderJournal(){
    if(!journals.length)makeJournalData();
    const body=$("#journalRows");body.innerHTML="";
    let debit=0,credit=0;
    journals.forEach((j,i)=>{
      debit+=j.debit;credit+=j.credit;
      const tr=document.createElement("tr");
      tr.innerHTML=`<td>${i%2===0?shortDate(j.date):""}</td><td>${escapeHtml(j.account)}</td><td>${escapeHtml(j.description)}</td><td class="align-right">${j.debit?rupiah(j.debit):""}</td><td class="align-right">${j.credit?rupiah(j.credit):""}</td>`;
      body.appendChild(tr);
    });
    $("#journalSubtitle").textContent=`Dibuat otomatis dari ${transactions.length} transaksi Oktober 2026.`;
    $("#journalDebit").textContent=rupiah(debit);$("#journalCredit").textContent=rupiah(credit);
  }
  function makeJournalData(){journals=[];transactions.slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach(t=>{const a=accountFor(t);journals.push({date:t.date,account:a.debit,description:t.description,debit:t.amount,credit:0},{date:t.date,account:a.credit,description:"",debit:0,credit:t.amount});});}
  $("#createJournal").addEventListener("click",()=>{makeJournals();navigate("jurnal");});
  $("#createReport").addEventListener("click",()=>{renderReport("income");navigate("laporan");toast("Laporan keuangan diperbarui.");});
  function renderReport(type){
    currentReport=type;$$("[data-report]").forEach(b=>b.classList.toggle("active",b.dataset.report===type));
    const t=totals(),net=t.net;
    const main=$("#reportMain"),side=$("#reportSide");
    if(type==="income"){
      main.innerHTML=`<h2>Laporan laba rugi</h2>${line("Pendapatan penjualan",rupiah(t.income))}${line("Beban operasional",`(${rupiah(t.expense)})`)}${line("Total beban",`(${rupiah(t.expense)})`,"total")}${line("Laba bersih",rupiah(net),"emphasis")}`;
      side.innerHTML=`<h2>Ringkasan posisi keuangan</h2>${line("Kas bersih dari transaksi",rupiah(net))}${line("Total aset bersih (ilustrasi)",rupiah(net),"total")}${line("Laba periode berjalan",rupiah(net))}<p class="note">Ringkasan ilustratif berdasarkan transaksi yang dicatat.</p>`;
    }else if(type==="position"){
      main.innerHTML=`<h2>Laporan posisi keuangan</h2>${line("Kas bersih dari transaksi",rupiah(net))}${line("Total aset yang tercatat",rupiah(net),"total")}${line("Total kewajiban",rupiah(0))}${line("Ekuitas / hasil periode",rupiah(net),"emphasis")}`;
      side.innerHTML=`<h2>Informasi laporan</h2><p class="muted">Laporan posisi keuangan yang lengkap memerlukan saldo awal, modal, utang, piutang, persediaan, dan aset tetap. Nilai di samping hanya ringkasan dari transaksi contoh.</p>`;
    }else{
      main.innerHTML=`<h2>Laporan arus kas</h2>${line("Arus kas dari aktivitas operasi",rupiah(net))}${line("Arus kas dari aktivitas investasi",rupiah(0))}${line("Arus kas dari aktivitas pendanaan",rupiah(0))}${line("Kenaikan kas bersih",rupiah(net),"emphasis")}`;
      side.innerHTML=`<h2>Ringkasan arus kas</h2>${line("Kas masuk",rupiah(t.income))}${line("Kas keluar",rupiah(t.expense))}${line("Kenaikan kas bersih",rupiah(net),"emphasis")}`;
    }
    $("#cashIn").textContent=rupiah(t.income);$("#cashOut").textContent=rupiah(t.expense);$("#cashNet").textContent=rupiah(net);
  }
  function line(label,value,cls=""){return `<div class="report-line ${cls}"><span>${label}</span><span>${value}</span></div>`;}
  $$("[data-report]").forEach(b=>b.addEventListener("click",()=>renderReport(b.dataset.report)));
  function chartMarkup(container,values,large=false){
    const months=["Mei","Jun","Jul","Agu","Sep","Okt"];
    container.innerHTML=values.map((v,i)=>`<div class="bar-item"><span class="bar-value">${v}</span><div class="bar ${i===values.length-1?"last":""}" style="height:${Math.max(7,v)}%"></div><span class="bar-label">${months[i]}</span></div>`).join("");
  }
  chartMarkup($("#dashboardChart"),[48,55,62,58,53,41]);
  chartMarkup($("#largeChart"),[48,55,62,58,53,41],true);
  function renderReward(){
    $("#rewardBalance").textContent=points;$("#rewardRupiah").textContent="setara "+rupiah(points*1000);
    const history=[["Mei",48,"Good",50],["Juni",55,"Good",50],["Juli",62,"Good",50],["Agustus",58,"Good",50],["September",53,"Good",50],["Oktober",41,"Partial",0]];
    $("#rewardHistory").innerHTML=history.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td><span class="tag ${r[2]==="Partial"?"tag-pink":"tag-green"}">${r[2]}</span></td><td class="align-right"><b>${r[3]?"+"+r[3]:"0"}</b></td></tr>`).join("");
    updateRedeemPreview();
  }
  function updateRedeemPreview(){
    const n=Math.max(0,Math.floor(Number($("#redeemAmount").value)||0));
    $("#redeemPreview").textContent=`Nilai ${rupiah(n*1000)} · Sisa saldo ${Math.max(0,points-n)} poin`;
  }
  $("#redeemAmount").addEventListener("input",updateRedeemPreview);
  function redeem(type){
    const n=Math.floor(Number($("#redeemAmount").value)||0);
    if(n<1){$("#redeemMessage").textContent="Masukkan jumlah poin yang ingin ditukar.";return;}
    if(n>points){$("#redeemMessage").textContent="Saldo poin tidak mencukupi.";return;}
    points-=n;save();renderReward();$("#redeemMessage").textContent=`Permintaan ${type} sebanyak ${n} poin dicatat. Hubungi pengelola untuk proses penukaran.`;toast("Saldo poin berhasil diperbarui.");
  }
  $("#redeemVoucher").addEventListener("click",()=>redeem("voucher"));
  $("#redeemCash").addEventListener("click",()=>redeem("pencairan"));
  $$("[data-edu]").forEach(b=>b.addEventListener("click",()=>{
    $$("[data-edu]").forEach(x=>x.classList.toggle("active",x===b));
    const info=b.dataset.edu==="information";$("#educationContent").hidden=info;$("#informationContent").hidden=!info;
  }));
  function openVideo(name){$("#modalTitle").textContent=name;$("#videoModal").classList.add("open");$("#videoModal").setAttribute("aria-hidden","false");}
  $$("[data-video]").forEach(b=>b.addEventListener("click",()=>openVideo(b.dataset.video)));
  $("#closeModal").addEventListener("click",()=>{$("#videoModal").classList.remove("open");$("#videoModal").setAttribute("aria-hidden","true");});
  $("#videoModal").addEventListener("click",e=>{if(e.target.id==="videoModal")$("#closeModal").click();});
  function downloadCsv(filename,rows){
    const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
  }
  $("#exportJournal").addEventListener("click",()=>{
    if(!journals.length)makeJournalData();
    downloadCsv("jurnal-umum-umkumaju.csv",[["Tanggal","Akun","Keterangan","Debit","Kredit"],...journals.map(j=>[j.date,j.account,j.description,j.debit,j.credit])]);
  });
  $("#printJournal").addEventListener("click",()=>{navigate("jurnal");window.print();});
  $("#printReport").addEventListener("click",()=>window.print());
  renderTransactions();renderReward();makeJournalData();renderJournal();renderReport("income");
})();