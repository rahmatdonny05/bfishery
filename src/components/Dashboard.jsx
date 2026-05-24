import { useStore, fmt, fmtNum } from "../store";

export default function Dashboard({ setActive }) {
  const { kolam, tebar, cashflow, panen, investasi } = useStore();
  const now = new Date();
  const bln = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const txB = cashflow.filter(x=>x.tanggal.startsWith(bln));
  const msk = txB.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
  const klr = txB.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
  const sal = msk-klr;
  const inv = investasi.reduce((s,x)=>s+x.jumlah,0);
  const allPend = panen.reduce((s,x)=>s+x.total,0);
  const allKlr = cashflow.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
  const allBrt = panen.reduce((s,x)=>s+x.berat,0);
  const hpp = allBrt>0?Math.round(allKlr/allBrt):0;
  const roi = inv>0?(((allPend-allKlr)/inv)*100).toFixed(1):0;
  const aktif = kolam.filter(k=>k.status==="aktif").length;
  const recent = [...cashflow].sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).slice(0,5);
  const upcoming = tebar.filter(t=>panen.filter(p=>p.kolamId===t.kolamId&&p.tanggal>=t.tanggal).length===0)
    .sort((a,b)=>a.estPanen.localeCompare(b.estPanen)).slice(0,4);

  return (
    <div>
      {/* HERO BANNER */}
      <div className="hero-banner">
        <div className="hero-left">
          <div className="hero-greeting">Selamat Datang</div>
          <div className="hero-title">Borneo <span>Fishery</span></div>
          <div className="hero-sub">Manajemen Keuangan Budidaya Ikan Profesional</div>
          <div style={{display:"flex",gap:8,marginTop:14,flexWrap:"wrap"}}>
            <button className="btn btn-primary btn-sm" onClick={()=>setActive("cashflow")}>+ Tambah Transaksi</button>
            <button className="btn btn-outline btn-sm" style={{borderColor:"rgba(255,255,255,0.2)",color:"rgba(255,255,255,0.7)",background:"rgba(255,255,255,0.06)"}} onClick={()=>setActive("panen")}>+ Catat Panen</button>
          </div>
        </div>
        <div className="hero-right">
          <img src="/logo.png" alt="Logo" className="hero-logo" />
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div className="hero-stat">
              <div className="hero-stat-val">{aktif}</div>
              <div className="hero-stat-lbl">Kolam Aktif</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-val">{panen.length}x</div>
              <div className="hero-stat-lbl">Total Panen</div>
            </div>
          </div>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="stat-grid">
        <div className="stat-card blue">
          <div className="stat-card-icon si-blue">💳</div>
          <div className="stat-label">Saldo Bulan Ini</div>
          <div className={`stat-value sm ${sal>=0?"pos":"neg"}`}>{fmt(sal)}</div>
          <div className="stat-sub">{txB.length} transaksi · {bln}</div>
        </div>
        <div className="stat-card green">
          <div className="stat-card-icon si-green">🐟</div>
          <div className="stat-label">Total Pendapatan</div>
          <div className="stat-value sm pos">{fmt(allPend)}</div>
          <div className="stat-sub">{fmtNum(allBrt)} kg dipanen</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-card-icon si-amber">💰</div>
          <div className="stat-label">Total Investasi</div>
          <div className="stat-value sm">{fmt(inv)}</div>
          <div className="stat-sub">ROI: {roi}%</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-card-icon si-purple">📊</div>
          <div className="stat-label">HPP / kg</div>
          <div className="stat-value sm">{allBrt>0?fmt(hpp):"—"}</div>
          <div className="stat-sub">Harga pokok produksi</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Cashflow bulan ini */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><div className="card-icon ci-blue">💳</div>Cashflow Bulan Ini</div>
            <button className="btn btn-ghost btn-sm" onClick={()=>setActive("cashflow")}>Lihat semua →</button>
          </div>
          <div className="info-row"><span style={{color:"var(--text3)"}}>Pemasukan</span><span className="pos">{fmt(msk)}</span></div>
          <div className="info-row"><span style={{color:"var(--text3)"}}>Pengeluaran</span><span className="neg">{fmt(klr)}</span></div>
          <div className="divider" style={{margin:"8px 0"}}/>
          <div className="info-row" style={{fontWeight:700}}>
            <span>Saldo Bersih</span>
            <span className={sal>=0?"pos":"neg"} style={{fontSize:15}}>{fmt(sal)}</span>
          </div>
        </div>

        {/* Status Kolam */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><div className="card-icon ci-blue">🏊</div>Status Kolam</div>
            <button className="btn btn-ghost btn-sm" onClick={()=>setActive("kolam")}>Kelola →</button>
          </div>
          {kolam.length===0 ? (
            <div className="empty-state" style={{padding:"1rem 0"}}>
              <div className="empty-state-icon">🏊</div>
              <div>Belum ada kolam</div>
              <button className="btn btn-primary btn-sm" style={{marginTop:10}} onClick={()=>setActive("kolam")}>+ Tambah Kolam</button>
            </div>
          ) : kolam.slice(0,4).map(k=>{
            const tb=[...tebar].filter(t=>t.kolamId===k.id).sort((a,b)=>b.tanggal.localeCompare(a.tanggal))[0];
            const sc=k.status==="aktif"?"tag-green":k.status==="istirahat"?"tag-amber":"tag-gray";
            const pct=tb?Math.min(100,Math.round((Math.floor((Date.now()-new Date(tb.tanggal))/86400000)/(tb.siklus*30))*100)):0;
            return (
              <div key={k.id} style={{padding:"9px 0",borderBottom:"1px solid var(--border)"}}>
                <div className="flex-between">
                  <span style={{fontSize:13,fontWeight:700}}>{k.nama}</span>
                  <span className={`tag ${sc}`}>{k.status}</span>
                </div>
                <div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{k.jenis||""}{k.ukuran?" · "+k.ukuran+"m²":""}</div>
                {tb&&<><div className="flex-between" style={{fontSize:11,color:"var(--text4)",marginTop:4,marginBottom:2}}><span>Progress siklus</span><span style={{fontWeight:600}}>{pct}%</span></div><div className="prog-wrap"><div className="prog-bar" style={{width:pct+"%"}} /></div></>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        {/* Estimasi Panen */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><div className="card-icon ci-green">🗓️</div>Estimasi Panen</div>
          </div>
          {upcoming.length===0 ? <div className="empty-state" style={{padding:"0.75rem 0"}}><div className="empty-state-icon">🎣</div><div>Tidak ada siklus berjalan</div></div> : upcoming.map(t=>{
            const d=Math.floor((new Date(t.estPanen)-Date.now())/86400000);
            return (
              <div key={t.id} style={{padding:"9px 0",borderBottom:"1px solid var(--border)"}}>
                <div className="flex-between">
                  <span style={{fontSize:13,fontWeight:700}}>{t.kolamNama}</span>
                  <span className={`tag ${d<=7?"tag-red":d<=30?"tag-amber":"tag-blue"}`}>{d>0?`${d} hari lagi`:"🎉 Siap!"}</span>
                </div>
                <div style={{fontSize:12,color:"var(--text3)"}}>{fmtNum(t.jumlah)} ekor · target {fmtNum(t.target)} kg · est. {t.estPanen}</div>
              </div>
            );
          })}
        </div>

        {/* Transaksi Terakhir */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><div className="card-icon ci-amber">📝</div>Transaksi Terakhir</div>
            <button className="btn btn-ghost btn-sm" onClick={()=>setActive("cashflow")}>Semua →</button>
          </div>
          {recent.length===0 ? <div className="empty-state" style={{padding:"0.75rem 0"}}><div className="empty-state-icon">📝</div><div>Belum ada transaksi</div></div> : recent.map(x=>(
            <div key={x.id} className="info-row">
              <div>
                <div style={{fontSize:13,fontWeight:600}}>{x.kategori}</div>
                <div style={{fontSize:11,color:"var(--text4)"}}>{x.tanggal} · {x.deskripsi||x.tipe}</div>
              </div>
              <span className={x.tipe==="pemasukan"?"pos":"neg"}>{x.tipe==="pemasukan"?"+":"-"}{fmt(x.jumlah)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
