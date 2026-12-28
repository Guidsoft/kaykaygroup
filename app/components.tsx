import Link from "next/link";
import Image from "next/image";
import { groupEmail, nav, verticals, products, type Vertical } from "./data";

export function Arrow({external=false}:{external?:boolean}) {
  return <span className={external?"arrow external-arrow":"arrow"} aria-hidden="true">{external?"":"→"}</span>;
}

export function Header() {
  return <header className="header">
    <div className="shell header-inner">
      <Link href="/" className="brand" aria-label="Kay Kay Group home">
        <Image src="/brands/kay-kay-group.png" width={62} height={62} alt="" priority />
        <span className="brand-type">KAY KAY <span>GROUP</span></span>
      </Link>
      <nav className="desktop-nav" aria-label="Primary navigation">
        {nav.slice(0,5).map(n=><Link key={n.href} href={n.href}>{n.label}</Link>)}
      </nav>
      <Link className="button header-cta" href="/contact/">Get in touch <Arrow /></Link>
      <details className="mobile-nav">
        <summary aria-label="Open navigation"><span></span><span></span><span></span></summary>
        <nav aria-label="Mobile navigation">{nav.map(n=><Link key={n.href} href={n.href}>{n.label}</Link>)}</nav>
      </details>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="footer">
    <div className="shell footer-grid">
      <div>
        <Link href="/" className="brand footer-brand">
          <Image src="/brands/kay-kay-group.png" alt="" width={65} height={65}/>
          <span className="brand-type">KAY KAY <span>GROUP</span></span>
        </Link>
        <p className="footer-tagline">Building Businesses. Empowering Lives.</p>
        <p className="footer-description">A shared identity for a diverse portfolio of businesses and an independent social-impact organisation.</p>
      </div>
      <div><h2>Explore</h2><div className="footer-links">{nav.slice(0,4).map(n=><Link key={n.href} href={n.href}>{n.label}</Link>)}<Link href="/chairman/">Chairman’s message</Link></div></div>
      <div><h2>Connect</h2><div className="footer-links"><Link href="/careers/">Careers</Link><Link href="/contact/">Contact</Link>{groupEmail && <a href={`mailto:${groupEmail}`}>{groupEmail}</a>}<Link href="/privacy/">Privacy</Link><Link href="/terms/">Terms of use</Link></div></div>
    </div>
    <div className="shell footer-bottom"><p>© {new Date().getFullYear()} Kay Kay Group. All rights reserved.</p><p>Designed by <a target="_blank" rel="noopener noreferrer" href="https://kaykayconsulting.in">Kay Kay Consulting <Arrow external/></a></p></div>
  </footer>;
}

export function VerticalCard({vertical:v}:{vertical:Vertical}) {
  return <a className="vertical-card" href={v.href} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${v.name} website (opens in a new tab)`}>
    <div className={`logo-panel logo-${v.logo.split(".")[0]}`}>
      <Image src={`/brands/${v.logo}`} alt={v.name==="Kay Kay Pathways"?"INVIKTUS logo":`${v.name} logo`} width={300} height={162} sizes="(max-width: 640px) 80vw, (max-width: 960px) 40vw, 26vw" />
    </div>
    <div className="vertical-body">
      <span className={`sector ${v.social?"social-sector":""}`}>{v.sector}</span>
      <h3>{v.name}</h3>
      {v.name==="Kay Kay Pathways" && <p className="brand-sub">INVIKTUS</p>}
      {v.separateTagline && <p className="brand-sub tagline">{v.tagline}</p>}
      <p className="vertical-desc">{v.description}</p>
      <span className="visit-link">Visit website <Arrow external/></span>
    </div>
  </a>;
}

export function VerticalGrid() {
  return <div className="vertical-grid">{verticals.map(v=><VerticalCard key={v.name} vertical={v}/>)}</div>;
}


export function ProductGrid() {
  return <div className="product-grid">{products.map(p=><a className="product-card" href={p.href} target="_blank" rel="noopener noreferrer" key={p.name} aria-label={`Visit ${p.name} website (opens in a new tab)`}>
    <div className="product-logo">{p.logoCrop==="kayleo-studio"
      ? <span className="kayleo-logo-crop"><Image src={`/brands/${p.logo}`} alt="KAYLEO Studio logo" width={2048} height={1152} sizes="(max-width:640px) 90vw, 50vw" /></span>
      : <Image src={`/brands/${p.logo}`} alt={p.name+" logo"} width={320} height={140} sizes="(max-width:640px) 80vw, 26vw"/>}</div>
    <div className="product-info"><p className="sector">{p.role}</p><h3>{p.name}</h3><p>{p.description}</p><span className="visit-link">Visit website <Arrow external/></span></div>
  </a>)}</div>;
}

export function PageHero({title,description}:{title:string;description:string}) {
  return <section className="page-hero"><div className="shell"><Link className="breadcrumb" href="/">Home</Link><span className="breadcrumb-sep" aria-hidden="true"> / </span><span className="breadcrumb-current">{title}</span><h1>{title}</h1><p>{description}</p></div></section>;
}

export function ContactBand() {
  return <section className="contact-band"><div className="shell contact-band-inner"><div><h2>Let’s connect.</h2><p>Find the right business for your enquiry, partnership or career opportunity.</p></div><Link className="button gold-button" href="/contact/">Contact us <Arrow/></Link></div></section>;
}
