import Link from "next/link";
import Image from "next/image";
import { Arrow, ContactBand, VerticalGrid } from "./components";

export default function Home() {
  return <>
    <section className="hero">
      <div className="hero-glow" aria-hidden="true"/>
      <div className="shell hero-inner">
        <div className="hero-content">
          <p className="eyebrow">KAY KAY GROUP</p>
          <h1>Building businesses.<br/><em>Empowering lives.</em></h1>
          <p className="hero-description">A diversified portfolio spanning enterprise, innovation, education and social impact. Together, we believe growth must have a purpose.</p>
          <div className="hero-actions"><Link className="button gold-button" href="#verticals">Explore our verticals <Arrow/></Link><Link className="button light-outline" href="/about/">Discover our story</Link></div>
        </div>
        <div className="hero-logo-wrap"><Image className="hero-logo" src="/brands/kay-kay-group.png" alt="Kay Kay Group — signature-inspired interlinked double-K emblem" width={1254} height={1254} priority sizes="(max-width: 760px) 80vw, 38vw" /></div>
      </div>
    </section>
    <section className="portfolio-section section" id="verticals">
      <div className="shell">
        <div className="section-heading"><div><p className="eyebrow dark-eyebrow">OUR PORTFOLIO</p><h2>Distinct identities.<br className="desktop-break"/> Shared purpose.</h2></div><p>Explore our business verticals and social-impact initiative. Each brings its own expertise and identity to the group’s broader vision.</p></div>
        <VerticalGrid/>
      </div>
    </section>
    <section className="purpose-section section">
      <div className="shell purpose-grid">
        <div className="purpose-main"><p className="eyebrow dark-eyebrow">ABOUT THE GROUP</p><h2>Progress with purpose.</h2><p>Our vision is to bring entrepreneurship, technology and meaningful service together. We believe in building responsible businesses that create value and opportunity over the long term.</p><Link className="text-link" href="/about/">About Kay Kay Group <Arrow/></Link></div>
        <div className="purpose-cards">
          <article><h3>Enterprise & innovation</h3><p>Practical solutions that help people and organisations move forward.</p><Link className="text-link" href="/technology/">Explore technology <Arrow/></Link></article>
          <article><h3>People & community</h3><p>Social impact through education, healthcare assistance and community welfare.</p><Link className="text-link" href="/social-impact/">Explore social impact <Arrow/></Link></article>
        </div>
      </div>
    </section>
    <ContactBand/>
  </>;
}
