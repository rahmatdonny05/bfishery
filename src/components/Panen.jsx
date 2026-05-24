import { useState } from "react";
import { useStore, fmt, fmtNum, today } from "../store";

export default function Panen() {
  const { kolam, panen, tambahPanen, hapusPanen } = useStore();
  const [form, setForm] = useState({ kolamId:"", tanggal:today(), berat:"", ekor:"", harga:"", pembeli:"" });
  const submit = () => { if(!form.kolamId||!form.berat||!form.harga)return alert("Wajib isi"); tambahPanen({...form,berat:+form.berat,ekor:+form.ekor,harga:+form.harga}); setForm({kolamId:"",tanggal:today(),berat:"",ekor:"",harga:"",pembeli:""}); };
  const tBrt=panen.reduce((s,x)=>s+x.berat,0); const tPend=panen.reduce((s,x)=>s+x.total,0);
  const est = form.berat&&form.harga?+form.berat * +form.harga:0;
  return (
    <div>
      <div className="card">
        <div className="card-header"><div className="card-title"><div className="card-title-icon icon-green">🐟</div>Catat Panen</div>{est>0&&<span style={{fontSize:13,fontWeight:600,color:"var(--accent)"}}>Est: {fmt(est)}</span>}</div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Kolam</label><select value={form.kolamId} onChange={e=>setForm({...form,kolamId:e.target.value})}><option value="">-- Pilih --</option>{kolam.map(k=><option key={k.id} value={k.id}>{k.nama}</option>)}</select></div>
          {[["tanggal","Tanggal Panen","date"],["berat","Berat Total (kg)","number"],["ekor","Jumlah Ekor","number"],["harga","Harga/kg (Rp)","number"],["pembeli","Pembeli","text"]].map(([k,l,t])=><div key={k} className="form-group"><label className="form-label">{l}</label><input type={t} placeholder={t==="text"?"Nama pembeli":"0"} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} /></div>)}
        </div>
        <div className="btn-row"><button className="btn btn-primary" onClick={submit}>+ Catat Panen</button></div>
      </div>
      <div className="card">
        <div className="card-header"><div className="card-title"><div className="card-title-icon icon-green">📊</div>Riwayat Panen</div></div>
        <div className="stat-grid" style={{marginBottom:"1rem"}}>
          <div className="stat-card green"><div className="stat-label">Total Panen</div><div className="stat-value">{panen.length}x</div></div>
          <div className="stat-card blue"><div className="stat-label">Total Berat</div><div className="stat-value">{fmtNum(tBrt)} <span style={{fontSize:14}}>kg</span></div></div>
          <div className="stat-card purple"><div className="stat-label">Total Pendapatan</div><div className="stat-value sm pos">{fmt(tPend)}</div></div>
          <div className="stat-card amber"><div className="stat-label">Harga Rata-rata</div><div className="stat-value sm">{fmt(tBrt>0?tPend/tBrt:0)}<span style={{fontSize:12}}>/kg</span></div></div>
        </div>
        {panen.length===0?<div className="empty-state"><div className="empty-state-icon">🐟</div>Belum ada catatan panen</div>:(
          <div className="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Kolam</th><th>Berat (kg)</th><th>Ekor</th><th>Harga/kg</th><th>Total</th><th>Pembeli</th><th></th></tr></thead><tbody>
            {[...panen].sort((a,b)=>b.tanggal.localeCompare(a.tanggal)).map(x=><tr key={x.id}><td>{x.tanggal}</td><td>{x.kolamNama||"-"}</td><td>{fmtNum(x.berat)} kg</td><td>{fmtNum(x.ekor)}</td><td>{fmt(x.harga)}</td><td className="pos">{fmt(x.total)}</td><td>{x.pembeli||"-"}</td><td><button className="btn btn-danger" onClick={()=>hapusPanen(x.id)}>hapus</button></td></tr>)}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
