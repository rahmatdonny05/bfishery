import { useState } from "react";
import { useStore } from "./store";
import AIAgent from "./components/AIAgent";
import Dashboard from "./components/Dashboard";
import Kolam from "./components/Kolam";
import Investasi from "./components/Investasi";
import Cashflow from "./components/Cashflow";
import Panen from "./components/Panen";
import Laporan from "./components/Laporan";
import Progress from "./components/Progress";

const NAV = [
  { id:"dashboard", icon:"📊", label:"Dashboard", group:"main" },
  { id:"kolam",     icon:"🏊", label:"Kolam & Tebar", group:"main" },
  { id:"cashflow",  icon:"💳", label:"Cashflow", group:"main" },
  { id:"panen",     icon:"🐟", label:"Panen", group:"main" },
  { id:"investasi", icon:"💰", label:"Investasi Awal", group:"laporan" },
  { id:"laporan",   icon:"📋", label:"Laporan Siklus", group:"laporan" },
  { id:"progress",  icon:"📈", label:"Progress & KPI", group:"laporan" },
];

const PAGES = {
  dashboard: { title:"Dashboard", sub:"Borneo Fishery — Ringkasan Keuangan" },
  kolam:     { title:"Kolam & Tebar Benih", sub:"Manajemen kolam dan siklus budidaya" },
  cashflow:  { title:"Cashflow", sub:"Pencatatan pemasukan dan pengeluaran" },
  panen:     { title:"Panen", sub:"Catatan hasil panen" },
  investasi: { title:"Investasi Awal", sub:"Modal dan investasi awal" },
  laporan:   { title:"Laporan Siklus", sub:"Laporan per bulan dan siklus 3 bulanan" },
  progress:  { title:"Progress & KPI", sub:"Statistik dan analisis usaha" },
};

export default function App() {
  const [active, setActive] = useState("dashboard");
  const { downloadExcel } = useStore();
  const now = new Date();
  const dateStr = now.toLocaleDateString("id-ID",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});

  const pages = { dashboard:<Dashboard setActive={setActive}/>, kolam:<Kolam/>, investasi:<Investasi/>, cashflow:<Cashflow/>, panen:<Panen/>, laporan:<Laporan/>, progress:<Progress/> };

  return (
    <div className="layout">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <img src="/logo.png" alt="Borneo Fishery" className="brand-img" />
            <div className="brand-text">
              <div className="brand-name">Borneo Fishery</div>
              <div className="brand-sub">Manajemen Keuangan</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-group-label">Menu Utama</div>
          {NAV.filter(n=>n.group==="main").map(n=>(
            <button key={n.id} className={`nav-item${active===n.id?" active":""}`} onClick={()=>setActive(n.id)}>
              <span className="nav-icon">{n.icon}</span>{n.label}
            </button>
          ))}
          <div className="nav-group-label">Laporan</div>
          {NAV.filter(n=>n.group==="laporan").map(n=>(
            <button key={n.id} className={`nav-item${active===n.id?" active":""}`} onClick={()=>setActive(n.id)}>
              <span className="nav-icon">{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar">BF</div>
            <div>
              <div className="user-name">Borneo Fishery</div>
              <div className="user-role">Administrator</div>
            </div>
          </div>
          <button className="sidebar-btn" onClick={downloadExcel}>
            <span>⬇</span> Export Laporan Excel
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="main">
        <div className="topbar">
          <div className="topbar-left">
            <div className="page-title">{PAGES[active].title}</div>
            <div className="page-breadcrumb">{PAGES[active].sub}</div>
          </div>
          <div className="topbar-right">
            <div className="topbar-date">📅 {dateStr}</div>
            <button className="btn btn-excel btn-sm" onClick={downloadExcel}>⬇ Excel</button>
          </div>
        </div>

        <div className="page">{pages[active]}</div>
      </div>

      {/* MOBILE NAV */}
      <div className="mobile-bar">
        <div className="mobile-bar-inner">
          {[NAV[0],NAV[1],NAV[2],NAV[3],NAV[6]].map(n=>(
            <button key={n.id} className={`m-nav-btn${active===n.id?" active":""}`} onClick={()=>setActive(n.id)}>
              <span className="m-icon">{n.icon}</span>{n.label.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      <AIAgent />
    </div>
  );
}
