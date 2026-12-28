"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AnimationEvent } from "react";
import { verticals } from "./data";

type EntrancePhase = "ready" | "opening" | "bridging" | "presenting" | "open";
const transitions=["fade","swivel","zoom","fly","wipe","float","flip","spin","grow"] as const;
const BRIDGE_MS=680;
const LEAD_MS=180;
const MOVE_MS=560;

export default function Doorway() {
  const [phase,setPhase]=useState<EntrancePhase>("ready");
  const [motionReduced,setMotionReduced]=useState(false);
  const [soundActive,setSoundActive]=useState(false);
  const stageRef=useRef<HTMLDivElement>(null);
  const filmRef=useRef<HTMLVideoElement>(null);
  const soundEnabledRef=useRef(false);
  const audioContextRef=useRef<AudioContext|null>(null);
  const chimeBufferRef=useRef<AudioBuffer|null>(null);
  const chimeRequestRef=useRef<Promise<ArrayBuffer|null>|null>(null);
  const activeChimeRef=useRef<AudioBufferSourceNode|null>(null);
  const replayIdRef=useRef(0);
  const galleryRef=useRef<HTMLDivElement>(null);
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
  // shot. Its synchronized foley track is muted unless explicitly enabled.
  useEffect(()=>{
    if(phase!=="opening")return;
    const film=filmRef.current;
    if(!film){stopSound();setPhase("open");return;}
    let cancelled=false;
    // An explicit replay already initiated playback within the user gesture.
    // Do not rewind the movie independently from its own embedded audio.
    void film.play().catch(()=>{if(!cancelled){stopSound();setPhase("open");}});
    const timeout=setTimeout(()=>{stopSound();setPhase("open");},7500);
    return ()=>{cancelled=true;clearTimeout(timeout);film.pause();};
  },[phase]);

  // Complete the final invitation pose before revealing the directory.
  // Keep the last video frame fully opaque underneath a single gallery dissolve.
  // Start the card animations only after that dissolve actually finishes.
  useLayoutEffect(()=>{
    if(phase!=="bridging")return;
    const gallery=galleryRef.current;
    if(!gallery){setPhase("presenting");return;}
    let finished=false;
    const finish=()=>{
      if(finished)return;
      finished=true;
      setPhase("presenting");
    };
    const onDissolveEnd=(event:globalThis.AnimationEvent)=>{
      if(event.target===gallery&&event.animationName==="gallery-dissolve")finish();
    };
    gallery.addEventListener("animationend",onDissolveEnd);
    const watchdog=setTimeout(finish,BRIDGE_MS+700);
    return ()=>{
      clearTimeout(watchdog);
      gallery.removeEventListener("animationend",onDissolveEnd);
    };
  },[phase]);

  // Anchor each incoming card at the visibly open doorway, then give it
  // its own path to its real grid slot. The order and count are data-driven.
  useLayoutEffect(()=>{
    if(phase!=="presenting")return;
    const grid=gridRef.current,origin=originRef.current;
    if(!grid||!origin){stopSound();setPhase("open");return;}
    const cards=Array.from(grid.querySelectorAll<HTMLElement>(".entity-logo-tile"));
    if(!cards.length){stopSound();setPhase("open");return;}
    const door=origin.getBoundingClientRect();
    const stagger=Math.min(420,Math.max(180,3400/Math.max(1,cards.length-1)));
    cards.forEach((card,index)=>{
      delete card.dataset.chimed;
      const rect=card.getBoundingClientRect();
      card.style.setProperty("--from-x",`${door.x-rect.x-rect.width/2}px`);
      card.style.setProperty("--from-y",`${door.y-rect.y-rect.height/2}px`);
      card.style.setProperty("--entry-delay",`${LEAD_MS+index*stagger}ms`);
      card.style.setProperty("--entry-duration",`${MOVE_MS}ms`);
    });
    let finished=false;
    const finish=()=>{
      if(finished)return;
      finished=true;
      stopSound();
      setPhase("open");
    };
    // The actual last-card animation end is authoritative. A fixed-duration
    // timer can get ahead of CSS when frames are delayed or the browser is busy.
    const last=cards[cards.length-1];
    const onFinalAnimationEnd=(event:globalThis.AnimationEvent)=>{
      if(event.target===last&&event.animationName.startsWith("entity-"))finish();
    };
    grid.addEventListener("animationend",onFinalAnimationEnd);
    grid.dataset.animate="true";
    const watchdog=setTimeout(finish,LEAD_MS+(cards.length-1)*stagger+MOVE_MS+2000);
    window.addEventListener("resize",finish);
    return ()=>{
      clearTimeout(watchdog);
      grid.removeEventListener("animationend",onFinalAnimationEnd);
      window.removeEventListener("resize",finish);
      delete grid.dataset.animate;
    };
  },[phase]);

  // The door's foley is embedded in the video so loading or buffering
  // can never make the latch precede the picture. Chimes follow each actual
  // CSS animationstart, not a separate guessed soundtrack timeline.
  function stopSound(){
    soundEnabledRef.current=false;
    if(filmRef.current)filmRef.current.muted=true;
    if(activeChimeRef.current){
      try{activeChimeRef.current.stop();}catch{}
      activeChimeRef.current=null;
    }
    setSoundActive(false);
  }

  function loadChime(){
    if(!chimeRequestRef.current){
      chimeRequestRef.current=fetch("/experience/entity-chime.wav")
        .then(response=>response.ok?response.arrayBuffer():null)
        .catch(()=>null);
    }
    return chimeRequestRef.current;
  }

  useEffect(()=>{
    // Warm the small one-shot sample without starting any audio playback.
    void loadChime();
    const stop=()=>{if(document.hidden)stopSound();};
    document.addEventListener("visibilitychange",stop);
    return ()=>{
      document.removeEventListener("visibilitychange",stop);
      if(activeChimeRef.current){try{activeChimeRef.current.stop();}catch{}}
      void audioContextRef.current?.close().catch(()=>{});
      audioContextRef.current=null;
      chimeBufferRef.current=null;
    };
  },[]);

  function prepareChime(){
    // Resume directly from the Replay with sound action, including on browsers
    // which otherwise block audio initiated by animation events.
    try{
      const context=audioContextRef.current??new AudioContext();
      audioContextRef.current=context;
      void context.resume().catch(()=>{});
      if(!chimeBufferRef.current){
        void loadChime().then(bytes=>{
          if(bytes&&audioContextRef.current===context){
            return context.decodeAudioData(bytes.slice(0)).then(buffer=>{
              if(audioContextRef.current===context)chimeBufferRef.current=buffer;
            });
          }
        }).catch(()=>{});
      }
    }catch{/* Unsupported audio context: the synchronized door foley still works. */}
  }

  function chimeForEntity(event:AnimationEvent<HTMLAnchorElement>){
    if(event.target!==event.currentTarget||!event.animationName.startsWith("entity-"))return;
    const card=event.currentTarget;
    if(phase!=="presenting"||!soundEnabledRef.current||card.dataset.chimed==="true")return;
    const context=audioContextRef.current,buffer=chimeBufferRef.current;
    if(!context||context.state!=="running"||!buffer)return;
    try{
      // Prevent accumulating overlapping chimes if more entities are added.
      if(activeChimeRef.current){try{activeChimeRef.current.stop();}catch{}}
      const source=context.createBufferSource(),gain=context.createGain();
      source.buffer=buffer;
      gain.gain.value=.50;
      source.connect(gain).connect(context.destination);
      activeChimeRef.current=source;
      source.onended=()=>{if(activeChimeRef.current===source)activeChimeRef.current=null;};
      source.start();
      card.dataset.chimed="true";
    }catch{/* A missing audio cue must never interrupt navigation. */}
  }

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
    const film=filmRef.current;
    const useSound=withSound&&!motionReduced;
    const replayId=++replayIdRef.current;
    if(useSound){
      soundEnabledRef.current=true;
      setSoundActive(true);
      prepareChime();
    }
    revealTarget.current=null;
    history.replaceState(null,"",location.pathname+location.search);
    if(film){
      film.currentTime=0;
      film.muted=!useSound;
      film.volume=.65;
      // Start within the actual click, so a browser with autoplay restrictions
      // permits the selected mode. The audio and picture share the media clock.
      void film.play().catch(()=>{
        if(replayId===replayIdRef.current&&useSound){
          stopSound();
          void film.play().catch(()=>setPhase("open"));
        }
      });
    }
    setPhase("opening");
  }

  return <section className="entrance" aria-labelledby="entrance-title">
    <div className="shell entrance-inner">
      <div className="entrance-intro">
        <h1 id="entrance-title">Open the door to <em>possibilities.</em></h1>
        <p>Building Businesses. Empowering Lives.</p>
      </div>
      <div className={`entrance-panel single-entrance phase-${phase}`}>
        <div className="entrance-stage-stack">
        <div className="opening-stage" inert={phase==="open"||phase==="presenting"||phase==="bridging"} aria-hidden={phase==="open"||phase==="presenting"||phase==="bridging"?true:undefined}>
          <div ref={stageRef} className="stage entities-stage" aria-hidden="true">
            <video ref={filmRef} className="welcome-film" muted={!soundActive} playsInline preload="auto"
              poster="/experience/welcome-door-poster.webp"
              onEnded={()=>{if(phase==="opening")setPhase(motionReduced?"open":"bridging");}} onError={()=>{stopSound();setPhase("open");}}>
              <source src="/experience/welcome-door.mp4?v=sync2" type="video/mp4"/>
            </video>
          </div>
          <div className="intro-controls">
            {soundActive&&<button type="button" onClick={stopSound} className="intro-control">Mute sound</button>}
            <button type="button" onClick={()=>reveal("entities")} className="intro-control">Skip animation</button>
          </div>
        </div>
        <div ref={galleryRef} className="welcome-view" id="entities" aria-labelledby="entity-heading" style={{"--bridge-duration":`${BRIDGE_MS}ms`} as React.CSSProperties}>
          <div className="entity-reveal-portal" aria-hidden="true"><span className="portal-origin" ref={originRef}/></div>
          <div className="welcome-directory">
            <div className="directory-title"><div><h2 id="entity-heading" tabIndex={-1}>Our Entities</h2><p>Select a logo to visit its website.</p></div>
              <div className="replay-controls">
                {soundActive&&<button type="button" className="replay-entrance sound-control" onClick={stopSound}>Mute sound</button>}
                {(phase==="bridging"||phase==="presenting")&&<button className="replay-entrance" type="button" onClick={()=>reveal("entities")}>Skip animation</button>}
                {phase==="open"&&!motionReduced&&<><button className="replay-entrance" type="button" onClick={()=>replay()}>Replay entrance</button><button className="replay-entrance sound-control" type="button" onClick={()=>replay(true)}>Replay with sound</button></>}
              </div>
            </div>
            <div ref={gridRef} className="entity-logo-grid" inert={phase==="bridging"||phase==="presenting"} aria-busy={phase==="bridging"||phase==="presenting"}>
              {verticals.map((v,index)=><a data-effect={transitions[index%transitions.length]} className="entity-logo-tile" onAnimationStart={chimeForEntity} key={v.name} href={v.href} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${v.name} website (opens in a new tab)`}>
                <span className={`entity-logo-art logo-${v.logo.split(".")[0]}`}><img src={`/brands/${v.logo}`} alt={v.name==="Kay Kay Pathways"?"INVIKTUS logo":`${v.name} logo`}/></span>
                <span className="entity-logo-name">{v.name}</span>
              </a>)}
            </div>
          </div>
          <div className="welcome-portrait">
            <img src="/experience/entity-welcome-guide.webp" alt="Young professional with a relaxed smile welcoming visitors to the Kay Kay Group entity gallery" fetchPriority="high"/>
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
