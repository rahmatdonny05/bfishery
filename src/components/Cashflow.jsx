import { useState } from "react";
import { useStore, fmt, today } from "../store";

const KAT_K = ["Pakan","Obat/Vitamin","Listrik/Air","Tenaga Kerja","Benih","Operasional","Lain-lain"];
const KAT_M = ["Penjualan Ikan","Subsidi/Bantuan","Lain-lain"];

export default function Cashflow() {
  const { kolam, cashflow, tambahCashflow, hapusCashflow } = useStore();
  const [form, setForm] = useState({ tanggal:today(), tipe:"pengeluaran", kategori:KAT_K[0], kolamId:"", deskripsi:"", jumlah:"" });
  const [fBln, setFBln] = useState(""); const [fTipe, setFTipe] = useState("");
  const kats = form.tipe==="pengeluaran"?KAT_K:KAT_M;
  const submit = () => { if(!form.tanggal||!form.jumlah)return alert("Wajib isi"); tambahCashflow({...form,jumlah:+form.jumlah}); setForm({tanggal:today(),tipe:form.tipe,kategori:kats[0],kolamId:"",deskripsi:"",jumlah:""}); };
  const allBln=[...new Set(cashflow.map(x=>x.tanggal.substr(0,7)))].sort((a,b)=>b.localeCompare(a));
  let txs=cashflow; if(fBln)txs=txs.filter(x=>x.tanggal.startsWith(fBln)); if(fTipe)txs=txs.filter(x=>x.tipe===fTipe);
  txs=[...txs].sort((a,b)=>b.tanggal.localeCompare(a.tanggal));
  const msk=txs.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
  const klr=txs.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
  return (
    <div>
      <div className="card">
        <div className="card-header"><div className="card-title"><div className="card-title-icon icon-green">➕</div>Tambah Transaksi</div></div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Tanggal</label><input type="date" value={form.tanggal} onChange={e=>setForm({...form,tanggal:e.target.value})} /></div>
          <div className="form-group"><label className="form-label">Tipe</label><select value={form.tipe} onChange={e=>setForm({...form,tipe:e.target.value,kategori:(e.target.value==="pengeluaran"?KAT_K:KAT_M)[0]})}><option value="pengeluaran">Pengeluaran</option><option value="pemasukan">Pemasukan</option></select></div>
          <div className="form-group"><label className="form-label">Kategori</label><select value={form.kategori} onChange={e=>setForm({...form,kategori:e.target.value})}>{kats.map(k=><option key={k}>{k}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Kolam</label><select value={form.kolamId} onChange={e=>setForm({...form,kolamId:e.target.value})}><option value="">-- Semua --</option>{kolam.map(k=><option key={k.id} value={k.id}>{k.nama}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Deskripsi</label><input type="text" placeholder="Keterangan" value={form.deskripsi} onChange={e=>setForm({...form,deskripsi:e.target.value})} /></div>
          <div className="form-group"><label className="form-label">Jumlah (Rp)</label><input type="number" placeholder="0" value={form.jumlah} onChange={e=>setForm({...form,jumlah:e.target.value})} /></div>
        </div>
        <div className="btn-row"><button className="btn btn-primary" onClick={submit}>+ Tambah</button></div>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="card-title"><div className="card-title-icon icon-green">📋</div>Riwayat Transaksi</div>
          <div style={{display:"flex",gap:8}}>
            <select value={fBln} onChange={e=>setFBln(e.target.value)} style={{width:"auto",height:32,fontSize:12}}><option value="">Semua Bulan</option>{allBln.map(b=><option key={b} value={b}>{b}</option>)}</select>
            <select value={fTipe} onChange={e=>setFTipe(e.target.value)} style={{width:"auto",height:32,fontSize:12}}><option value="">Semua</option><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option></select>
          </div>
        </div>
        <div className="stat-grid" style={{marginBottom:"1rem"}}>
          <div className="stat-card green"><div className="stat-label">Pemasukan</div><div className="stat-value sm pos">{fmt(msk)}</div></div>
          <div className="stat-card red"><div className="stat-label">Pengeluaran</div><div className="stat-value sm neg">{fmt(klr)}</div></div>
          <div className={`stat-card ${msk-klr>=0?"green":"red"}`}><div className="stat-label">Saldo Bersih</div><div className={`stat-value sm ${msk-klr>=0?"pos":"neg"}`}>{fmt(msk-klr)}</div></div>
          <div className="stat-card blue"><div className="stat-label">Transaksi</div><div className="stat-value">{txs.length}</div></div>
        </div>
        {txs.length===0?<div className="empty-state"><div className="empty-state-icon">💳</div>Belum ada transaksi</div>:(
          <div className="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Tipe</th><th>Kategori</th><th>Kolam</th><th>Deskripsi</th><th>Jumlah</th><th></th></tr></thead><tbody>
            {txs.map(x=>{const k=kolam.find(k=>k.id===x.kolamId); return <tr key={x.id}><td>{x.tanggal}</td><td><span className={`tag ${x.tipe==="pemasukan"?"tag-green":"tag-red"}`}>{x.tipe}</span></td><td>{x.kategori}</td><td>{k?k.nama:"-"}</td><td>{x.deskripsi||"-"}</td><td className={x.tipe==="pemasukan"?"pos":"neg"}>{x.tipe==="pemasukan"?"+":"-"}{fmt(x.jumlah)}</td><td><button className="btn btn-danger" onClick={()=>hapusCashflow(x.id)}>hapus</button></td></tr>;})}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}
