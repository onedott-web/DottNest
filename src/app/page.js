import Link from "next/link";
import { ArrowRight, ArrowUpRight, FolderOpen, ScanLine, Shapes, MoveHorizontal, Wifi, Sun } from "lucide-react";

const steps = [
  ["01", "Import a design", "Bring in vector artwork and review its dimensions."],
  ["02", "Set your sheet", "Choose material size, margins and part spacing."],
  ["03", "Arrange parts", "Explore an illustrative layout before engine support arrives."],
];

function Mark() { return <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>; }

function NestIllustration() {
  return <div className="hero-art" aria-label="Illustrative vector parts arranged on a sheet">
    <div className="art-top"><span>LAYOUT STUDY <b>01</b></span><span className="art-dot">ILLUSTRATIVE</span></div>
    <div className="art-ruler"><span>0</span><span>400</span><span>800</span><span>1200 mm</span></div>
    <svg viewBox="0 0 660 360" role="img" aria-label="Letters and contours inside a sheet outline">
      <defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M 22 0 L 0 0 0 22" fill="none" stroke="#34413b" strokeWidth=".7"/></pattern></defs>
      <rect x="22" y="18" width="610" height="318" fill="url(#grid)" stroke="#71847a" strokeWidth="1.2" />
      <g fill="#293b34" stroke="#83dfb8" strokeWidth="1.5">
        <path d="M57 277 121 67h42l67 210h-43l-15-53h-61l-15 53zm66-89h39l-19-72z"/><path d="M249 277V68h90q57 0 57 49 0 34-28 48 38 12 38 52 0 60-67 60zm41-122h41q24 0 24-31 0-23-27-23h-38zm0 86h46q28 0 28-27 0-24-30-24h-44z"/>
        <path d="M438 89q24-25 63-25 70 0 82 57l-39 10q-8-30-42-30-38 0-38 35v65q0 41 39 41 34 0 42-32l40 11q-14 59-84 59-39 0-63-25-15-18-15-52v-62q0-34 15-52z"/>
      </g>
      <path d="M56 292h496" stroke="#e8bc70" strokeDasharray="4 5" opacity=".8"/><text x="551" y="288" fill="#c8d2cd" fontSize="10">EDGE GUIDE</text>
      <circle cx="632" cy="336" r="3" fill="#7bdcb5"/><text x="22" y="351" fill="#85968f" fontSize="10">SHEET PREVIEW · NOT A NESTING RESULT</text>
    </svg>
    <div className="art-foot"><span>1220 × 2440 mm</span><span><i className="status-live"/> VECTOR PREVIEW</span></div>
  </div>;
}

export default function Home() {
  return <main className="landing">
    <header className="site-header"><Link href="/" className="brand"><Mark/><span>Dott<span className="brand-light">Nest</span></span></Link><nav><Link href="/workspace">Workspace</Link><Link href="/help">Help</Link><span className="theme-link" aria-label="Light appearance"><Sun size={18} strokeWidth={1.8}/></span><Link className="button button-primary header-cta" href="/workspace">Open workspace <ArrowUpRight size={16}/></Link></nav></header>
    <section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> VECTOR NESTING WORKSPACE</div><h1>A better fit<br/><em>for every cut.</em></h1><p className="hero-sub">Precision in Every Placement.</p><p className="hero-desc">Arrange letters, logos and irregular shapes on your material sheet while preserving their original size. A focused workspace for getting more from every cut.</p><div className="hero-actions"><Link className="button button-primary" href="/workspace">Start new project <ArrowRight size={17}/></Link><Link className="button button-secondary" href="/workspace?dialog=open"><FolderOpen size={16}/> Open project</Link></div><div className="hero-note"><span className="status-live"/> Works offline · No account required</div></div><NestIllustration/></section>
    <section className="quick wrap"><div className="section-head"><div><div className="eyebrow">A CLEAR PATH FROM FILE TO SHEET</div><h2>Three steps to a considered layout.</h2></div><Link href="/help" className="text-link">Explore the guide <ArrowUpRight size={15}/></Link></div><div className="step-grid">{steps.map(([num,title,desc],i)=><Link href={`/workspace?panel=${i===0?"import":"settings"}`} className="step" key={num}><span className="step-num">{num}</span><span className="step-arrow"><ArrowUpRight size={16}/></span><h3>{title}</h3><p>{desc}</p></Link>)}</div></section>
    <section className="recent wrap"><div><div className="eyebrow">YOUR WORKSPACE</div><h2>Pick up where you left off.</h2><p>Projects stay on this device. Your recent projects will appear here.</p></div><div className="empty-recent"><span className="empty-icon"><FolderOpen size={23} strokeWidth={1.7}/></span><div><strong>No recent projects</strong><span>Start a project to see it here.</span></div><Link href="/workspace">Create project <ArrowRight size={14}/></Link></div></section>
    <section className="features wrap"><div className="feature"><span><Shapes size={19}/></span><b>True-shape thinking</b><small>Built around the contours that define each part.</small></div><div className="feature"><span><ScanLine size={19}/></span><b>Vectors stay vectors</b><small>Keep original curves and physical dimensions in view.</small></div><div className="feature"><span><MoveHorizontal size={19}/></span><b>Space with intent</b><small>Set the spacing that suits your material and process.</small></div><div className="feature upcoming"><span><Wifi size={19}/></span><b>Offline by design</b><small>Local-first project workflows.</small></div></section>
    <footer className="site-footer wrap"><Link href="/" className="brand"><Mark/><span>Dott<span className="brand-light">Nest</span></span></Link><span>A OneDott product · Phase 01 preview</span><div><Link href="/help">Help</Link><a href="/help#about">About & licenses</a><span>v0.1.0</span></div></footer>
  </main>;
}
