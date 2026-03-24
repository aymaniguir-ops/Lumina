"use client"
import { useSession, signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useCallback } from "react"
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion"
import { gsap } from "gsap"
import Particles from "@tsparticles/react"
import { loadSlim } from "@tsparticles/slim"
import type { Engine } from "@tsparticles/engine"

// ── Design tokens ──────────────────────────────────────
const C = {
  bg:"#060608", s1:"#0D0D10", s2:"#121215", b1:"#1C1C22", b2:"#28282F",
  accent:"#2997FF", accentDim:"rgba(41,151,255,.13)", accentGlow:"rgba(41,151,255,.32)",
  white:"#F4F4F5", grey:"#71717A", grey2:"#3F3F46",
  pill:"rgba(255,255,255,.055)", pillB:"rgba(255,255,255,.10)",
}
const E = { out:[0.22,1,0.36,1] as const }
const FD = "var(--font-display)"
const FB = "var(--font-body)"

// ── Icons ──────────────────────────────────────────────
const IcBolt    = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
const IcShield  = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
const IcGlobe   = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><circle cx={12} cy={12} r={10}/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
const IcLock    = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
const IcCloud   = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>
const IcChart   = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
const IcUsers   = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
const IcSliders = ({s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>

// ── Logo ───────────────────────────────────────────────
function LuminaLogo({ h = 28 }: { h?: number }) {
  const s = h / 32
  return (
    <svg width={s*138} height={h} viewBox="0 0 138 32" fill="none">
      <path d="M13 2L22.5 7V17L13 22L3.5 17V7L13 2Z" fill={C.accent} fillOpacity=".18" stroke={C.accent} strokeWidth="1.3"/>
      <path d="M14.8 8L10.2 14.5H13.5L11.2 20.5L17.8 13H14.2L16.5 8Z" fill={C.accent}/>
      <text x="30" y="22" fontFamily={FD} fontWeight="700" fontSize="17" letterSpacing="-0.04em" fill={C.white}>LUMINA</text>
    </svg>
  )
}

// ── Mouse glow ─────────────────────────────────────────
function MouseGlow() {
  const x = useMotionValue(-700); const y = useMotionValue(-700)
  const sx = useSpring(x,{stiffness:55,damping:18}); const sy = useSpring(y,{stiffness:55,damping:18})
  useEffect(() => {
    const fn = (e:MouseEvent) => { x.set(e.clientX); y.set(e.clientY) }
    window.addEventListener("mousemove",fn); return () => window.removeEventListener("mousemove",fn)
  },[])
  return <motion.div style={{ position:"fixed",top:0,left:0,pointerEvents:"none",zIndex:2,width:640,height:640,borderRadius:"50%",background:"radial-gradient(circle,rgba(41,151,255,.07) 0%,transparent 65%)",x:sx,y:sy,translateX:"-50%",translateY:"-50%" }}/>
}

// ── tsParticles ────────────────────────────────────────
function BgParticles() {
  const init = useCallback(async(e:Engine) => { await loadSlim(e) },[])
  return (
    <Particles id="tsparticles" init={init} style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none"}} options={{
      background:{color:{value:"transparent"}},
      fpsLimit:60,
      interactivity:{events:{onHover:{enable:true,mode:"grab"},onClick:{enable:true,mode:"push"}},modes:{grab:{distance:160,links:{opacity:0.35}},push:{quantity:2}}},
      particles:{
        color:{value:"#2997FF"},links:{color:"#2997FF",distance:140,enable:true,opacity:.07,width:1},
        move:{enable:true,speed:0.4,outModes:{default:"bounce"}},
        number:{density:{enable:true,area:900},value:50},
        opacity:{value:{min:.04,max:.22},animation:{enable:true,speed:0.4}},
        shape:{type:"circle"},size:{value:{min:1,max:2.5}},
      },detectRetina:true,
    }}/>
  )
}

// ── Animated counter ───────────────────────────────────
function Counter({ to, suffix="" }: { to:number; suffix?:string }) {
  const [v,setV] = useState(0); const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if(!e.isIntersecting) return; obs.disconnect()
      const start=Date.now(); const dur=2000
      const tick=() => {
        const p = Math.min((Date.now()-start)/dur,1)
        const eased = 1-Math.pow(2,-10*p)
        setV(Math.floor(eased*to))
        if(p<1) requestAnimationFrame(tick); else setV(to)
      }
      requestAnimationFrame(tick)
    },{threshold:.5})
    if(ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  },[to])
  return <span ref={ref}>{v.toLocaleString("fr-FR")}{suffix}</span>
}

// ── Features data ──────────────────────────────────────
const FEATURES = [
  {Icon:IcBolt,    label:"Détection < 2ms",    desc:"Chaque paquet analysé en temps réel. Aucune fenêtre d'exposition."},
  {Icon:IcShield,  label:"Zero-Day Shield",     desc:"Signatures IA mises à jour toutes les 30s. Menaces inconnues bloquées."},
  {Icon:IcGlobe,   label:"IA souveraine",       desc:"2 milliards d'événements. Hébergé en EU. RGPD natif, zéro transfert."},
  {Icon:IcSliders, label:"Contrôle granulaire", desc:"Politiques par rôle, ressource, horaire. Zéro sur-permission."},
  {Icon:IcCloud,   label:"Cloud natif",         desc:"AWS, GCP, Azure, on-premise. Déploiement en 8 minutes via CLI."},
  {Icon:IcChart,   label:"Rapports vivants",    desc:"Dashboards temps réel + exports PDF automatiques hebdomadaires."},
  {Icon:IcLock,    label:"Zero Trust",          desc:"Chaque session vérifiée. La confiance implicite n'existe pas."},
  {Icon:IcUsers,   label:"Multi-équipes",       desc:"SSO, audit trail complet, rôles personnalisés. RSSI serein."},
]

// ── Carousel cards ─────────────────────────────────────
const CARDS = [
  {num:"01",title:"Détection < 2ms",   desc:"Zéro fenêtre d'exposition.",             bg:"#070D1A",acc:"#2997FF",rot:-6,h:270},
  {num:"02",title:"Zero-Day Shield",   desc:"Bloqué avant le premier impact.",         bg:"#071408",acc:"#34D399",rot:5, h:310},
  {num:"03",title:"IA souveraine",     desc:"2Md d'événements. EU uniquement.",        bg:"#0F0718",acc:"#A78BFA",rot:-3,h:250},
  {num:"04",title:"Zero Trust",        desc:"Chaque session vérifiée.",                bg:"#150D02",acc:"#FBBF24",rot:7, h:295},
  {num:"05",title:"Cloud natif",       desc:"Déploiement en 8 minutes via CLI.",       bg:"#04101A",acc:"#38BDF8",rot:-4,h:260},
  {num:"06",title:"Multi-équipes",     desc:"SSO, audit trail, rôles sur mesure.",     bg:"#14040D",acc:"#F472B6",rot:3, h:285},
]
const CARD_ICONS: Record<string,()=>JSX.Element> = {
  "01":()=><IcBolt/>, "02":()=><IcShield/>, "03":()=><IcGlobe/>,
  "04":()=><IcLock/>, "05":()=><IcCloud/>,  "06":()=><IcUsers/>,
}

function CarouselCard({ card }: { card:typeof CARDS[0] }) {
  const [hov,setH] = useState(false); const Icon = CARD_ICONS[card.num]
  return (
    <motion.div
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
      animate={{rotate:hov?0:card.rot,y:hov?-22:0,scale:hov?1.07:1,
        boxShadow:hov?`0 44px 100px rgba(0,0,0,.8),0 0 0 1px ${card.acc}70,0 0 80px ${card.acc}18`:`0 12px 32px rgba(0,0,0,.55)`}}
      transition={{duration:.4,ease:E.out}}
      style={{flexShrink:0,width:200,height:card.h,borderRadius:22,background:card.bg,
        border:`1px solid ${card.acc}22`,padding:"24px 20px",display:"flex",flexDirection:"column",
        justifyContent:"space-between",cursor:"default",position:"relative",overflow:"hidden",transformOrigin:"bottom center"}}
    >
      <div style={{position:"absolute",top:-40,right:-40,width:140,height:140,borderRadius:"50%",background:`radial-gradient(circle,${card.acc}28 0%,transparent 70%)`,opacity:hov?1:.45,transition:"opacity .35s",pointerEvents:"none"}}/>
      <div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <span style={{fontFamily:FB,fontSize:10,fontWeight:700,color:card.acc,letterSpacing:".14em"}}>{card.num}</span>
          <div style={{width:32,height:32,borderRadius:9,background:`${card.acc}18`,border:`1px solid ${card.acc}32`,display:"flex",alignItems:"center",justifyContent:"center",color:card.acc}}><Icon/></div>
        </div>
        <p style={{fontFamily:FD,fontWeight:700,fontSize:19,color:"#F4F4F5",letterSpacing:"-.03em",lineHeight:1.15,marginBottom:10}}>{card.title}</p>
        <p style={{fontFamily:FB,fontSize:12,color:"rgba(244,244,245,.38)",lineHeight:1.65}}>{card.desc}</p>
      </div>
      <div style={{height:2,borderRadius:99,background:`linear-gradient(90deg,${card.acc},${card.acc}00)`,opacity:hov?1:.28,transition:"opacity .35s"}}/>
    </motion.div>
  )
}

function Carousel() {
  const [paused,setP]=useState(false); const [offset,setO]=useState(0)
  const raf=useRef<number>(0); const last=useRef<number>(0)
  const TOTAL=220*CARDS.length; const items=[...CARDS,...CARDS,...CARDS]
  useEffect(()=>{
    const tick=(t:number)=>{
      const dt=last.current?Math.min(t-last.current,50):16; last.current=t
      if(!paused) setO(o=>{const n=o+.62*(dt/16);return n>=TOTAL?n-TOTAL:n})
      raf.current=requestAnimationFrame(tick)
    }
    raf.current=requestAnimationFrame(tick); return ()=>cancelAnimationFrame(raf.current)
  },[paused,TOTAL])
  return (
    <div style={{borderTop:`1px solid ${C.b1}`,borderBottom:`1px solid ${C.b1}`,padding:"72px 0 84px",overflow:"hidden",background:C.bg,position:"relative",zIndex:10}}
      onMouseEnter={()=>setP(true)} onMouseLeave={()=>setP(false)}>
      <p style={{fontFamily:FB,fontSize:11,letterSpacing:".13em",color:C.accent,textTransform:"uppercase",fontWeight:600,textAlign:"center",marginBottom:52}}>Ce que Lumina défend</p>
      <div style={{position:"absolute",top:0,left:0,bottom:0,width:"clamp(80px,10vw,160px)",background:`linear-gradient(90deg,${C.bg},transparent)`,zIndex:3,pointerEvents:"none"}}/>
      <div style={{position:"absolute",top:0,right:0,bottom:0,width:"clamp(80px,10vw,160px)",background:`linear-gradient(270deg,${C.bg},transparent)`,zIndex:3,pointerEvents:"none"}}/>
      <div style={{display:"flex",gap:20,width:"max-content",transform:`translateX(-${offset}px)`,paddingLeft:80,alignItems:"flex-end",willChange:"transform"}}>
        {items.map((c,i)=><CarouselCard key={i} card={c}/>)}
      </div>
    </div>
  )
}

// ── FAQ ────────────────────────────────────────────────
const FAQS = [
  {q:"Comment Lumina détecte-t-il les menaces inconnues ?",a:"Nos modèles analysent les comportements réseau, pas les signatures statiques. Une anomalie — même sans CVE — déclenche immédiatement alerte et blocage."},
  {q:"En combien de temps peut-on déployer ?",a:"8 minutes en moyenne via CLI, Terraform ou agent léger. Nos ingénieurs vous accompagnent sans surcoût."},
  {q:"Mes données restent-elles en Europe ?",a:"Sans exception. Datacenters en France et Allemagne, certifiés ISO 27001 et HDS. RGPD garanti contractuellement."},
  {q:"Qu'est-ce qui différencie Lumina de CrowdStrike ?",a:"Pas d'agent lourd, pas de contrat annuel forcé, pas d'onboarding de 3 semaines. Même niveau de protection, fraction du coût et de la complexité."},
]

// ── Main landing page ──────────────────────────────────
export default function LandingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const h1Ref  = useRef<HTMLHeadingElement>(null)
  const subRef = useRef<HTMLParagraphElement>(null)
  const [menuOpen, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [faqOpen, setFaq] = useState<number|null>(null)
  const { scrollY } = { scrollY: useMotionValue(0) }

  // Redirect if logged in
  useEffect(() => { if (status === "authenticated") router.push("/dashboard") },[status])

  // Scroll listener
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24)
    window.addEventListener("scroll", fn); return () => window.removeEventListener("scroll", fn)
  },[])

  // GSAP hero reveal
  useEffect(() => {
    if (!h1Ref.current || !subRef.current) return
    const tl = gsap.timeline({ delay:.25 })
    tl.fromTo(h1Ref.current,  {y:60,opacity:0,rotationX:15},{y:0,opacity:1,rotationX:0,duration:1,ease:"power4.out"})
      .fromTo(subRef.current, {y:40,opacity:0,rotationX:10},{y:0,opacity:1,rotationX:0,duration:.85,ease:"power3.out"},"-=.55")
  },[])

  if (status === "loading") {
    return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:C.bg}}>
      <motion.div animate={{rotate:360}} transition={{repeat:Infinity,duration:1,ease:"linear"}} style={{width:32,height:32,borderRadius:"50%",border:`2px solid ${C.b2}`,borderTopColor:C.accent}}/>
    </div>
  }

  return (
    <div style={{background:C.bg,minHeight:"100vh",position:"relative"}}>
      <div className="grain-overlay" aria-hidden/>

      {/* Ambient mesh */}
      <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none",overflow:"hidden"}}>
        <div style={{position:"absolute",top:"-20%",right:"-8%",width:800,height:800,borderRadius:"50%",background:"radial-gradient(circle,rgba(41,151,255,.065) 0%,transparent 65%)",filter:"blur(50px)"}}/>
        <div style={{position:"absolute",bottom:"-15%",left:"-8%",width:600,height:600,borderRadius:"50%",background:"radial-gradient(circle,rgba(99,51,255,.048) 0%,transparent 65%)",filter:"blur(60px)"}}/>
        <div style={{position:"absolute",inset:0,backgroundImage:`linear-gradient(${C.b1} 1px,transparent 1px),linear-gradient(90deg,${C.b1} 1px,transparent 1px)`,backgroundSize:"72px 72px",opacity:.22}}/>
      </div>

      <BgParticles/>
      <MouseGlow/>

      {/* ── HEADER ─────────────────────────────────── */}
      <motion.header initial={{opacity:0,y:-14}} animate={{opacity:1,y:0}} transition={{duration:.65,ease:E.out}}
        style={{position:"fixed",top:0,left:0,right:0,zIndex:300,height:56,display:"flex",alignItems:"center",
          justifyContent:"space-between",padding:"0 clamp(18px,4vw,52px)",
          background:scrolled?"rgba(6,6,8,.96)":"rgba(6,6,8,.72)",
          backdropFilter:"blur(24px)",borderBottom:`1px solid ${scrolled?C.b2:C.b1}`,
          transition:"background .35s,border-color .35s"}}>
        <nav style={{display:"flex",gap:32}}>
          {["Features","Pricing","FAQ"].map(item=>(
            <motion.a key={item} href={`#${item.toLowerCase()}`} whileHover={{color:C.white}}
              style={{fontFamily:FB,fontSize:13.5,fontWeight:400,color:C.grey,letterSpacing:"-.01em",transition:"color .2s"}}>
              {item}
            </motion.a>
          ))}
        </nav>

        <a href="#" style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)"}}>
          <LuminaLogo h={26}/>
        </a>

        <motion.button onClick={()=>signIn("google",{callbackUrl:"/dashboard"})}
          whileHover={{scale:1.04,boxShadow:`0 6px 28px ${C.accentGlow}`}} whileTap={{scale:.97}}
          style={{padding:"8px 20px",background:C.accent,color:"#fff",border:"none",borderRadius:100,
            fontSize:13,fontWeight:600,fontFamily:FB,letterSpacing:"-.01em",
            boxShadow:`0 2px 16px ${C.accentGlow}`,cursor:"pointer"}}>
          Commencer →
        </motion.button>
      </motion.header>

      <main style={{paddingTop:56,position:"relative",zIndex:5}}>

        {/* ── HERO ─────────────────────────────────── */}
        <section id="home" style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",
          justifyContent:"center",textAlign:"center",padding:"130px clamp(20px,5vw,52px) 110px",position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",inset:0,pointerEvents:"none",background:`radial-gradient(ellipse 80% 60% at 50% 40%,transparent 20%,${C.bg} 88%)`}}/>

          {/* Badge */}
          <motion.div initial={{opacity:0,scale:.88,y:10}} animate={{opacity:1,scale:1,y:0}} transition={{duration:.55,delay:.12,ease:E.out}}
            style={{display:"inline-flex",alignItems:"center",gap:8,marginBottom:32,padding:"6px 14px",borderRadius:99,
              border:`1px solid ${C.accentDim}`,background:"rgba(41,151,255,.05)"}}>
            <span style={{width:6,height:6,borderRadius:"50%",background:C.accent,display:"block"}} className="animate-pulse-dot"/>
            <span style={{fontFamily:FB,fontSize:12,color:C.accent,fontWeight:500,letterSpacing:".05em"}}>
              Actif sur 3 200+ infrastructures · 0 breach
            </span>
          </motion.div>

          <h1 ref={h1Ref} style={{fontFamily:FD,fontWeight:800,fontSize:"clamp(48px,8vw,104px)",letterSpacing:"-.04em",lineHeight:.94,margin:"0 0 4px",opacity:0,perspective:800}}>
            <span className="shimmer-text">Lumina.</span>
          </h1>
          <p ref={subRef} style={{fontFamily:FD,fontWeight:400,fontStyle:"italic",fontSize:"clamp(48px,8vw,104px)",letterSpacing:"-.04em",lineHeight:.94,color:C.grey,margin:"0 0 28px",opacity:0,perspective:800}}>
            Cybersecurity, refined.
          </p>

          <motion.p initial={{opacity:0}} animate={{opacity:1}} transition={{delay:.7,duration:.7}}
            style={{fontFamily:FB,fontSize:"clamp(15px,1.8vw,18px)",color:C.grey2,marginBottom:52,maxWidth:500,lineHeight:1.72,letterSpacing:"-.01em"}}>
            Arrêtez de réagir aux incidents.<br/>Lumina les neutralise avant qu'ils existent.
          </motion.p>

          <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.82,duration:.6,ease:E.out}}
            style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center",marginBottom:88}}>
            <motion.button onClick={()=>signIn("google",{callbackUrl:"/dashboard"})}
              whileHover={{scale:1.05,boxShadow:`0 12px 52px rgba(41,151,255,.58)`}} whileTap={{scale:.97}}
              style={{padding:"15px 36px",background:C.accent,color:"#fff",border:"none",borderRadius:100,
                fontSize:15,fontWeight:600,fontFamily:FB,letterSpacing:"-.01em",
                boxShadow:`0 4px 24px ${C.accentGlow}`,cursor:"pointer"}}>
              Démarrer gratuitement
            </motion.button>
            <motion.button whileHover={{scale:1.04,background:"rgba(255,255,255,.09)"}} whileTap={{scale:.97}}
              onClick={()=>document.getElementById("features")?.scrollIntoView({behavior:"smooth"})}
              style={{padding:"15px 36px",background:C.pill,color:C.white,border:`1px solid ${C.pillB}`,
                borderRadius:100,fontSize:15,fontWeight:500,fontFamily:FB,letterSpacing:"-.01em",cursor:"pointer"}}>
              Voir les fonctionnalités →
            </motion.button>
          </motion.div>

          {/* Spline */}
          <motion.div initial={{opacity:0,y:52,scale:.95}} animate={{opacity:1,y:0,scale:1}} transition={{duration:1.05,delay:.9,ease:E.out}}
            style={{width:"min(980px,92vw)",height:"clamp(340px,48vw,560px)",borderRadius:20,border:`1px solid ${C.b1}`,
              overflow:"hidden",position:"relative",boxShadow:`0 0 130px rgba(41,151,255,.10),0 60px 140px rgba(0,0,0,.75)`}}>
            <div style={{position:"absolute",top:0,left:"6%",right:"6%",height:1,background:`linear-gradient(90deg,transparent,${C.accent},transparent)`,zIndex:4}}/>
            <div style={{position:"absolute",top:0,left:0,right:0,height:36,background:"rgba(6,6,8,.95)",borderBottom:`1px solid ${C.b1}`,display:"flex",alignItems:"center",gap:6,padding:"0 14px",zIndex:5}}>
              {["#FF5F57","#FFBD2E","#28CA41"].map(c=><div key={c} style={{width:9,height:9,borderRadius:"50%",background:c}}/>)}
              <div style={{flex:1,margin:"0 14px",height:20,borderRadius:6,background:C.s2,border:`1px solid ${C.b1}`,display:"flex",alignItems:"center",padding:"0 10px",gap:6}}>
                <svg width={8} height={8} viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth={2.5}><circle cx={11} cy={11} r={8}/><path d="M21 21l-4.35-4.35"/></svg>
                <span style={{fontFamily:"monospace",fontSize:10.5,color:C.grey2}}>app.lumina.ai/dashboard</span>
              </div>
            </div>
            <iframe src="https://my.spline.design/autolayoutcardscopycopy-Z1APu31THkdDh2sEhcf1Kf05-Y4b/" frameBorder="0" width="100%" height="100%" style={{display:"block",marginTop:36,height:"calc(100% - 36px)"}} allow="autoplay" title="Lumina 3D"/>
            <div style={{position:"absolute",bottom:0,left:0,right:0,height:52,background:`linear-gradient(transparent,${C.bg})`,zIndex:5,pointerEvents:"none"}}/>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:1.2,duration:.7}}
            style={{display:"flex",gap:"clamp(28px,5vw,80px)",marginTop:60,flexWrap:"wrap",justifyContent:"center"}}>
            {[{to:2,suf:"ms",label:"Temps de détection",pre:"< "},{to:9999,suf:"%",label:"Disponibilité SLA",pre:"99."},{to:3200,suf:"+",label:"Infras protégées",pre:""},{to:0,suf:"",label:"Breach client 2026",pre:""}]
              .map((s,i)=>(
                <div key={i} style={{textAlign:"center"}}>
                  <div style={{fontFamily:FD,fontWeight:800,fontSize:"clamp(22px,2.8vw,36px)",color:C.white,letterSpacing:"-.04em",lineHeight:1}}>
                    {s.pre}<Counter to={s.to} suffix={s.suf}/>
                  </div>
                  <div style={{fontFamily:FB,fontSize:12,color:C.grey,marginTop:6,letterSpacing:".02em"}}>{s.label}</div>
                </div>
              ))}
          </motion.div>
        </section>

        {/* ── CAROUSEL ─────────────────────────────── */}
        <Carousel/>

        {/* ── FEATURES ─────────────────────────────── */}
        <section id="features" style={{padding:"110px clamp(20px,4vw,52px)",maxWidth:1200,margin:"0 auto",position:"relative",zIndex:10}}>
          <motion.div initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.65,ease:E.out}} style={{textAlign:"center",marginBottom:64}}>
            <p style={{fontFamily:FB,fontSize:11,letterSpacing:".13em",color:C.accent,textTransform:"uppercase",fontWeight:600,marginBottom:14}}>Pourquoi Lumina</p>
            <h2 style={{fontFamily:FD,fontWeight:800,fontSize:"clamp(28px,4.5vw,56px)",letterSpacing:"-.04em",color:C.white,lineHeight:1}}>
              Conçu pour que vous<br/>n'ayez jamais à y penser.
            </h2>
          </motion.div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:14}}>
            {FEATURES.map(({Icon,label,desc},i)=>{
              const [h,setH]=useState(false)
              return (
                <motion.div key={label} initial={{opacity:0,y:28}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.6,delay:i*.06,ease:E.out}}
                  onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
                  style={{padding:"24px 20px",background:h?C.s2:"transparent",border:`1px solid ${h?C.b2:C.b1}`,borderRadius:16,
                    display:"flex",flexDirection:"column",gap:14,cursor:"default",position:"relative",overflow:"hidden",
                    transition:"background .25s,border-color .25s,transform .3s",transform:h?"translateY(-5px)":"translateY(0)"}}>
                  {h&&<div style={{position:"absolute",top:0,left:"8%",right:"8%",height:1,background:`linear-gradient(90deg,transparent,${C.accent},transparent)`}}/>}
                  <div style={{width:38,height:38,borderRadius:10,background:h?C.accentDim:C.s1,border:`1px solid ${h?C.accentDim:C.b1}`,display:"flex",alignItems:"center",justifyContent:"center",color:h?C.accent:C.grey,transition:"all .25s"}}>
                    <Icon/>
                  </div>
                  <div style={{fontFamily:FD,fontWeight:700,fontSize:15,color:C.white,letterSpacing:"-.02em"}}>{label}</div>
                  <div style={{fontFamily:FB,fontSize:13,color:C.grey,lineHeight:1.7,letterSpacing:"-.01em"}}>{desc}</div>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* ── CTA BAND ─────────────────────────────── */}
        <section style={{padding:"80px clamp(20px,4vw,52px)",position:"relative",zIndex:10}}>
          <motion.div initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.65,ease:E.out}}
            style={{maxWidth:680,margin:"0 auto",textAlign:"center",padding:"56px 48px",background:C.s1,borderRadius:24,border:`1px solid rgba(41,151,255,.2)`,position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",top:0,left:"10%",right:"10%",height:1,background:`linear-gradient(90deg,transparent,${C.accent},transparent)`}}/>
            <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse 60% 40% at 50% 0%,rgba(41,151,255,.07),transparent)",pointerEvents:"none"}}/>
            <p style={{fontFamily:FB,fontSize:11,letterSpacing:".13em",color:C.accent,textTransform:"uppercase",fontWeight:600,marginBottom:16}}>Accès gratuit</p>
            <h2 style={{fontFamily:FD,fontWeight:800,fontSize:"clamp(24px,3.5vw,44px)",letterSpacing:"-.04em",color:C.white,lineHeight:1.05,marginBottom:14}}>
              Protégez votre infrastructure<br/>dès aujourd'hui.
            </h2>
            <p style={{fontFamily:FB,fontSize:14,color:C.grey,lineHeight:1.7,marginBottom:32,maxWidth:460,margin:"0 auto 32px"}}>
              Scanner de vulnérabilités, monitoring temps réel, rapports PDF. Gratuit, sans carte bancaire.
            </p>
            <motion.button onClick={()=>signIn("google",{callbackUrl:"/dashboard"})}
              whileHover={{scale:1.05,boxShadow:`0 12px 52px rgba(41,151,255,.55)`}} whileTap={{scale:.97}}
              style={{padding:"14px 36px",background:C.accent,color:"#fff",border:"none",borderRadius:100,fontSize:15,fontWeight:600,fontFamily:FB,letterSpacing:"-.01em",boxShadow:`0 4px 24px ${C.accentGlow}`,cursor:"pointer"}}>
              Continuer avec Google
            </motion.button>
          </motion.div>
        </section>

        {/* ── FAQ ──────────────────────────────────── */}
        <section id="faq" style={{padding:"60px clamp(20px,4vw,52px) 140px",position:"relative",zIndex:10}}>
          <motion.div initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.65,ease:E.out}} style={{textAlign:"center",marginBottom:56}}>
            <p style={{fontFamily:FB,fontSize:11,letterSpacing:".13em",color:C.accent,textTransform:"uppercase",fontWeight:600,marginBottom:14}}>FAQ</p>
            <h2 style={{fontFamily:FD,fontWeight:800,fontSize:"clamp(26px,4.5vw,52px)",letterSpacing:"-.04em",color:C.white,lineHeight:1}}>
              Vos questions,<br/>nos réponses directes.
            </h2>
          </motion.div>
          <div style={{maxWidth:580,margin:"0 auto",display:"flex",flexDirection:"column",gap:8}}>
            {FAQS.map((f,i)=>(
              <motion.div key={i} initial={{opacity:0,y:16}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{duration:.5,delay:i*.08,ease:E.out}}>
                <motion.button onClick={()=>setFaq(faqOpen===i?null:i)} whileHover={{background:C.s2}}
                  style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,padding:"16px 18px",background:C.s1,border:`1px solid ${faqOpen===i?C.b2:C.b1}`,borderRadius:faqOpen===i?"14px 14px 0 0":14,cursor:"pointer",textAlign:"left",transition:"all .2s"}}>
                  <span style={{fontFamily:FB,fontSize:14,fontWeight:500,color:C.white,letterSpacing:"-.01em"}}>{f.q}</span>
                  <motion.span animate={{rotate:faqOpen===i?45:0}} transition={{duration:.22}} style={{flexShrink:0,color:C.grey,fontSize:20,fontWeight:300}}>+</motion.span>
                </motion.button>
                <AnimatePresence>
                  {faqOpen===i&&(
                    <motion.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} transition={{duration:.3,ease:E.out}} style={{overflow:"hidden"}}>
                      <div style={{padding:"14px 18px 18px",fontFamily:FB,fontSize:14,lineHeight:1.75,color:C.grey,background:C.s1,border:`1px solid ${C.b2}`,borderTop:"none",borderRadius:"0 0 14px 14px"}}>{f.a}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </section>
      </main>

      {/* ── FOOTER ───────────────────────────────────── */}
      <footer style={{borderTop:`1px solid ${C.b1}`,padding:"28px clamp(20px,4vw,52px)",background:C.s1,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:16,position:"relative",zIndex:10}}>
        <LuminaLogo h={22}/>
        <span style={{fontFamily:FB,fontSize:12,color:C.grey2}}>© 2026 Lumina. Tous droits réservés.</span>
        <div style={{display:"flex",gap:24}}>
          {["Privacy","Terms","Contact"].map(l=>(
            <motion.a key={l} href="#" whileHover={{color:C.white}} style={{fontFamily:FB,fontSize:13,color:C.grey2,letterSpacing:"-.01em"}}>{l}</motion.a>
          ))}
        </div>
      </footer>
    </div>
  )
}
