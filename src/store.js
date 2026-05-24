import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as XLSX from "xlsx";

export const uid = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
export const fmt = (n) => "Rp " + Math.round(n).toLocaleString("id-ID");
export const fmtNum = (n) => Math.round(n).toLocaleString("id-ID");
export const today = () => new Date().toISOString().split("T")[0];

export const useStore = create(
  persist(
    (set, get) => ({
      kolam: [], tebar: [], investasi: [], cashflow: [], panen: [],

      tambahKolam: (k) => set((s) => ({ kolam: [...s.kolam, { ...k, id: uid() }] })),
      hapusKolam: (id) => set((s) => ({ kolam: s.kolam.filter((x) => x.id !== id) })),

      tebarBenih: (entry) => {
        const kolam = get().kolam.find((k) => k.id === entry.kolamId);
        const ep = new Date(entry.tanggal);
        ep.setMonth(ep.getMonth() + (entry.siklus || 3));
        const newTebar = { ...entry, id: uid(), kolamNama: kolam?.nama || "", estPanen: ep.toISOString().split("T")[0] };
        const biaya = entry.jumlah * entry.harga;
        set((s) => ({
          tebar: [...s.tebar, newTebar],
          kolam: s.kolam.map((k) => k.id === entry.kolamId ? { ...k, status: "aktif" } : k),
          cashflow: biaya > 0 ? [...s.cashflow, { id: uid(), tanggal: entry.tanggal, tipe: "pengeluaran", kategori: "Benih", kolamId: entry.kolamId, deskripsi: `Benih ${kolam?.nama} ${fmtNum(entry.jumlah)} ekor`, jumlah: biaya }] : s.cashflow,
        }));
      },

      tambahInvestasi: (inv) => set((s) => ({ investasi: [...s.investasi, { ...inv, id: uid() }] })),
      hapusInvestasi: (id) => set((s) => ({ investasi: s.investasi.filter((x) => x.id !== id) })),

      tambahCashflow: (tx) => set((s) => ({ cashflow: [...s.cashflow, { ...tx, id: uid() }] })),
      hapusCashflow: (id) => set((s) => ({ cashflow: s.cashflow.filter((x) => x.id !== id) })),

      tambahPanen: (panen) => {
        const kolam = get().kolam.find((k) => k.id === panen.kolamId);
        const total = panen.berat * panen.harga;
        const np = { ...panen, id: uid(), kolamNama: kolam?.nama || "", total };
        set((s) => ({
          panen: [...s.panen, np],
          cashflow: [...s.cashflow, { id: uid(), tanggal: panen.tanggal, tipe: "pemasukan", kategori: "Penjualan Ikan", kolamId: panen.kolamId, deskripsi: `Panen ${kolam?.nama || ""} ${panen.berat}kg`, jumlah: total }],
        }));
      },
      hapusPanen: (id) => set((s) => ({ panen: s.panen.filter((x) => x.id !== id) })),

      downloadExcel: () => {
        const { investasi, kolam, tebar, panen, cashflow } = get();
        const now = new Date();
        const tglCetak = now.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
        const bln = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
        const tahun = now.getFullYear();
        const wb = XLSX.utils.book_new();

        // ── KALKULASI UTAMA ──
        const allMsk = cashflow.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
        const allKlr = cashflow.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
        const allBrt = panen.reduce((s,x)=>s+x.berat,0);
        const allPend = panen.reduce((s,x)=>s+x.total,0);
        const inv = investasi.reduce((s,x)=>s+x.jumlah,0);
        const hpp = allBrt>0?Math.round(allKlr/allBrt):0;
        const laba = allMsk-allKlr;
        const roi = inv>0?(((allPend-allKlr)/inv)*100).toFixed(1):0;
        const byKat = {};
        cashflow.filter(x=>x.tipe==="pengeluaran").forEach(x=>{byKat[x.kategori]=(byKat[x.kategori]||0)+x.jumlah;});
        const bulanSet = [...new Set(cashflow.map(x=>x.tanggal.substr(0,7)))].sort();

        // ── BORDER HELPERS ──
        const bAll = (c) => ({ top:{style:"thin",color:{rgb:c}}, bottom:{style:"thin",color:{rgb:c}}, left:{style:"thin",color:{rgb:c}}, right:{style:"thin",color:{rgb:c}} });
        const bMed = (c) => ({ top:{style:"medium",color:{rgb:c}}, bottom:{style:"medium",color:{rgb:c}}, left:{style:"medium",color:{rgb:c}}, right:{style:"medium",color:{rgb:c}} });
        const bBot = (c) => ({ bottom:{style:"thin",color:{rgb:c}} });

        // ── STYLE PALETTE (Brand Borneo Fishery) ──
        const C = {
          // Brand dark navy (sidebar color)
          NAVY:    "0F172A",
          NAVY2:   "1E293B",
          // Brand blue (1AADE4)
          BLUE:    "1AADE4",
          BLUE2:   "0E8CBF",
          BLUE_L:  "E0F5FD",
          BLUE_L2: "B3E8F8",
          // Brand green
          GREEN:   "15803D",
          GREEN2:  "16A34A",
          GREEN_L: "DCFCE7",
          GREEN_L2:"BBF7D0",
          // Red
          RED:     "DC2626",
          RED_L:   "FEE2E2",
          RED_L2:  "FECACA",
          // Amber
          AMB:     "D97706",
          AMB_L:   "FEF3C7",
          // Gray
          G50:     "F8FAFC",
          G100:    "F1F5F9",
          G200:    "E2E8F0",
          G300:    "CBD5E1",
          G500:    "64748B",
          G700:    "334155",
          G900:    "0F172A",
          WHITE:   "FFFFFF",
        };

        const S = {
          // Cover / Title besar
          COVER_TITLE: { font:{bold:true,sz:22,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"center",vertical:"center"} },
          COVER_SUB:   { font:{bold:false,sz:12,color:{rgb:"94A3B8"},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"center",vertical:"center"} },
          COVER_INFO:  { font:{bold:false,sz:10,color:{rgb:"64748B"},name:"Calibri"}, fill:{fgColor:{rgb:C.G50}}, alignment:{horizontal:"center",vertical:"center"} },
          COVER_BLUE:  { font:{bold:true,sz:11,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.BLUE2}}, alignment:{horizontal:"center",vertical:"center"} },

          // Section header
          SEC_NAVY: { font:{bold:true,sz:11,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"left",vertical:"center"}, border:bAll(C.NAVY) },
          SEC_BLUE: { font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.BLUE2}}, alignment:{horizontal:"left",vertical:"center"}, border:bAll(C.BLUE2) },
          SEC_GREEN:{ font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.GREEN}}, alignment:{horizontal:"left",vertical:"center"}, border:bAll(C.GREEN) },
          SEC_AMB:  { font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.AMB}}, alignment:{horizontal:"left",vertical:"center"}, border:bAll(C.AMB) },

          // Table header
          TH_BLUE: { font:{bold:true,sz:9,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.BLUE2}}, alignment:{horizontal:"center",vertical:"center",wrapText:true}, border:bAll(C.BLUE2) },
          TH_NAVY: { font:{bold:true,sz:9,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY2}}, alignment:{horizontal:"center",vertical:"center",wrapText:true}, border:bAll(C.NAVY2) },
          TH_GREEN:{ font:{bold:true,sz:9,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.GREEN}}, alignment:{horizontal:"center",vertical:"center",wrapText:true}, border:bAll(C.GREEN) },

          // Data cells
          D_TXT:  { font:{sz:10,name:"Calibri"}, alignment:{horizontal:"left",vertical:"center"}, border:bBot(C.G200) },
          D_NUM:  { font:{sz:10,name:"Calibri"}, alignment:{horizontal:"right",vertical:"center"}, border:bBot(C.G200), numFmt:"#,##0" },
          D_CTR:  { font:{sz:10,name:"Calibri"}, alignment:{horizontal:"center",vertical:"center"}, border:bBot(C.G200) },
          // Alt row
          A_TXT:  { font:{sz:10,name:"Calibri"}, fill:{fgColor:{rgb:C.G50}}, alignment:{horizontal:"left",vertical:"center"}, border:bBot(C.G200) },
          A_NUM:  { font:{sz:10,name:"Calibri"}, fill:{fgColor:{rgb:C.G50}}, alignment:{horizontal:"right",vertical:"center"}, border:bBot(C.G200), numFmt:"#,##0" },
          A_CTR:  { font:{sz:10,name:"Calibri"}, fill:{fgColor:{rgb:C.G50}}, alignment:{horizontal:"center",vertical:"center"}, border:bBot(C.G200) },

          // KPI cells
          KPI_LBL: { font:{bold:true,sz:10,name:"Calibri",color:{rgb:C.G700}}, fill:{fgColor:{rgb:C.BLUE_L}}, alignment:{horizontal:"left",vertical:"center"}, border:bAll(C.BLUE_L2) },
          KPI_VAL: { font:{bold:true,sz:12,name:"Calibri",color:{rgb:C.BLUE2}}, fill:{fgColor:{rgb:C.WHITE}}, alignment:{horizontal:"right",vertical:"center"}, border:bAll(C.BLUE_L2), numFmt:"#,##0" },
          KPI_POS: { font:{bold:true,sz:12,name:"Calibri",color:{rgb:C.GREEN}}, fill:{fgColor:{rgb:C.GREEN_L}}, alignment:{horizontal:"right",vertical:"center"}, border:bAll(C.GREEN_L2), numFmt:"#,##0" },
          KPI_NEG: { font:{bold:true,sz:12,name:"Calibri",color:{rgb:C.RED}}, fill:{fgColor:{rgb:C.RED_L}}, alignment:{horizontal:"right",vertical:"center"}, border:bAll(C.RED_L2), numFmt:"#,##0" },
          KPI_STR: { font:{bold:true,sz:12,name:"Calibri",color:{rgb:C.GREEN}}, fill:{fgColor:{rgb:C.GREEN_L}}, alignment:{horizontal:"right",vertical:"center"}, border:bAll(C.GREEN_L2) },

          // Total row
          TOT_L: { font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"left",vertical:"center"}, border:bMed(C.NAVY) },
          TOT_V: { font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"right",vertical:"center"}, border:bMed(C.NAVY), numFmt:"#,##0" },
          TOT_C: { font:{bold:true,sz:10,color:{rgb:C.WHITE},name:"Calibri"}, fill:{fgColor:{rgb:C.NAVY}}, alignment:{horizontal:"center",vertical:"center"}, border:bMed(C.NAVY) },

          // Positive / negative data
          POS_D: { font:{bold:true,sz:10,color:{rgb:C.GREEN},name:"Calibri"}, fill:{fgColor:{rgb:C.GREEN_L}}, alignment:{horizontal:"right",vertical:"center"}, border:bBot(C.GREEN_L2), numFmt:"#,##0" },
          NEG_D: { font:{bold:true,sz:10,color:{rgb:C.RED},name:"Calibri"}, fill:{fgColor:{rgb:C.RED_L}}, alignment:{horizontal:"right",vertical:"center"}, border:bBot(C.RED_L2), numFmt:"#,##0" },
          POS_C: { font:{bold:true,sz:10,color:{rgb:C.GREEN},name:"Calibri"}, fill:{fgColor:{rgb:C.GREEN_L}}, alignment:{horizontal:"center",vertical:"center"}, border:bBot(C.GREEN_L2) },
          NEG_C: { font:{bold:true,sz:10,color:{rgb:C.RED},name:"Calibri"}, fill:{fgColor:{rgb:C.RED_L}}, alignment:{horizontal:"center",vertical:"center"}, border:bBot(C.RED_L2) },
          AMB_D: { font:{sz:10,color:{rgb:"78350F"},name:"Calibri"}, fill:{fgColor:{rgb:C.AMB_L}}, alignment:{horizontal:"center",vertical:"center"}, border:bBot("FDE68A") },

          MT: { fill:{fgColor:{rgb:C.NAVY}}, border:bAll(C.NAVY) },
          MT2:{ fill:{fgColor:{rgb:C.G50}} },
        };

        // ── HELPERS ──
        const sc = (ws,addr,v,s) => { if(!ws[addr])ws[addr]={}; ws[addr].v=v; ws[addr].s=s; ws[addr].t=typeof v==="number"?"n":"s"; };
        const cl = (n) => { let s=""; while(n>=0){s=String.fromCharCode(65+(n%26))+s; n=Math.floor(n/26)-1;} return s; };
        const mg = (ws,ref) => { if(!ws["!merges"])ws["!merges"]=[]; const [f,t]=ref.split(":").map(r=>({c:r.charCodeAt(0)-65,r:parseInt(r.slice(1))-1})); ws["!merges"].push({s:f,e:t}); };
        const rh = (ws,rows) => { ws["!rows"]=rows.map(h=>h?{hpt:h}:{}); };
        const fillRow = (ws,r,cols,style) => { cols.forEach(c=>sc(ws,`${c}${r}`,"",style)); };

        // ════════════════════════════════════════
        // SHEET 0 — COVER PAGE
        // ════════════════════════════════════════
        const ws0 = {"!ref":"A1:H30"};
        // Navy background rows
        for(let r=1;r<=18;r++) for(let c=0;c<8;c++) sc(ws0,`${cl(c)}${r}`,"",{fill:{fgColor:{rgb:C.NAVY}}});

        // Logo area & company name
        sc(ws0,"A1","",{fill:{fgColor:{rgb:C.NAVY}}}); mg(ws0,"A1:H1");
        sc(ws0,"A2","",S.MT); mg(ws0,"A2:H2");
        sc(ws0,"A3","BORNEO FISHERY",S.COVER_TITLE); mg(ws0,"A3:H3");
        sc(ws0,"A4","Manajemen Keuangan Budidaya Ikan Profesional",S.COVER_SUB); mg(ws0,"A4:H4");
        sc(ws0,"A5","",S.MT); mg(ws0,"A5:H5");

        // Blue divider
        for(let c=0;c<8;c++) sc(ws0,`${cl(c)}6`,"",{fill:{fgColor:{rgb:C.BLUE2}}});
        mg(ws0,"A6:H6");

        sc(ws0,"A7","",S.MT); mg(ws0,"A7:H7");
        sc(ws0,"A8",`LAPORAN KEUANGAN`,{...S.COVER_TITLE,font:{bold:true,sz:16,color:{rgb:C.BLUE_L},name:"Calibri"}}); mg(ws0,"A8:H8");
        sc(ws0,"A9",`Periode: ${bln}  |  Dicetak: ${tglCetak}`,S.COVER_SUB); mg(ws0,"A9:H9");
        sc(ws0,"A10","",S.MT); mg(ws0,"A10:H10");

        // KPI summary boxes
        const kpis = [
          ["TOTAL INVESTASI", inv],["TOTAL PEMASUKAN", allMsk],
          ["TOTAL PENGELUARAN", allKlr],["LABA BERSIH", laba],
        ];
        sc(ws0,"A11","",S.MT); sc(ws0,"B11","",S.MT);
        kpis.forEach(([lbl,val],i)=>{
          const col=cl(i*2);
          const col2=cl(i*2+1);
          sc(ws0,`${col}12`,lbl,{font:{bold:true,sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:"1E293B"}},alignment:{horizontal:"center",vertical:"center"},border:bAll("334155")});
          sc(ws0,`${col}13`,val,{font:{bold:true,sz:13,color:{rgb:val<0?C.RED_L:C.BLUE_L},name:"Calibri"},fill:{fgColor:{rgb:"1E293B"}},alignment:{horizontal:"center",vertical:"center"},border:bAll("334155"),numFmt:"#,##0"});
          mg(ws0,`${col}12:${col2}12`); mg(ws0,`${col}13:${col2}13`);
        });
        sc(ws0,"A14","",S.MT); mg(ws0,"A14:H14");

        // More stats
        const stats2=[["HPP / kg",`Rp ${fmtNum(hpp)}/kg`],["ROI",`${roi}%`],["Total Panen",`${panen.length}x`],["Total Kolam",`${kolam.length} kolam`]];
        stats2.forEach(([lbl,val],i)=>{
          sc(ws0,`${cl(i*2)}15`,lbl,{font:{bold:true,sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:"1E293B"}},alignment:{horizontal:"center"},border:bAll("334155")});
          sc(ws0,`${cl(i*2)}16`,val,{font:{bold:true,sz:11,color:{rgb:C.BLUE_L},name:"Calibri"},fill:{fgColor:{rgb:"1E293B"}},alignment:{horizontal:"center"},border:bAll("334155")});
          mg(ws0,`${cl(i*2)}15:${cl(i*2+1)}15`); mg(ws0,`${cl(i*2)}16:${cl(i*2+1)}16`);
        });
        for(let r=17;r<=18;r++) for(let c=0;c<8;c++) sc(ws0,`${cl(c)}${r}`,"",{fill:{fgColor:{rgb:C.NAVY}}});
        mg(ws0,"A17:H17"); mg(ws0,"A18:H18");

        // Footer info
        sc(ws0,"A20",`Dokumen ini digenerate otomatis oleh sistem Borneo Fishery`,{font:{sz:9,color:{rgb:C.G500},italic:true,name:"Calibri"},alignment:{horizontal:"center"}}); mg(ws0,"A20:H20");
        sc(ws0,"A21",`© ${tahun} Borneo Fishery — Semua data bersifat rahasia`,{font:{sz:9,color:{rgb:C.G500},italic:true,name:"Calibri"},alignment:{horizontal:"center"}}); mg(ws0,"A21:H21");

        ws0["!cols"]=[14,14,14,14,14,14,14,14].map(w=>({wch:w}));
        rh(ws0,[null,null,{hpt:10},{hpt:36},{hpt:20},{hpt:6},{hpt:6},{hpt:6},{hpt:28},{hpt:18},{hpt:8},{hpt:6},{hpt:22},{hpt:30},{hpt:8},{hpt:22},{hpt:28},{hpt:8},{hpt:8}]);
        XLSX.utils.book_append_sheet(wb, ws0, "📋 Cover");

        // ════════════════════════════════════════
        // SHEET 1 — RINGKASAN EKSEKUTIF
        // ════════════════════════════════════════
        const ws1 = {"!ref":"A1:G80"};
        sc(ws1,"A1","BORNEO FISHERY  —  RINGKASAN EKSEKUTIF KEUANGAN",S.SEC_NAVY); mg(ws1,"A1:G1");
        sc(ws1,"A2",`Dicetak: ${tglCetak}  |  Periode: ${bln}`,{font:{sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:C.G100}},alignment:{horizontal:"left",vertical:"center"}}); mg(ws1,"A2:G2");

        let r=4;
        // KPI Section
        sc(ws1,`A${r}`,"  INDIKATOR KEUANGAN UTAMA",S.SEC_BLUE); mg(ws1,`A${r}:G${r}`); r++;
        const kpiData=[
          ["💰 Total Investasi Awal",inv,"modal"],
          ["📈 Total Pemasukan",allMsk,"pos"],
          ["📉 Total Pengeluaran",allKlr,"neg"],
          ["✅ Laba Bersih",laba,laba>=0?"pos":"neg"],
          ["🏷️ HPP (Harga Pokok/kg)",hpp,"blue"],
          ["📊 ROI (Return on Investment)",`${roi}%`,"str"],
          ["🐟 Total Berat Panen",`${fmtNum(allBrt)} kg`,"str"],
          ["🔢 Jumlah Panen",`${panen.length}x`,"str"],
        ];
        kpiData.forEach(([lbl,val,type],i)=>{
          sc(ws1,`A${r}`,lbl,S.KPI_LBL);
          const vStyle = type==="pos"?S.KPI_POS:type==="neg"?S.KPI_NEG:type==="blue"?S.KPI_VAL:type==="str"?S.KPI_STR:S.KPI_VAL;
          sc(ws1,`B${r}`,val,{...vStyle});
          ["C","D","E","F","G"].forEach(c=>sc(ws1,`${c}${r}`,"",{fill:{fgColor:{rgb:i%2===0?C.WHITE:C.G50}},border:bBot(C.G200)}));
          r++;
        });

        r++;
        // Pengeluaran per kategori
        sc(ws1,`A${r}`,"  RINCIAN BIAYA OPERASIONAL",S.SEC_GREEN); mg(ws1,`A${r}:G${r}`); r++;
        sc(ws1,`A${r}`,"Kategori",S.TH_GREEN); sc(ws1,`B${r}`,"Jumlah (Rp)",S.TH_GREEN); sc(ws1,`C${r}`,"Persentase",S.TH_GREEN); sc(ws1,`D${r}`,"Grafik Proporsi",S.TH_GREEN);
        ["E","F","G"].forEach(c=>sc(ws1,`${c}${r}`,"",S.TH_GREEN)); r++;
        const katEntries=Object.entries(byKat).sort((a,b)=>b[1]-a[1]);
        katEntries.forEach(([k,v],i)=>{
          const pct=allKlr>0?((v/allKlr)*100):0;
          const bar="█".repeat(Math.round(pct/4))+"░".repeat(25-Math.round(pct/4));
          const isAlt=i%2===1;
          sc(ws1,`A${r}`,`  ${k}`,isAlt?S.A_TXT:S.D_TXT);
          sc(ws1,`B${r}`,v,isAlt?S.A_NUM:S.D_NUM);
          sc(ws1,`C${r}`,`${pct.toFixed(1)}%`,isAlt?S.A_CTR:S.D_CTR);
          sc(ws1,`D${r}`,bar,{font:{sz:8,color:{rgb:C.BLUE2},name:"Courier New"},fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}},alignment:{horizontal:"left"},border:bBot(C.G200)});
          ["E","F","G"].forEach(c=>sc(ws1,`${c}${r}`,"",isAlt?S.MT2:{})); r++;
        });
        sc(ws1,`A${r}`,"  TOTAL PENGELUARAN",S.TOT_L); sc(ws1,`B${r}`,allKlr,S.TOT_V); sc(ws1,`C${r}`,"100.0%",S.TOT_C);
        ["D","E","F","G"].forEach(c=>sc(ws1,`${c}${r}`,"",S.TOT_L)); r+=2;

        // Laporan bulanan
        sc(ws1,`A${r}`,"  RINGKASAN PER BULAN",S.SEC_AMB); mg(ws1,`A${r}:G${r}`); r++;
        ["Bulan","Pemasukan","Pengeluaran","Laba Bersih","Panen (kg)","HPP/kg","Margin"].forEach((h,i)=>sc(ws1,`${cl(i)}${r}`,h,S.TH_BLUE)); r++;
        bulanSet.forEach((b,i)=>{
          const txB=cashflow.filter(x=>x.tanggal.startsWith(b));
          const m=txB.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
          const k=txB.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
          const l=m-k; const br=panen.filter(x=>x.tanggal.startsWith(b)).reduce((s,x)=>s+x.berat,0);
          const hppB=br>0?Math.round(k/br):0; const mg2=m>0?((l/m)*100).toFixed(1):0;
          const isAlt=i%2===1;
          sc(ws1,`A${r}`,b,isAlt?S.A_TXT:S.D_TXT);
          sc(ws1,`B${r}`,m,isAlt?S.A_NUM:S.D_NUM);
          sc(ws1,`C${r}`,k,isAlt?S.A_NUM:S.D_NUM);
          sc(ws1,`D${r}`,l,l>=0?{...S.POS_D,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}}:{...S.NEG_D,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}});
          sc(ws1,`E${r}`,br,isAlt?S.A_NUM:S.D_NUM);
          sc(ws1,`F${r}`,hppB||0,isAlt?S.A_NUM:S.D_NUM);
          sc(ws1,`G${r}`,`${mg2}%`,l>=0?S.POS_C:S.NEG_C); r++;
        });

        ws1["!cols"]=[26,18,18,18,14,14,12].map(w=>({wch:w}));
        rh(ws1,[{hpt:22},{hpt:14},null,{hpt:22}]);
        XLSX.utils.book_append_sheet(wb, ws1, "📊 Ringkasan");

        // ════════════════════════════════════════
        // SHEET 2 — CASHFLOW DETAIL
        // ════════════════════════════════════════
        const ws2={"!ref":"A1:I500"};
        sc(ws2,"A1","BORNEO FISHERY  —  LAPORAN CASHFLOW DETAIL",S.SEC_NAVY); mg(ws2,"A1:I1");
        sc(ws2,"A2",`Dicetak: ${tglCetak}  |  Total ${cashflow.length} transaksi`,{font:{sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:C.G100}},alignment:{horizontal:"left"}}); mg(ws2,"A2:I2");

        r=4;
        // Summary strip
        sc(ws2,`A${r}`,"Total Pemasukan",S.KPI_LBL); sc(ws2,`B${r}`,allMsk,S.KPI_POS); sc(ws2,`C${r}`,"",S.MT2);
        sc(ws2,`D${r}`,"Total Pengeluaran",S.KPI_LBL); sc(ws2,`E${r}`,allKlr,S.KPI_NEG); sc(ws2,`F${r}`,"",S.MT2);
        sc(ws2,`G${r}`,"Saldo Bersih",S.KPI_LBL); sc(ws2,`H${r}`,laba,laba>=0?S.KPI_POS:S.KPI_NEG); sc(ws2,`I${r}`,"",S.MT2); r+=2;

        sc(ws2,`A${r}`,"  RINCIAN TRANSAKSI",S.SEC_BLUE); mg(ws2,`A${r}:I${r}`); r++;
        ["No","Tanggal","Tipe","Kategori","Kolam","Deskripsi","Pemasukan (Rp)","Pengeluaran (Rp)","Saldo Kumulatif"].forEach((h,i)=>sc(ws2,`${cl(i)}${r}`,h,S.TH_BLUE)); r++;

        let saldo=0;
        [...cashflow].sort((a,b)=>a.tanggal.localeCompare(b.tanggal)).forEach((x,i)=>{
          const kn=kolam.find(k=>k.id===x.kolamId)?.nama||"-";
          const isAlt=i%2===1;
          saldo += x.tipe==="pemasukan"?x.jumlah:-x.jumlah;
          sc(ws2,`A${r}`,i+1,{...isAlt?S.A_CTR:S.D_CTR});
          sc(ws2,`B${r}`,x.tanggal,isAlt?S.A_TXT:S.D_TXT);
          sc(ws2,`C${r}`,x.tipe==="pemasukan"?"▲ MASUK":"▼ KELUAR",x.tipe==="pemasukan"?S.POS_C:S.NEG_C);
          sc(ws2,`D${r}`,x.kategori,isAlt?S.A_TXT:S.D_TXT);
          sc(ws2,`E${r}`,kn,isAlt?S.A_TXT:S.D_TXT);
          sc(ws2,`F${r}`,x.deskripsi||"-",isAlt?S.A_TXT:S.D_TXT);
          sc(ws2,`G${r}`,x.tipe==="pemasukan"?x.jumlah:0,isAlt?S.A_NUM:S.D_NUM);
          sc(ws2,`H${r}`,x.tipe==="pengeluaran"?x.jumlah:0,isAlt?S.A_NUM:S.D_NUM);
          sc(ws2,`I${r}`,saldo,saldo>=0?{...S.POS_D,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}}:{...S.NEG_D,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}}); r++;
        });
        sc(ws2,`A${r}`,"",S.TOT_L); sc(ws2,`B${r}`,"",S.TOT_L); sc(ws2,`C${r}`,"",S.TOT_L);
        sc(ws2,`D${r}`,"",S.TOT_L); sc(ws2,`E${r}`,"",S.TOT_L);
        sc(ws2,`F${r}`,"TOTAL",S.TOT_L); sc(ws2,`G${r}`,allMsk,S.TOT_V); sc(ws2,`H${r}`,allKlr,S.TOT_V); sc(ws2,`I${r}`,laba,S.TOT_V);

        ws2["!cols"]=[5,13,13,17,14,28,16,16,18].map(w=>({wch:w}));
        XLSX.utils.book_append_sheet(wb, ws2, "💳 Cashflow");

        // ════════════════════════════════════════
        // SHEET 3 — RIWAYAT PANEN
        // ════════════════════════════════════════
        const ws3={"!ref":"A1:I300"};
        sc(ws3,"A1","BORNEO FISHERY  —  RIWAYAT PANEN",S.SEC_NAVY); mg(ws3,"A1:I1");
        sc(ws3,"A2",`Dicetak: ${tglCetak}  |  Total ${panen.length} panen  |  ${fmtNum(allBrt)} kg`,{font:{sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:C.G100}},alignment:{horizontal:"left"}}); mg(ws3,"A2:I2");

        r=4;
        sc(ws3,`A${r}`,"Total Berat",S.KPI_LBL); sc(ws3,`B${r}`,`${fmtNum(allBrt)} kg`,S.KPI_STR); sc(ws3,`C${r}`,"",S.MT2);
        sc(ws3,`D${r}`,"Total Pendapatan",S.KPI_LBL); sc(ws3,`E${r}`,allPend,S.KPI_POS); sc(ws3,`F${r}`,"",S.MT2);
        sc(ws3,`G${r}`,"HPP / kg",S.KPI_LBL); sc(ws3,`H${r}`,`Rp ${fmtNum(hpp)}/kg`,S.KPI_VAL); sc(ws3,`I${r}`,"",S.MT2); r+=2;

        sc(ws3,`A${r}`,"  DETAIL PANEN",S.SEC_GREEN); mg(ws3,`A${r}:I${r}`); r++;
        ["No","Tanggal","Kolam","Berat (kg)","Jml Ekor","Harga/kg (Rp)","Total Penjualan","Margin HPP","Pembeli"].forEach((h,i)=>sc(ws3,`${cl(i)}${r}`,h,S.TH_GREEN)); r++;

        [...panen].sort((a,b)=>a.tanggal.localeCompare(b.tanggal)).forEach((x,i)=>{
          const isAlt=i%2===1;
          const marginHpp=hpp>0?Math.round(((x.harga-hpp)/hpp)*100):0;
          sc(ws3,`A${r}`,i+1,isAlt?S.A_CTR:S.D_CTR);
          sc(ws3,`B${r}`,x.tanggal,isAlt?S.A_TXT:S.D_TXT);
          sc(ws3,`C${r}`,x.kolamNama||"-",isAlt?S.A_TXT:S.D_TXT);
          sc(ws3,`D${r}`,x.berat,isAlt?S.A_NUM:S.D_NUM);
          sc(ws3,`E${r}`,x.ekor,isAlt?S.A_NUM:S.D_NUM);
          sc(ws3,`F${r}`,x.harga,isAlt?S.A_NUM:S.D_NUM);
          sc(ws3,`G${r}`,x.total,{...S.POS_D,fill:{fgColor:{rgb:isAlt?C.GREEN_L:"FFFFFF"}}});
          sc(ws3,`H${r}`,`${marginHpp>0?"+":""}${marginHpp}%`,marginHpp>=0?{...S.POS_C,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}}:{...S.NEG_C,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}});
          sc(ws3,`I${r}`,x.pembeli||"-",isAlt?S.A_TXT:S.D_TXT); r++;
        });
        sc(ws3,`A${r}`,"",S.TOT_L); sc(ws3,`B${r}`,"",S.TOT_L);
        sc(ws3,`C${r}`,"TOTAL",S.TOT_L);
        sc(ws3,`D${r}`,allBrt,S.TOT_V);
        sc(ws3,`E${r}`,panen.reduce((s,x)=>s+x.ekor,0),S.TOT_V);
        sc(ws3,`F${r}`,`HPP: Rp${fmtNum(hpp)}/kg`,S.TOT_L);
        sc(ws3,`G${r}`,allPend,S.TOT_V);
        sc(ws3,`H${r}`,"",S.TOT_C); sc(ws3,`I${r}`,"",S.TOT_L);

        ws3["!cols"]=[5,13,15,11,10,14,18,12,16].map(w=>({wch:w}));
        XLSX.utils.book_append_sheet(wb, ws3, "🐟 Panen");

        // ════════════════════════════════════════
        // SHEET 4 — INVESTASI
        // ════════════════════════════════════════
        const ws4={"!ref":"A1:F100"};
        sc(ws4,"A1","BORNEO FISHERY  —  INVESTASI AWAL",S.SEC_NAVY); mg(ws4,"A1:F1");
        sc(ws4,"A2",`Dicetak: ${tglCetak}  |  Total ${investasi.length} item`,{font:{sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:C.G100}},alignment:{horizontal:"left"}}); mg(ws4,"A2:F2");
        r=4;
        sc(ws4,`A${r}`,"Total Modal Awal",S.KPI_LBL); sc(ws4,`B${r}`,inv,S.KPI_NEG); sc(ws4,`C${r}`,"",S.MT2);
        sc(ws4,`D${r}`,"ROI",S.KPI_LBL); sc(ws4,`E${r}`,`${roi}%`,S.KPI_STR); sc(ws4,`F${r}`,"",S.MT2); r+=2;

        sc(ws4,`A${r}`,"  RINCIAN INVESTASI",S.SEC_AMB); mg(ws4,`A${r}:F${r}`); r++;
        ["No","Tanggal","Kategori","Deskripsi","Jumlah (Rp)","% dari Total"].forEach((h,i)=>sc(ws4,`${cl(i)}${r}`,h,S.TH_BLUE)); r++;
        [...investasi].sort((a,b)=>a.tanggal.localeCompare(b.tanggal)).forEach((x,i)=>{
          const isAlt=i%2===1; const pct=inv>0?((x.jumlah/inv)*100).toFixed(1):0;
          sc(ws4,`A${r}`,i+1,isAlt?S.A_CTR:S.D_CTR);
          sc(ws4,`B${r}`,x.tanggal,isAlt?S.A_TXT:S.D_TXT);
          sc(ws4,`C${r}`,x.kategori,isAlt?S.A_TXT:S.D_TXT);
          sc(ws4,`D${r}`,x.deskripsi||"-",isAlt?S.A_TXT:S.D_TXT);
          sc(ws4,`E${r}`,x.jumlah,isAlt?S.A_NUM:S.D_NUM);
          sc(ws4,`F${r}`,`${pct}%`,isAlt?S.A_CTR:S.D_CTR); r++;
        });
        sc(ws4,`A${r}`,"",S.TOT_L); sc(ws4,`B${r}`,"",S.TOT_L); sc(ws4,`C${r}`,"",S.TOT_L);
        sc(ws4,`D${r}`,"TOTAL INVESTASI",S.TOT_L); sc(ws4,`E${r}`,inv,S.TOT_V); sc(ws4,`F${r}`,"100%",S.TOT_C);

        ws4["!cols"]=[5,14,22,30,18,12].map(w=>({wch:w}));
        XLSX.utils.book_append_sheet(wb, ws4, "💰 Investasi");

        // ════════════════════════════════════════
        // SHEET 5 — DATA KOLAM
        // ════════════════════════════════════════
        const ws5={"!ref":"A1:J100"};
        sc(ws5,"A1","BORNEO FISHERY  —  DATA KOLAM & SIKLUS BUDIDAYA",S.SEC_NAVY); mg(ws5,"A1:J1");
        sc(ws5,"A2",`Dicetak: ${tglCetak}  |  Total ${kolam.length} kolam`,{font:{sz:9,color:{rgb:C.G500},name:"Calibri"},fill:{fgColor:{rgb:C.G100}},alignment:{horizontal:"left"}}); mg(ws5,"A2:J2");
        r=4;
        sc(ws5,`A${r}`,"Kolam Aktif",S.KPI_LBL); sc(ws5,`B${r}`,`${kolam.filter(k=>k.status==="aktif").length} kolam`,S.KPI_POS);
        sc(ws5,`D${r}`,"Total Kolam",S.KPI_LBL); sc(ws5,`E${r}`,`${kolam.length} kolam`,S.KPI_STR); r+=2;

        sc(ws5,`A${r}`,"  DAFTAR KOLAM & SIKLUS",S.SEC_BLUE); mg(ws5,`A${r}:J${r}`); r++;
        ["No","Nama Kolam","Jenis Ikan","Ukuran (m²)","Status","Tgl Tebar","Benih (ekor)","Siklus (bln)","Est. Panen","Target (kg)"].forEach((h,i)=>sc(ws5,`${cl(i)}${r}`,h,S.TH_BLUE)); r++;
        kolam.forEach((k,i)=>{
          const tb=[...tebar].filter(t=>t.kolamId===k.id).sort((a,b)=>b.tanggal.localeCompare(a.tanggal))[0];
          const isAlt=i%2===1;
          const statStyle=k.status==="aktif"?{...S.POS_C,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}}:k.status==="istirahat"?S.AMB_D:{...S.D_CTR,fill:{fgColor:{rgb:isAlt?C.G50:C.WHITE}}};
          sc(ws5,`A${r}`,i+1,isAlt?S.A_CTR:S.D_CTR);
          sc(ws5,`B${r}`,k.nama,{...isAlt?S.A_TXT:S.D_TXT,font:{bold:true,sz:10,name:"Calibri"}});
          sc(ws5,`C${r}`,k.jenis||"-",isAlt?S.A_TXT:S.D_TXT);
          sc(ws5,`D${r}`,k.ukuran||0,isAlt?S.A_CTR:S.D_CTR);
          sc(ws5,`E${r}`,k.status,statStyle);
          sc(ws5,`F${r}`,tb?tb.tanggal:"-",isAlt?S.A_TXT:S.D_TXT);
          sc(ws5,`G${r}`,tb?tb.jumlah:0,isAlt?S.A_NUM:S.D_NUM);
          sc(ws5,`H${r}`,tb?tb.siklus:0,isAlt?S.A_CTR:S.D_CTR);
          sc(ws5,`I${r}`,tb?tb.estPanen:"-",{...isAlt?S.A_TXT:S.D_TXT,font:{bold:true,sz:10,color:{rgb:C.BLUE2},name:"Calibri"}});
          sc(ws5,`J${r}`,tb?tb.target:0,isAlt?S.A_NUM:S.D_NUM); r++;
        });

        ws5["!cols"]=[5,18,15,12,12,13,13,11,14,12].map(w=>({wch:w}));
        XLSX.utils.book_append_sheet(wb, ws5, "🏊 Kolam");

        XLSX.writeFile(wb, `BorneoFishery-Laporan-${bln}.xlsx`);
      },
    }),
    { name: "aquafinance-v1" }
  )
);
