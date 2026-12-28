"use client";
import { useEffect, useRef, useState } from "react";

type Experience = "entities" | "products";
type Phase = "idle" | "opening" | "open";

export default function Doorway() {
  const [phases,setPhases]=useState<Record<Experience,Phase>>({entities:"idle",products:"idle"});
  const timers=useRef<Partial<Record<Experience,ReturnType<typeof setTimeout>>>>({});
  useEffect(()=>()=>Object.values(timers.current).forEach(t=>clearTimeout(t)),[]);
  function enter(which:Experience) {
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section=document.getElementById(which);
    const current=timers.current[which]; if(current)clearTimeout(current);
    function reveal() {
      setPhases(p=>({...p,[which]:"open"}));
      if(section) {
        history.replaceState(null,"","#"+which);
        section.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
        section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
      }
    }
    if(reduce||phases[which]==="open"){reveal();return;}
    setPhases(p=>({...p,[which]:"opening"}));
    timers.current[which]=setTimeout(reveal,which==="entities"?2800:1500);
  }
  return <section className="entrance" aria-labelledby="entrance-title">
    <div className="shell entrance-inner">
      <div className="entrance-intro">
        <div className="entrance-mark"><img src="/brands/kay-kay-group.png" alt="Kay Kay Group" width={96} height={96}/></div>
        <h1 id="entrance-title">Open the door to <em>possibilities.</em></h1>
        <p>Building Businesses. Empowering Lives.</p>
      </div>
      <div className="entrance-grid">
        <article className={`entrance-panel entities-panel phase-${phases.entities}`}>
          <div className="stage entities-stage" aria-hidden="true">
            <div className="foyer-scene"/>
            <div className="door-portal">
              <div className="door-leaf door-left"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
              <div className="door-leaf door-right"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
            </div>
            <div className="boy-shadow" />
            <img className="boy-character" src="/experience/boy-cutout.webp" alt="" />
            <div className="stage-glow"/>
          </div>
          <div className="panel-caption">
            <div><h2>Explore Our Entities</h2><p>Step inside and choose the business that matches your needs.</p></div>
            <button className="entrance-button" onClick={()=>enter("entities")} disabled={phases.entities==="opening"}>{phases.entities==="opening"?"Opening…":phases.entities==="open"?"Explore entities":"Open the door"}</button>
          </div>
        </article>
        <article className={`entrance-panel technology-panel phase-${phases.products}`}>
          <div className="stage technology-stage" aria-hidden="true">
            <div className="technology-scene"/>
            <div className="tech-stage-light"/>
            <div className="stage-product-stack">
              <div className="stage-product"><img src="/brands/kaynest.png" alt="" /></div>
              <div className="stage-product"><img src="/brands/kaycraft.png" alt="" /></div>
              <div className="stage-product"><img src="/brands/kayleo.png" alt="" /></div>
            </div>
          </div>
          <div className="panel-caption">
            <div><h2>Discover Our Technology</h2><p>Meet the digital products from Guidsoft Technologies.</p></div>
            <button className="entrance-button" onClick={()=>enter("products")} disabled={phases.products==="opening"}>{phases.products==="opening"?"Discovering…":phases.products==="open"?"Explore products":"Explore technology"}</button>
          </div>
        </article>
      </div>
      <div className="direct-links"><span>Prefer to explore directly?</span><a href="#entities">Our entities</a><span className="direct-line" aria-hidden="true"/><a href="#products">Our products</a></div>
    </div>
  </section>;
}
