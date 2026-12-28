"use client";
import { useEffect, useRef, useState } from "react";

type EntityPhase = "ready" | "walking" | "open";
type ProductPhase = "idle" | "opening" | "open";

export default function Doorway() {
  const [entityPhase,setEntityPhase]=useState<EntityPhase>("ready");
  const [productPhase,setProductPhase]=useState<ProductPhase>("idle");
  const [motionReduced,setMotionReduced]=useState(false);
  const entityStage=useRef<HTMLDivElement>(null);
  const productTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  // The boy starts walking automatically once visitors can see the entrance.
  // This also avoids running the intro when arriving at an anchored directory.
  useEffect(()=>{
    const stage=entityStage.current;
    if(!stage) return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled=false;
    let started=false;
    let observer:IntersectionObserver|undefined;
    const start=async()=>{
      if(started||cancelled) return;
      started=true;
      observer?.disconnect();
      // Decode the small character sprites before movement, avoiding a blank first step.
      await Promise.allSettled(Array.from(stage.querySelectorAll("img")).map(image=>image.decode()));
      if(cancelled) return;
      setEntityPhase(motion.matches?"open":"walking");
    };
    const respectMotion=()=>{
      setMotionReduced(motion.matches);
      if(motion.matches){observer?.disconnect();started=true;setEntityPhase("open");}
    };
    respectMotion();
    if(!motion.matches){
      if("IntersectionObserver" in window){
        observer=new IntersectionObserver(entries=>{
          if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.3)) void start();
        },{threshold:[.3]});
        observer.observe(stage);
      } else void start();
    }
    motion.addEventListener("change",respectMotion);
    return ()=>{
      cancelled=true;
      observer?.disconnect();
      motion.removeEventListener("change",respectMotion);
      if(productTimer.current)clearTimeout(productTimer.current);
    };
  },[]);

  function exploreProducts(){
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const section=document.getElementById("products");
    function reveal(){
      setProductPhase("open");
      if(section){
        history.replaceState(null,"","#products");
        section.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
        section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
      }
    }
    if(productTimer.current)clearTimeout(productTimer.current);
    if(reduce||productPhase==="open"){reveal();return;}
    setProductPhase("opening");
    productTimer.current=setTimeout(reveal,1500);
  }

  return <section className="entrance" aria-labelledby="entrance-title">
    <div className="shell entrance-inner">
      <div className="entrance-intro">
        <div className="entrance-mark"><img src="/brands/kay-kay-group.png" alt="Kay Kay Group" width={96} height={96}/></div>
        <h1 id="entrance-title">Open the door to <em>possibilities.</em></h1>
        <p>Building Businesses. Empowering Lives.</p>
      </div>
      <div className="entrance-grid">
        <article className={`entrance-panel entities-panel phase-${entityPhase}`}>
          <div ref={entityStage} className="stage entities-stage" aria-hidden="true">
            <div className="foyer-scene"/>
            <div className="door-portal">
              <div className="door-leaf door-left"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
              <div className="door-leaf door-right"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
            </div>
            <div className="boy-shadow"/>
            <div className="boy-traveler" onAnimationEnd={event=>{
              if(event.target===event.currentTarget&&event.animationName==="boy-journey")setEntityPhase("open");
            }}>
              <div className="boy-walk-pose">
                <div className="boy-stride">
                  <img className="walk-frame walk-frame-a" src="/experience/boy-walk.webp" alt="" />
                  <img className="walk-frame walk-frame-b" src="/experience/boy-walk.webp" alt="" />
                </div>
              </div>
              <img className="boy-push-pose" src="/experience/boy-cutout.webp" alt="" />
            </div>
            <div className="stage-glow"/>
          </div>
          {entityPhase==="open"&&!motionReduced&&<button type="button" className="replay-entrance" onClick={()=>setEntityPhase("walking")}>Replay entrance</button>}
          <div className="panel-caption">
            <div><h2>Explore Our Entities</h2><p>Step inside and choose the business that matches your needs.</p></div>
            <a className="entrance-button" href="#entities">Explore entities</a>
          </div>
        </article>
        <article className={`entrance-panel technology-panel phase-${productPhase}`}>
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
            <button className="entrance-button" onClick={exploreProducts} disabled={productPhase==="opening"}>{productPhase==="opening"?"Discovering…":productPhase==="open"?"Explore products":"Explore technology"}</button>
          </div>
        </article>
      </div>
      <div className="direct-links"><span>Prefer to explore directly?</span><a href="#entities">Our entities</a><span className="direct-line" aria-hidden="true"/><a href="#products">Our products</a></div>
    </div>
  </section>;
}
