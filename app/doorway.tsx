"use client";
import { useEffect, useRef, useState } from "react";
import { verticals } from "./data";

type EntrancePhase = "ready" | "walking" | "open";

export default function Doorway() {
  const [phase,setPhase]=useState<EntrancePhase>("ready");
  const [motionReduced,setMotionReduced]=useState(false);
  const stageRef=useRef<HTMLDivElement>(null);
  const skipRequested=useRef(false);
  const revealTarget=useRef<"entities"|"products"|null>(null);

  useEffect(()=>{
    const stage=stageRef.current;
    if(!stage) return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped=false;
    let started=false;
    let observer:IntersectionObserver|undefined;
    const start=async()=>{
      if(started||stopped||skipRequested.current) return;
      started=true;
      observer?.disconnect();
      await Promise.allSettled(Array.from(stage.querySelectorAll("img")).map(image=>image.decode()));
      if(stopped||skipRequested.current) return;
      setPhase(motion.matches?"open":"walking");
    };
    const respectMotion=()=>{
      setMotionReduced(motion.matches);
      if(motion.matches){observer?.disconnect();started=true;setPhase("open");}
    };
    respectMotion();
    // Anchored visitors can go straight to the relevant directory.
    if(location.hash==="#entities"||location.hash==="#products"){
      skipRequested.current=true;
      revealTarget.current=location.hash==="#entities"?"entities":"products";
      setPhase("open");
    } else if(!motion.matches){
      if("IntersectionObserver" in window){
        observer=new IntersectionObserver(entries=>{
          if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.25))void start();
        },{threshold:[.25]});
        observer.observe(stage);
      }else void start();
    }
    motion.addEventListener("change",respectMotion);
    return ()=>{stopped=true;observer?.disconnect();motion.removeEventListener("change",respectMotion);};
  },[]);

  useEffect(()=>{
    if(phase!=="open"||!revealTarget.current)return;
    const target=revealTarget.current;
    revealTarget.current=null;
    const section=document.getElementById(target);
    if(section){
      history.replaceState(null,"","#"+target);
      section.scrollIntoView({behavior:motionReduced?"auto":"smooth",block:"start"});
      section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
    }
  },[phase,motionReduced]);

  // If animation events are interrupted by an environment, never strand visitors.
  useEffect(()=>{
    if(phase!=="walking")return;
    const timer=setTimeout(()=>setPhase("open"),7000);
    return ()=>clearTimeout(timer);
  },[phase]);

  function reveal(target?:"entities"|"products"){
    skipRequested.current=true;
    if(target&&phase==="open"){
      const section=document.getElementById(target);
      if(section){
        history.replaceState(null,"","#"+target);
        section.scrollIntoView({behavior:motionReduced?"auto":"smooth",block:"start"});
        section.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
      }
      return;
    }
    revealTarget.current=target??null;
    setPhase("open");
  }

  function replay(){
    revealTarget.current=null;
    history.replaceState(null,"",location.pathname+location.search);
    setPhase("walking");
  }

  return <section className="entrance" aria-labelledby="entrance-title">
    <div className="shell entrance-inner">
      <div className="entrance-intro">
        <h1 id="entrance-title">Open the door to <em>possibilities.</em></h1>
        <p>Building Businesses. Empowering Lives.</p>
      </div>
      <div className={`entrance-panel single-entrance phase-${phase}`}>
        <div className="opening-stage">
          <div ref={stageRef} className="stage entities-stage" aria-hidden="true">
            <div className="foyer-scene"/>
            <div className="door-portal">
              <div className="door-leaf door-left"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
              <div className="door-leaf door-right"><div className="door-panel-top"/><div className="door-panel-bottom"/><div className="door-handle"/></div>
            </div>
            <div className="guide-shadow"/>
            <div className="guide-traveler" onAnimationEnd={event=>{
              if(event.target===event.currentTarget&&event.animationName==="guide-journey")setPhase("open");
            }}>
              <div className="guide-walk-pose"><div className="guide-stride">
                <img className="walk-frame walk-frame-a" src="/experience/woman-walk.webp" alt=""/>
                <img className="walk-frame walk-frame-b" src="/experience/woman-walk.webp" alt=""/>
              </div></div>
              <img className="guide-push-pose" src="/experience/woman-push.webp" alt=""/>
            </div>
            <div className="stage-glow"/>
          </div>
          <button type="button" onClick={()=>reveal("entities")} className="intro-control">Skip animation</button>
        </div>
        <div className="welcome-view" id="entities" aria-labelledby="entity-heading">
          <div className="welcome-portrait">
            <img src="/experience/technology-woman.webp" alt="Young professional welcoming visitors to Kay Kay Group"/>
            <div className="portrait-shade"/>
            <p className="portrait-caption">Welcome to<br/><strong>Kay Kay Group</strong></p>
          </div>
          <div className="welcome-directory">
            <div className="directory-title"><div><h2 id="entity-heading" tabIndex={-1}>Our Entities</h2><p>Select a logo to visit its website.</p></div>
              {phase==="open"&&!motionReduced&&<button className="replay-entrance" type="button" onClick={replay}>Replay entrance</button>}
            </div>
            <div className="entity-logo-grid">
              {verticals.map(v=><a className="entity-logo-tile" key={v.name} href={v.href} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${v.name} website (opens in a new tab)`}>
                <span className={`entity-logo-art logo-${v.logo.split(".")[0]}`}><img src={`/brands/${v.logo}`} alt={v.name==="Kay Kay Pathways"?"INVIKTUS logo":`${v.name} logo`}/></span>
                <span className="entity-logo-name">{v.name}</span>
              </a>)}
            </div>
          </div>
        </div>
        <div className="entrance-footer">
          <a href="#entities" className="entrance-button" onClick={event=>{event.preventDefault();reveal("entities");}}>Explore entities</a>
          <a href="#products" className="entrance-button entrance-secondary" onClick={event=>{event.preventDefault();reveal("products");}}>Our technology products</a>
        </div>
      </div>
      <noscript><style>{'.opening-stage{display:none!important}.welcome-view{display:grid!important}'}</style></noscript>
    </div>
  </section>;
}
