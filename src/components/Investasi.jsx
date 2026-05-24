// INVESTASI
import { useState } from "react";
import { useStore, fmt, today } from "../store";

const KAT_INV = ["Pembuatan Kolam","Pompa & Aerasi","Peralatan","Instalasi Listrik/Air","Bangunan/Gudang","Lain-lain"];

export default function Investasi() {
  const { investasi, tambahInvestasi, hapusInvestasi } = useStore();
  const [form, setForm] = useState({ tanggal:today(), kategori:KAT_INV[0], deskripsi:"", jumlah:"" });
  const submit = () => { if(!form.tanggal||!form.jumlah)return alert("Wajib isi"); tambahInvestasi({...form,jumlah:+form.jumlah}); setForm({tanggal:today(),kategori:KAT_INV[0],deskripsi:"",jumlah:""}); };
  const total = investasi.reduce((s,x)=>s+x.jumlah,0);
  const byKat = {}; investasi.forEach(x=>{byKat[x.kategori]=(byKat[x.kategori]||0)+x.jumlah;});
  return (
    <div>
      <div className="card">
        <div className="card-header"><div className="card-title"><div className="card-title-icon icon-amber">💰</div>Catat Investasi Awal</div></div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Tanggal</label><input type="date" value={form.tanggal} onChange={e=>setForm({...form,tanggal:e.target.value})} /></div>
          <div className="form-group"><label className="form-label">Kategori</label><select value={form.kategori} onChange={e=>setForm({...form,kategori:e.target.value})}>{KAT_INV.map(k=><option key={k}>{k}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Deskripsi</label><input type="text" placeholder="Detail..." value={form.deskripsi} onChange={e=>setForm({...form,deskripsi:e.target.value})} /></div>
          <div className="form-group"><label className="form-label">Jumlah (Rp)</label><input type="number" placeholder="0" value={form.jumlah} onChange={e=>setForm({...form,jumlah:e.target.value})} /></div>
        </div>
        <div className="btn-row"><button className="btn btn-primary" onClick={submit}>+ Catat</button></div>
      </div>
      <div className="card">
        <div className="card-header"><div className="card-title"><div className="card-title-icon icon-amber">📊</div>Ringkasan Investasi</div><span style={{fontSize:15,fontWeight:700,color:"var(--red)"}}>{fmt(total)}</span></div>
        <div className="stat-grid" style={{marginBottom:"1rem"}}>
          {Object.entries(byKat).map(([k,v])=><div key={k} className="stat-card amber"><div className="stat-label">{k}</div><div className="stat-value sm">{fmt(v)}</div><div className="stat-sub">{total>0?((v/total)*100).toFixed(1)+"% dari total":"0%"}</div></div>)}
        </div>
        {investasi.length===0?<div className="empty-state"><div className="empty-state-icon">💰</div>Belum ada investasi</div>:(
          <div className="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Kategori</th><th>Deskripsi</th><th>Jumlah</th><th></th></tr></thead><tbody>
            {[...investasi].sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).map(x=><tr key={x.id}><td>{x.tanggal}</td><td><span className="tag tag-amber">{x.kategori}</span></td><td>{x.deskripsi||"-"}</td><td className="neg">{fmt(x.jumlah)}</td><td><button className="btn btn-danger" onClick={()=>hapusInvestasi(x.id)}>hapus</button></td></tr>)}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
