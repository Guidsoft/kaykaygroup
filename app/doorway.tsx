"use client";
import { useEffect, useRef, useState } from "react";
import { verticals } from "./data";

type EntrancePhase = "ready" | "opening" | "open";

export default function Doorway() {
  const [phase,setPhase]=useState<EntrancePhase>("ready");
  const [motionReduced,setMotionReduced]=useState(false);
  const stageRef=useRef<HTMLDivElement>(null);
  const filmRef=useRef<HTMLVideoElement>(null);
  const skipRequested=useRef(false);
  const revealTarget=useRef<"entities"|"products"|null>(null);

  useEffect(()=>{
    const stage=stageRef.current;
    if(!stage) return;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped=false;
    let started=false;
    let observer:IntersectionObserver|undefined;
    const start=()=>{
      if(started||stopped||skipRequested.current) return;
      started=true;
      observer?.disconnect();
      // The muted film is preloaded; the opening phase starts playback.
      if(stopped||skipRequested.current) return;
      setPhase(motion.matches?"open":"opening");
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

  // A single continuous film keeps the hand, handle and door in the same
  // shot. Playback is muted, plays once, and never blocks the directory.
  useEffect(()=>{
    if(phase!=="opening")return;
    const film=filmRef.current;
    if(!film){setPhase("open");return;}
    let cancelled=false;
    film.currentTime=0;
    void film.play().catch(()=>{if(!cancelled)setPhase("open");});
    const timeout=setTimeout(()=>setPhase("open"),7500);
    return ()=>{cancelled=true;clearTimeout(timeout);film.pause();};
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
    if(filmRef.current)filmRef.current.currentTime=0;
    setPhase("opening");
  }

  return <section className="entrance" aria-labelledby="entrance-title">
    <div className="shell entrance-inner">
      <div className="entrance-intro">
        <h1 id="entrance-title">Open the door to <em>possibilities.</em></h1>
        <p>Building Businesses. Empowering Lives.</p>
      </div>
      <div className={`entrance-panel single-entrance phase-${phase}`}>
        <div className="opening-stage" inert={phase==="open"} aria-hidden={phase==="open"?true:undefined}>
          <div ref={stageRef} className="stage entities-stage" aria-hidden="true">
            <video ref={filmRef} className="welcome-film" muted playsInline preload="auto"
              poster="/experience/welcome-door-poster.webp"
              onTimeUpdate={event=>{
                // Reveal the actual choices as her hand opens to invite visitors,
                // rather than holding the final pose with an empty doorway.
                if(phase==="opening"&&event.currentTarget.currentTime>=2.35)setPhase("open");
              }}
              onEnded={()=>setPhase("open")} onError={()=>setPhase("open")}>
              <source src="/experience/welcome-door.mp4" type="video/mp4"/>
            </video>
          </div>
          <button type="button" onClick={()=>reveal("entities")} className="intro-control">Skip animation</button>
        </div>
        <div className="welcome-view" id="entities" aria-labelledby="entity-heading">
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
          <div className="welcome-portrait">
            <img src="/experience/entity-welcome-guide.webp" alt="Smiling young professional presenting the Kay Kay Group entities to her left" fetchPriority="high"/>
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
