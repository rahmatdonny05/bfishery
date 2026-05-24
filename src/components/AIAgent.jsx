import { useState, useRef, useEffect } from "react";
import { useStore, fmt, fmtNum } from "../store";

const GEMINI_KEY = "AIzaSyBFWt-NEKGE88PuxPdUwfuAV8Pyf1ut3uk";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`;

const CHIPS = ["Analisis keuangan bulan ini","Kapan panen berikutnya?","HPP saya berapa?","Tips hemat pakan","Kolam mana paling untung?"];

export default function AIAgent() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState([
    { role:"bot", text:"Halo! Saya AquaBot 🐟 asisten Borneo Fishery. Tanya apa saja soal keuangan, pakan, atau jadwal panen!" }
  ]);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const { kolam, cashflow, panen, investasi, tebar } = useStore();

  useEffect(()=>{ if(ref.current) ref.current.scrollTop=ref.current.scrollHeight; },[msgs,open]);

  const ctx = () => {
    const now=new Date(), bln=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
    const allMsk=cashflow.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0);
    const allKlr=cashflow.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0);
    const allBrt=panen.reduce((s,x)=>s+x.berat,0);
    const allPend=panen.reduce((s,x)=>s+x.total,0);
    const inv=investasi.reduce((s,x)=>s+x.jumlah,0);
    const hpp=allBrt>0?Math.round(allKlr/allBrt):0;
    const roi=inv>0?(((allPend-allKlr)/inv)*100).toFixed(1):0;
    const txB=cashflow.filter(x=>x.tanggal.startsWith(bln));
    const byKat={};cashflow.filter(x=>x.tipe==="pengeluaran").forEach(x=>{byKat[x.kategori]=(byKat[x.kategori]||0)+x.jumlah;});
    const up=tebar.filter(t=>panen.filter(p=>p.kolamId===t.kolamId&&p.tanggal>=t.tanggal).length===0).sort((a,b)=>a.estPanen.localeCompare(b.estPanen)).slice(0,3);
    return `DATA BORNEO FISHERY:
- Kolam: ${kolam.length} (aktif: ${kolam.filter(k=>k.status==="aktif").length}), jenis: ${[...new Set(kolam.map(k=>k.jenis).filter(Boolean))].join(", ")||"-"}
- Investasi: Rp ${fmtNum(inv)}, ROI: ${roi}%
- Total pemasukan: Rp ${fmtNum(allMsk)}, pengeluaran: Rp ${fmtNum(allKlr)}, laba: Rp ${fmtNum(allMsk-allKlr)}
- Panen: ${panen.length}x, ${fmtNum(allBrt)}kg, pendapatan Rp ${fmtNum(allPend)}, HPP Rp ${fmtNum(hpp)}/kg
- Bulan ini (${bln}): masuk Rp ${fmtNum(txB.filter(x=>x.tipe==="pemasukan").reduce((s,x)=>s+x.jumlah,0))}, keluar Rp ${fmtNum(txB.filter(x=>x.tipe==="pengeluaran").reduce((s,x)=>s+x.jumlah,0))}
- Biaya terbesar: ${Object.entries(byKat).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>`${k} Rp ${fmtNum(v)}`).join(", ")||"-"}
- Panen mendatang: ${up.map(t=>`${t.kolamNama} (${t.estPanen})`).join(", ")||"tidak ada"}`;
  };

  const send = async (text) => {
    const q=(text||input).trim(); if(!q||loading) return;
    setInput("");
    setMsgs(m=>[...m,{role:"user",text:q}]);
    setLoading(true);
    const history=msgs.slice(1).map(m=>({role:m.role==="user"?"user":"model",parts:[{text:m.text}]}));
    try {
      const res=await fetch(GEMINI_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          system_instruction:{parts:[{text:`Kamu adalah AquaBot, asisten keuangan Borneo Fishery yang cerdas dan ramah. Bantu analisis keuangan budidaya ikan, berikan saran praktis dalam Bahasa Indonesia. Jawab ringkas 2-4 kalimat, padat, actionable, gunakan emoji relevan.\n\n${ctx()}`}]},
          contents:[...history,{role:"user",parts:[{text:q}]}],
          generationConfig:{temperature:0.7,maxOutputTokens:512}
        })
      });
      const data=await res.json();
      if(data.error) throw new Error(data.error.message);
      setMsgs(m=>[...m,{role:"bot",text:data.candidates?.[0]?.content?.parts?.[0]?.text||"Maaf, tidak bisa memproses."}]);
    } catch(e) {
      setMsgs(m=>[...m,{role:"bot",text:`❌ ${e.message||"Koneksi bermasalah, coba lagi."}`}]);
    }
    setLoading(false);
  };

  return (
    <>
      {open && (
        <div className="ai-panel">
          <div className="ai-panel-header">
            <div className="ai-panel-brand">
              <img src="/logo.png" alt="Logo" className="ai-logo-sm" />
              <div>
                <div className="ai-panel-title">AquaBot AI</div>
                <div className="ai-panel-sub"><div className="ai-dot"/>Online · Gemini 2.0</div>
              </div>
            </div>
            <button className="ai-close" onClick={()=>setOpen(false)}>×</button>
          </div>
          <div className="ai-messages" ref={ref}>
            {msgs.map((m,i)=><div key={i} className={`ai-msg ${m.role}`} style={{whiteSpace:"pre-wrap"}}>{m.text}</div>)}
            {loading&&<div className="ai-msg loading"><span className="typing-dots"><span>●</span><span>●</span><span>●</span></span> Sedang berpikir...</div>}
          </div>
          <div className="ai-chips">
            {CHIPS.map((s,i)=><button key={i} className="ai-chip" onClick={()=>send(s)}>{s}</button>)}
          </div>
          <div className="ai-input-wrap">
            <input className="ai-input" placeholder="Tanya AquaBot..." value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()} disabled={loading} />
            <button className="ai-send" onClick={()=>send()} disabled={loading}>↑</button>
          </div>
        </div>
      )}
      <button className="ai-fab" onClick={()=>setOpen(o=>!o)} title="Tanya AquaBot">
        🤖<div className="pulse"/>
      </button>
    </>
  );
}
