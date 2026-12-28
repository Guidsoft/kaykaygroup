"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { verticals } from "./data";

type EntrancePhase = "ready" | "opening" | "presenting" | "open";
const transitions=["fade","swivel","zoom","fly","wipe","float","flip","spin","grow"] as const;
const LEAD_MS=180;
const MOVE_MS=560;

export default function Doorway() {
  const [phase,setPhase]=useState<EntrancePhase>("ready");
  const [motionReduced,setMotionReduced]=useState(false);
  const [soundActive,setSoundActive]=useState(false);
  const stageRef=useRef<HTMLDivElement>(null);
  const filmRef=useRef<HTMLVideoElement>(null);
  const soundRef=useRef<HTMLAudioElement>(null);
  const gridRef=useRef<HTMLDivElement>(null);
  const originRef=useRef<HTMLSpanElement>(null);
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
      if(motion.matches){observer?.disconnect();started=true;stopSound();setPhase("open");}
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

  // Anchor each incoming card at the visibly open doorway, then give it
  // its own path to its real grid slot. The order and count are data-driven.
  useLayoutEffect(()=>{
    if(phase!=="presenting")return;
    const grid=gridRef.current,origin=originRef.current;
    if(!grid||!origin){setPhase("open");return;}
    const cards=Array.from(grid.querySelectorAll<HTMLElement>(".entity-logo-tile"));
    if(!cards.length){setPhase("open");return;}
    const door=origin.getBoundingClientRect();
    const stagger=Math.min(420,Math.max(180,3400/Math.max(1,cards.length-1)));
    cards.forEach((card,index)=>{
      const rect=card.getBoundingClientRect();
      card.style.setProperty("--from-x",`${door.x-rect.x-rect.width/2}px`);
      card.style.setProperty("--from-y",`${door.y-rect.y-rect.height/2}px`);
      card.style.setProperty("--entry-delay",`${LEAD_MS+index*stagger}ms`);
      card.style.setProperty("--entry-duration",`${MOVE_MS}ms`);
    });
    grid.dataset.animate="true";
    const finish=()=>{
      setPhase("open");
    };
    const timer=setTimeout(finish,LEAD_MS+(cards.length-1)*stagger+MOVE_MS+75);
    window.addEventListener("resize",finish);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener("resize",finish);
      delete grid.dataset.animate;
    };
  },[phase]);

  // The welcome sound is an opt-in, one-shot effect, never autoplayed.
  // Skipping, muting, reduced-motion changes and silent replay stop it.
  function stopSound(){
    const sound=soundRef.current;
    if(sound){sound.pause();sound.currentTime=0;}
    setSoundActive(false);
  }

  useEffect(()=>{
    const sound=soundRef.current;
    return ()=>sound?.pause();
  },[]);

  function reveal(target?:"entities"|"products"){
    stopSound();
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

  function replay(withSound=false){
    stopSound();
    if(withSound&&!motionReduced&&soundRef.current){
      const sound=soundRef.current;
      sound.volume=.65;
      sound.currentTime=0;
      setSoundActive(true);
      void sound.play().catch(()=>setSoundActive(false));
    }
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
        <audio ref={soundRef} src="/experience/welcome-sound.mp3" preload="metadata" onEnded={()=>setSoundActive(false)} onError={()=>setSoundActive(false)}/>
        <div className="opening-stage" inert={phase==="open"||phase==="presenting"} aria-hidden={phase==="open"||phase==="presenting"?true:undefined}>
          <div ref={stageRef} className="stage entities-stage" aria-hidden="true">
            <video ref={filmRef} className="welcome-film" muted playsInline preload="auto"
              poster="/experience/welcome-door-poster.webp"
              onTimeUpdate={event=>{
                // Once the door is open and she makes her invitation, each
                // real entity emerges from the doorway in its own transition.
                if(phase==="opening"&&event.currentTarget.currentTime>=3.25)setPhase(motionReduced?"open":"presenting");
              }}
              onEnded={()=>{if(phase==="opening")setPhase(motionReduced?"open":"presenting");}} onError={()=>setPhase("open")}>
              <source src="/experience/welcome-door.mp4" type="video/mp4"/>
            </video>
          </div>
          <div className="intro-controls">
            {soundActive&&<button type="button" onClick={stopSound} className="intro-control">Mute sound</button>}
            <button type="button" onClick={()=>reveal("entities")} className="intro-control">Skip animation</button>
          </div>
        </div>
        <div className="welcome-view" id="entities" aria-labelledby="entity-heading">
          <div className="entity-reveal-portal" aria-hidden="true"><span className="portal-origin" ref={originRef}/></div>
          <div className="welcome-directory">
            <div className="directory-title"><div><h2 id="entity-heading" tabIndex={-1}>Our Entities</h2><p>Select a logo to visit its website.</p></div>
              <div className="replay-controls">
                {soundActive&&<button type="button" className="replay-entrance sound-control" onClick={stopSound}>Mute sound</button>}
                {phase==="presenting"&&<button className="replay-entrance" type="button" onClick={()=>reveal("entities")}>Skip animation</button>}
                {phase==="open"&&!motionReduced&&<><button className="replay-entrance" type="button" onClick={()=>replay()}>Replay entrance</button><button className="replay-entrance sound-control" type="button" onClick={()=>replay(true)}>Replay with sound</button></>}
              </div>
            </div>
            <div ref={gridRef} className="entity-logo-grid" inert={phase==="presenting"} aria-busy={phase==="presenting"}>
              {verticals.map((v,index)=><a data-effect={transitions[index%transitions.length]} className="entity-logo-tile" key={v.name} href={v.href} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${v.name} website (opens in a new tab)`}>
                <span className={`entity-logo-art logo-${v.logo.split(".")[0]}`}><img src={`/brands/${v.logo}`} alt={v.name==="Kay Kay Pathways"?"INVIKTUS logo":`${v.name} logo`}/></span>
                <span className="entity-logo-name">{v.name}</span>
              </a>)}
            </div>
          </div>
          <div className="welcome-portrait">
            <img src="/experience/entity-welcome-guide.webp" alt="Young professional with a relaxed smile welcoming visitors to the Kay Kay Group entity gallery" fetchPriority="high"/>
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
