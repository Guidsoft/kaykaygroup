import Link from "next/link";
import Doorway from "./doorway";
import { Arrow, ContactBand, ProductGrid } from "./components";

export default function Home() {
  return <>
    <Doorway/>
    <section className="product-section section" id="products" aria-labelledby="product-heading">
      <div className="shell">
        <div className="section-heading"><div><p className="eyebrow dark-eyebrow">GUIDSOFT TECHNOLOGIES</p><h2 id="product-heading" tabIndex={-1}>Our Technology Products</h2></div><p>Digital tools for people management, career development and customer relationships. Products by Guidsoft Technologies Pvt. Ltd.</p></div>
        <ProductGrid/>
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
