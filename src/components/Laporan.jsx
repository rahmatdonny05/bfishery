import { useState } from "react";
import { useStore, fmt, fmtNum } from "../store";

export default function Laporan() {
  const { kolam, cashflow, panen } = useStore();
  const [kf, setKf] = useState(""); const [pr, setPr] = useState("bulan");
  let txs=cashflow,pns=panen;
  if(kf){txs=txs.filter(x=>x.kolamId===kf||!x.kolamId);pns=pns.filter(x=>x.kolamId===kf);}
  const blns=[...new Set(txs.map(x=>x.tanggal.substr(0,7)))].sort();
  let groups={};
  if(pr==="bulan"){blns.forEach(b=>{groups[b]=[b];});}
  else{blns.forEach(b=>{const[y,m]=b.split("-").map(Number);const q=Math.ceil(m/3);const key=`${y} — Siklus Q${q}`;if(!groups[key])groups[key]=[];groups[key].push(b);});}
  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <div className="flex-between">
          <div className="card-title"><div className="card-title-icon icon-blue">📋</div>Filter Laporan</div>
          <div style={{display:"flex",gap:8}}>
            <select value={kf} onChange={e=>setKf(e.target.value)} style={{width:"auto",height:32,fontSize:12}}><option value="">Semua Kolam</option>{kolam.map(k=><option key={k.id} value={k.id}>{k.nama}</option>)}</select>
            <select value={pr} onChange={e=>setPr(e.target.value)} style={{width:"auto",height:32,fontSize:12}}><option value="bulan">Per Bulan</option><option value="siklus">Per Siklus (3 bln)</option></select>
          </div>
        </div>
      </div>
      {blns.length===0&&<div className="card"><div className="empty-state"><div className="empty-state-icon">📋</div>Belum ada data transaksi</div></div>}
      {Object.entries(groups).reverse().map(([label,bArr])=>{
        const txP=txs.filter(x=>bArr.some(b=>x.tanggal.startsWith(b)));
        const pnP=pns.filter(x=>bArr.some(b=>x.tanggal.startsWith(b)));
        const msk=txP.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
        const klr=txP.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
        const laba=msk-klr; const tBrt=pnP.reduce((s,x)=>s+x.berat,0);
        const hpp=tBrt>0?Math.round(klr/tBrt):0; const mg=msk>0?((laba/msk)*100).toFixed(1):0;
        const byKat={};txP.filter(x=>x.tipe==="pengeluaran").forEach(x=>{byKat[x.kategori]=(byKat[x.kategori]||0)+x.jumlah;});
        return (
          <div className="card" key={label}>
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon icon-blue">📅</div>{label}</div>
              <span className={`tag ${laba>=0?"tag-green":"tag-red"}`}>{laba>=0?"✓ Untung":"✗ Rugi"} {mg}%</span>
            </div>
            <div className="stat-grid" style={{marginBottom:"1rem"}}>
              <div className="stat-card green"><div className="stat-label">Pemasukan</div><div className="stat-value sm pos">{fmt(msk)}</div></div>
              <div className="stat-card red"><div className="stat-label">Pengeluaran</div><div className="stat-value sm neg">{fmt(klr)}</div></div>
              <div className={`stat-card ${laba>=0?"green":"red"}`}><div className="stat-label">Laba Bersih</div><div className={`stat-value sm ${laba>=0?"pos":"neg"}`}>{fmt(laba)}</div></div>
              <div className="stat-card amber"><div className="stat-label">HPP / kg</div><div className="stat-value sm">{tBrt>0?fmt(hpp)+"/kg":"-"}</div></div>
            </div>
            {Object.keys(byKat).length>0&&<><div className="section-label">Rincian Biaya</div><div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:"0.75rem"}}>{Object.entries(byKat).sort((a,b)=>b[1]-a[1]).map(([k,v])=><span key={k} className="tag tag-amber">{k}: {fmt(v)}</span>)}</div></>}
            {pnP.length>0&&<><div className="section-label">Panen Periode Ini</div><div style={{display:"flex",flexWrap:"wrap",gap:6}}>{pnP.map(p=><span key={p.id} className="tag tag-green">{p.kolamNama} {fmtNum(p.berat)}kg @ {fmt(p.harga)}/kg = {fmt(p.total)}</span>)}</div></>}
          </div>
        );
      })}
    </div>
  );
}
