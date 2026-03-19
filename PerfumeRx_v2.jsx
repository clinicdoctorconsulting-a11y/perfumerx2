import React, { useState, useEffect, useCallback } from 'react';
import { Heart, X, Sparkles, User, Home, ChevronRight, RotateCcw, FlaskConical, Loader, AlertCircle, TrendingUp } from 'lucide-react';

// ────────────────────────────────────────────────────────────
//  CONFIGURATION — paste your deployed Apps Script URL here
// ────────────────────────────────────────────────────────────
const APPS_SCRIPT_URL = 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE';

// ────────────────────────────────────────────────────────────
//  Local storage helpers (session cache)
// ────────────────────────────────────────────────────────────
const SK = { ARCHETYPE: 'perfumerx:archetype', USER: 'perfumerx:user', USERID: 'perfumerx:userId' };

async function ls_get(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; }
}
async function ls_set(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); } catch {}
}
async function ls_del(key) {
  try { await window.storage.delete(key); } catch {}
}
async function clearLocalCache() {
  await Promise.all([ls_del(SK.ARCHETYPE), ls_del(SK.USER), ls_del(SK.USERID)]);
}

// ────────────────────────────────────────────────────────────
//  Google Sheets API client
// ────────────────────────────────────────────────────────────
const api = {
  async get(params) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`${APPS_SCRIPT_URL}?${qs}`);
    return res.json();
  },
  async post(body) {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json();
  },

  // Users
  getUser:      (userId)      => api.get({ action: 'getUser', userId }),
  saveUser:     (data)        => api.post({ action: 'saveUser', data }),

  // Archetypes
  getArchetype: (userId)      => api.get({ action: 'getArchetype', userId }),
  saveArchetype:(data)        => api.post({ action: 'saveArchetype', data }),

  // Wishlist
  getWishlist:  (userId)      => api.get({ action: 'getWishlist', userId }),
  saveWishlist: (data)        => api.post({ action: 'saveWishlist', data }),
  removeWishlist:(data)       => api.post({ action: 'removeWishlist', data }),

  // Perfumes & Recommendations
  getPerfumes:  ()            => api.get({ action: 'getPerfumes' }),
  getRecommendations:(userId) => api.get({ action: 'getRecommendations', userId }),
};

// ────────────────────────────────────────────────────────────
//  Quiz data
// ────────────────────────────────────────────────────────────
const questions = [
  {id:1,question:"How do you want to feel when you wear perfume?",options:[
    {text:"Radiant and effortlessly charming",scores:{girly:3,quiet:1}},
    {text:"Powerful in a quiet, refined way",scores:{oldMoney:3,quiet:1}},
    {text:"Like the best version of myself, nothing more",scores:{cool:3}},
    {text:"Wrapped in something impossibly soft",scores:{quiet:3,oldMoney:1}},
    {text:"Magnetic. Unforgettable.",scores:{femme:3,gourmand:1}},
    {text:"Warm, cozy, and completely myself",scores:{gourmand:3,girly:1}}
  ]},
  {id:2,question:"Pick a moment",options:[
    {text:"Garden party on a perfect spring afternoon",scores:{girly:3}},
    {text:"Private viewing at an art gallery",scores:{oldMoney:3}},
    {text:"Coffee in a minimalist café, people-watching",scores:{cool:3}},
    {text:"Reading by the fireplace in cashmere",scores:{quiet:3}},
    {text:"Cocktails in a velvet booth, low lighting",scores:{femme:3}},
    {text:"Baking at home while it rains outside",scores:{gourmand:3}}
  ]},
  {id:3,question:"When someone hugs you, you want them to think...",options:[
    {text:'"She smells like sunshine"',scores:{girly:3}},
    {text:'"That\'s expensive"',scores:{oldMoney:3}},
    {text:'"I can\'t place it, but it\'s perfect"',scores:{cool:3}},
    {text:'"She smells so elegant"',scores:{quiet:3}},
    {text:'"I need to know what that is"',scores:{femme:3}},
    {text:'"I want to stay here forever"',scores:{gourmand:3}}
  ]},
  {id:4,question:"Your signature look is...",options:[
    {text:"Soft, feminine, a little romantic",scores:{girly:2,quiet:1}},
    {text:"Timeless pieces, impeccable tailoring",scores:{oldMoney:3}},
    {text:"Clean lines, neutral palette, effortless",scores:{cool:3}},
    {text:"Understated luxury in every detail",scores:{quiet:3,oldMoney:1}},
    {text:"Bold, confident, a little dramatic",scores:{femme:3}},
    {text:"Cozy textures, warm colors, comfortable chic",scores:{gourmand:2,quiet:1}}
  ]},
  {id:5,question:"If your perfume were a fabric...",options:[
    {text:"Silk chiffon floating in the breeze",scores:{girly:3}},
    {text:"Fine wool with perfect structure",scores:{oldMoney:3}},
    {text:"Crisp linen, pressed and clean",scores:{cool:3}},
    {text:"The world's softest cashmere",scores:{quiet:3}},
    {text:"Rich velvet that catches the light",scores:{femme:3}},
    {text:"The coziest fleece you never want to take off",scores:{gourmand:2,quiet:1}}
  ]},
  {id:6,question:"You're most drawn to...",options:[
    {text:"Flowers and a hint of something sweet",scores:{girly:3}},
    {text:"Things that smell expensive and complex",scores:{oldMoney:3}},
    {text:"Scents that feel more like skin than perfume",scores:{cool:3}},
    {text:"Soft, powdery, enveloping warmth",scores:{quiet:3}},
    {text:"Dark, intense, boundary-pushing",scores:{femme:3}},
    {text:"Anything that smells like dessert",scores:{gourmand:3}}
  ]},
  {id:7,question:"How much sweetness can you handle?",options:[
    {text:"A little sweetness, but keep it fresh",scores:{girly:2,quiet:1}},
    {text:"Almost none—I like it sophisticated",scores:{oldMoney:2,cool:2}},
    {text:"Just barely there, if at all",scores:{cool:3}},
    {text:"Soft and subtle, never loud",scores:{quiet:3}},
    {text:"Sweet, but make it seductive",scores:{femme:3}},
    {text:"Give me all of it—unapologetically",scores:{gourmand:3}}
  ]},
  {id:8,question:"When you walk into a room, you want your scent to...",options:[
    {text:"Arrive with you, friendly and inviting",scores:{girly:2,quiet:1}},
    {text:"Command respect without trying",scores:{oldMoney:2,quiet:1}},
    {text:"Stay close, like a secret only you know",scores:{cool:3}},
    {text:"Whisper elegance to those nearby",scores:{quiet:3}},
    {text:"Announce you before you speak",scores:{femme:3}},
    {text:"Wrap everyone in a warm cloud",scores:{gourmand:2,femme:1}}
  ]},
  {id:9,question:"What's your ideal Saturday?",options:[
    {text:"Brunch with friends, farmers market, easy and bright",scores:{girly:2,cool:1}},
    {text:"Museum, lunch somewhere impeccable, evening at the theater",scores:{oldMoney:2,quiet:1}},
    {text:"Studio class, vintage shopping, dinner at that new minimal spot",scores:{cool:3}},
    {text:"Slow morning, good book, maybe a quiet dinner out",scores:{quiet:3}},
    {text:"Gallery opening, cocktails, wherever the night takes you",scores:{femme:3}},
    {text:"Cooking all day, candles lit, blankets everywhere",scores:{gourmand:2,girly:1}}
  ]},
  {id:10,question:"Pick a color palette",options:[
    {text:"Soft pinks, whites, gold accents",scores:{girly:3}},
    {text:"Deep greens, navy, burgundy, cream",scores:{oldMoney:3}},
    {text:"Whites, grays, black, natural wood",scores:{cool:3}},
    {text:"Beige, taupe, ivory, soft gray",scores:{quiet:3}},
    {text:"Black, deep red, plum, gold",scores:{femme:3}},
    {text:"Warm browns, caramel, cream, burnt orange",scores:{gourmand:2,quiet:1}}
  ]},
];

const profileDescriptions = {
  girly:    {name:"Girly Floral",    tagline:"Bright, romantic, impossibly charming",   description:"You're drawn to fragrances that feel like bottled optimism—soft florals kissed with brightness, sweetness that never overwhelms, and an overall feeling of approachable beauty.",    examples:"Byredo Flowerhead · Diptyque Eau Rose · Jo Malone Peony & Blush Suede · Delina by Parfums de Marly"},
  oldMoney: {name:"Old Money",       tagline:"Refined, intentional, quietly powerful",  description:"Your taste runs toward fragrances that whisper wealth and sophistication—complex compositions that unfold slowly, feel rooted in perfumery's grand tradition.",                      examples:"Roja Elixir Essence · Chanel No. 19 · Creed Aventus for Her · Guerlain Mitsouko · Hermès Calèche"},
  cool:     {name:"Effortlessly Cool",tagline:"Minimal, modern, impossibly you",        description:"You gravitate toward scents that feel more like skin than perfume—barely-there compositions that create an intimate aura rather than announcing themselves.",                          examples:"Le Labo Another 13 · Juliette Has a Gun Not a Perfume · Glossier You · Le Labo Santal 33 · Molecule 01"},
  quiet:    {name:"Quiet Luxury",    tagline:"Soft, elegant, expensively simple",       description:"You seek fragrances that envelop you like the world's softest cashmere—elegant, serene, and understated in their opulence. These scents don't shout; they whisper quality.",        examples:"Xerjoff Dama Bianca · Parfums de Marly Valaya · Armani Privé Pivoine Suzhou · Byredo Inflorescence"},
  femme:    {name:"Femme Fatale",    tagline:"Bold, magnetic, unforgettable",           description:"You're not here to blend in. You want fragrances that command attention—intense, sensual compositions with depth and drama. These scents linger long after you've left.",            examples:"Tom Ford Noir de Noir · Kilian Good Girl Gone Bad · MFK Grand Soir · Initio Oud for Greatness"},
  gourmand: {name:"Scrumptious Gourmand",tagline:"Sweet, cozy, deliciously indulgent", description:"You adore fragrances that smell unabashedly delicious—warm vanilla, rich caramel, sweet treats that wrap you in comfort. This is dessert in a bottle.",                             examples:"Mancera Roses Vanille · Kayali Vanilla 28 · By Kilian Love Don't Be Shy · Prada Candy · Mugler Angel"},
};

const archetypeColors = {
  girly:    {accent:'#E8A4B8',light:'rgba(232,164,184,0.1)'},
  oldMoney: {accent:'#7B9E6B',light:'rgba(123,158,107,0.1)'},
  cool:     {accent:'#8BAEC4',light:'rgba(139,174,196,0.1)'},
  quiet:    {accent:'#C4A882',light:'rgba(196,168,130,0.1)'},
  femme:    {accent:'#9B6B8A',light:'rgba(155,107,138,0.1)'},
  gourmand: {accent:'#C47B4A',light:'rgba(196,123,74,0.1)'},
};

// Fallback perfume images
const FALLBACK_IMAGES = {
  Floral:   'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&h=1200&fit=crop',
  Oriental: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&h=1200&fit=crop',
  Citrus:   'https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=800&h=1200&fit=crop',
  Powdery:  'https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=800&h=1200&fit=crop',
  Woody:    'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&h=1200&fit=crop',
  Gourmand: 'https://images.unsplash.com/photo-1616697819048-a9cdce3e9bce?w=800&h=1200&fit=crop',
  default:  'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&h=1200&fit=crop',
};
function perfumeImage(p) {
  return p.image || FALLBACK_IMAGES[p.family] || FALLBACK_IMAGES.default;
}

// ────────────────────────────────────────────────────────────
//  ROOT
// ────────────────────────────────────────────────────────────
export default function PerfumeRxApp() {
  const [appState, setAppState]   = useState('loading');
  const [view,     setView]       = useState('home');
  const [archetype,setArchetype]  = useState(null);
  const [userInfo, setUserInfo]   = useState(null);
  const [userId,   setUserId]     = useState(null);
  const [perfumes, setPerfumes]   = useState([]);
  const [apiReady, setApiReady]   = useState(APPS_SCRIPT_URL !== 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE');

  useEffect(() => {
    (async () => {
      const [cachedArchetype, cachedUser, cachedUserId] = await Promise.all([
        ls_get(SK.ARCHETYPE), ls_get(SK.USER), ls_get(SK.USERID)
      ]);
      if (cachedArchetype && cachedUser && cachedUserId) {
        setArchetype(cachedArchetype);
        setUserInfo(cachedUser);
        setUserId(cachedUserId);
        setAppState('app');
        if (apiReady) loadPerfumes();
      } else {
        setAppState('quiz');
      }
    })();
  }, []);

  const loadPerfumes = async () => {
    try {
      const res = await api.getPerfumes();
      if (res.perfumes?.length) setPerfumes(res.perfumes);
    } catch {}
  };

  const handleQuizComplete = async (archetypeResult, userData) => {
    const uid = 'u_' + Date.now() + '_' + Math.random().toString(36).substr(2,5);
    setArchetype(archetypeResult);
    setUserInfo(userData);
    setUserId(uid);
    await Promise.all([
      ls_set(SK.ARCHETYPE, archetypeResult),
      ls_set(SK.USER, userData),
      ls_set(SK.USERID, uid),
    ]);
    if (apiReady) {
      // Fire-and-forget to Google Sheets
      Promise.all([
        api.saveUser({ ...userData, userId: uid }),
        api.saveArchetype({ ...archetypeResult, userId: uid }),
      ]).catch(() => {});
      loadPerfumes();
    }
    setAppState('app');
    setView('home');
  };

  const handleRetakeQuiz = async () => {
    await clearLocalCache();
    setArchetype(null); setUserInfo(null); setUserId(null);
    setAppState('quiz');
  };

  if (appState === 'loading') return <LoadingScreen />;
  if (appState === 'quiz')    return <QuizFlow onComplete={handleQuizComplete} />;
  return (
    <MainApp
      view={view} setView={setView}
      archetype={archetype} userInfo={userInfo} userId={userId}
      perfumes={perfumes}
      apiReady={apiReady}
      onRetakeQuiz={handleRetakeQuiz}
    />
  );
}

// ────────────────────────────────────────────────────────────
//  LOADING
// ────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#0A0A0A'}}>
      <div style={{textAlign:'center'}}>
        <div style={{width:'1px',height:'80px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 28px'}}/>
        <p style={{color:'#D4C5A9',letterSpacing:'6px',fontSize:'11px',fontFamily:'Georgia,serif'}}>PERFUMERX</p>
        <div style={{marginTop:'20px',display:'flex',justifyContent:'center'}}>
          <Loader size={14} style={{color:'#6B6658',animation:'spin 1.5s linear infinite'}}/>
        </div>
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
//  QUIZ FLOW
// ────────────────────────────────────────────────────────────
function QuizFlow({ onComplete }) {
  const [step,      setStep]      = useState('intro');
  const [currentQ,  setCurrentQ]  = useState(0);
  const [answers,   setAnswers]   = useState({});
  const [userInfo,  setUserInfo]  = useState({firstName:'',lastName:'',email:'',country:''});
  const [animating, setAnimating] = useState(false);

  const handleAnswer = (scores) => {
    if (animating) return;
    const na = {...answers};
    Object.entries(scores).forEach(([k,v]) => { na[k]=(na[k]||0)+v; });
    setAnswers(na);
    setAnimating(true);
    setTimeout(() => {
      setAnimating(false);
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1);
      } else {
        const total = Object.values(na).reduce((s,v)=>s+v,0)||1;
        const pct   = {};
        Object.entries(na).forEach(([k,v])=>{ pct[k]=Math.round((v/total)*100); });
        const primary = Object.entries(pct).sort((a,b)=>b[1]-a[1])[0][0];
        onComplete({primary, percentages:pct}, userInfo);
      }
    }, 320);
  };

  const css = `
    @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
    @keyframes slideIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:translateX(0)}}
    @keyframes slideOut{from{opacity:1;transform:translateX(0)}to{opacity:0;transform:translateX(-20px)}}
    .fu{animation:fadeUp .8s ease-out forwards}
    .qi{animation:slideIn .32s ease-out forwards}
    .qo{animation:slideOut .28s ease-in forwards}
    input.fi,select.fi{background:#111;border:0.5px solid #3A3632;color:#E8E3DB;padding:13px 15px;width:100%;outline:none;font-weight:300;font-size:13px;letter-spacing:.5px;transition:border-color .3s;font-family:inherit;box-sizing:border-box}
    input.fi:focus,select.fi:focus{border-color:#D4C5A9}
    input.fi::placeholder{color:#6B6658}
    .opt{width:100%;text-align:left;padding:15px 20px;border:0.5px solid #2A2622;background:transparent;color:#9B8E7E;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:space-between;font-weight:300;font-size:13px;letter-spacing:.5px;line-height:1.5;font-family:inherit}
    .opt:hover{border-color:#D4C5A9;color:#E8E3DB;background:rgba(212,197,169,0.04)}
    .pbtn{padding:14px 36px;background:transparent;border:0.5px solid #D4C5A9;color:#E8E3DB;font-size:10px;letter-spacing:5px;text-transform:uppercase;cursor:pointer;font-weight:300;font-family:inherit;transition:background .3s}
    .pbtn:hover{background:rgba(212,197,169,0.07)}
  `;

  if (step === 'intro') return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px',background:'#0A0A0A'}}>
      <style>{css}</style>
      <div className="fu" style={{width:'100%',maxWidth:'500px'}}>
        <div style={{textAlign:'center',marginBottom:'40px'}}>
          <div style={{width:'1px',height:'56px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 22px'}}/>
          <p style={{color:'#D4C5A9',letterSpacing:'6px',fontSize:'10px',fontFamily:'Georgia,serif',marginBottom:'12px'}}>PERFUMERX</p>
          <h1 style={{fontFamily:'"Courier New",monospace',fontWeight:400,fontSize:'clamp(24px,5vw,36px)',color:'#E8E3DB',letterSpacing:'3px',marginBottom:'10px'}}>The Apothecary</h1>
          <p style={{color:'#9B8E7E',fontSize:'12px',fontWeight:300,letterSpacing:'1px',lineHeight:1.9}}>Let's find the fragrances that already feel like home.</p>
        </div>
        <div style={{background:'rgba(255,255,255,0.025)',border:'0.5px solid #2A2622',padding:'32px'}}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px',marginBottom:'12px'}}>
            <div>
              <label style={{display:'block',color:'#9B8E7E',fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase',marginBottom:'8px'}}>First Name *</label>
              <input className="fi" required value={userInfo.firstName} onChange={e=>setUserInfo({...userInfo,firstName:e.target.value})} placeholder="Your name"/>
            </div>
            <div>
              <label style={{display:'block',color:'#9B8E7E',fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase',marginBottom:'8px'}}>Last Name</label>
              <input className="fi" value={userInfo.lastName} onChange={e=>setUserInfo({...userInfo,lastName:e.target.value})} placeholder="Optional"/>
            </div>
          </div>
          <div style={{marginBottom:'12px'}}>
            <label style={{display:'block',color:'#9B8E7E',fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase',marginBottom:'8px'}}>Email *</label>
            <input className="fi" type="email" required value={userInfo.email} onChange={e=>setUserInfo({...userInfo,email:e.target.value})} placeholder="your@email.com"/>
          </div>
          <div style={{marginBottom:'28px'}}>
            <label style={{display:'block',color:'#9B8E7E',fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase',marginBottom:'8px'}}>Country</label>
            <select className="fi" value={userInfo.country} onChange={e=>setUserInfo({...userInfo,country:e.target.value})}>
              <option value="">Select...</option>
              {['United States','United Kingdom','Canada','Australia','France','Germany','Italy','Japan','South Korea','UAE','Other'].map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
          <button className="pbtn" style={{width:'100%'}} onClick={()=>{
            if(!userInfo.firstName||!userInfo.email) return;
            setStep('pause');
          }}>Begin Journey</button>
        </div>
      </div>
    </div>
  );

  if (step === 'pause') return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px',background:'#0A0A0A'}}>
      <style>{css}</style>
      <div className="fu" style={{width:'100%',maxWidth:'460px',textAlign:'center'}}>
        <div style={{width:'1px',height:'56px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 24px'}}/>
        <h1 style={{fontFamily:'"Courier New",monospace',fontWeight:400,fontSize:'clamp(32px,6vw,48px)',color:'#E8E3DB',letterSpacing:'4px',marginBottom:'32px'}}>Pause.</h1>
        <div style={{background:'rgba(255,255,255,0.025)',border:'0.5px solid #2A2622',padding:'40px',marginBottom:'32px'}}>
          <p style={{color:'#E8E3DB',fontWeight:300,lineHeight:2,fontSize:'14px',marginBottom:'16px'}}>Before we begin, take a breath.</p>
          <p style={{color:'#9B8E7E',fontWeight:300,lineHeight:2,fontSize:'13px',marginBottom:'16px'}}>What follows isn't about who others want you to be.</p>
          <p style={{color:'#9B8E7E',fontWeight:300,lineHeight:2,fontSize:'13px',fontStyle:'italic'}}>Trust your instincts. There are no wrong answers.</p>
        </div>
        <button className="pbtn" onClick={()=>setStep('quiz')}>I'm Ready</button>
      </div>
    </div>
  );

  const progress = ((currentQ+1)/questions.length)*100;
  const q = questions[currentQ];

  return (
    <div style={{minHeight:'100vh',padding:'36px 20px',background:'#0A0A0A'}}>
      <style>{css}</style>
      <div style={{maxWidth:'580px',margin:'0 auto'}}>
        <div style={{marginBottom:'32px'}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:'9px'}}>
            <span style={{color:'#6B6658',fontSize:'9px',letterSpacing:'3px',textTransform:'uppercase'}}>Question {currentQ+1} of {questions.length}</span>
            <span style={{color:'#D4C5A9',fontSize:'9px',letterSpacing:'3px',textTransform:'uppercase'}}>{Math.round(progress)}%</span>
          </div>
          <div style={{height:'1px',background:'#2A2622'}}>
            <div style={{height:'1px',background:'#D4C5A9',width:`${progress}%`,transition:'width .4s ease'}}/>
          </div>
        </div>
        <div className={animating?'qo':'qi'}>
          <h2 style={{fontFamily:'"Courier New",monospace',fontWeight:400,fontSize:'clamp(17px,4vw,24px)',color:'#E8E3DB',letterSpacing:'1px',marginBottom:'24px',lineHeight:1.4}}>{q.question}</h2>
          <div style={{display:'flex',flexDirection:'column',gap:'7px'}}>
            {q.options.map((opt,i)=>(
              <button key={i} className="opt" onClick={()=>handleAnswer(opt.scores)}>
                <span>{opt.text}</span>
                <ChevronRight size={12} style={{flexShrink:0,marginLeft:'10px',opacity:.35}}/>
              </button>
            ))}
          </div>
        </div>
        {currentQ > 0 && (
          <div style={{textAlign:'center',marginTop:'22px'}}>
            <button onClick={()=>setCurrentQ(currentQ-1)} style={{color:'#6B6658',fontSize:'9px',letterSpacing:'3px',textTransform:'uppercase',background:'none',border:'none',cursor:'pointer',fontFamily:'inherit'}}>← Previous</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
//  MAIN APP
// ────────────────────────────────────────────────────────────
function MainApp({ view, setView, archetype, userInfo, userId, perfumes, apiReady, onRetakeQuiz }) {
  const [wishlist,      setWishlist]      = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [swipeIndex,    setSwipeIndex]    = useState(0);
  const [swipeDir,      setSwipeDir]      = useState(null);
  const [loadingRecs,   setLoadingRecs]   = useState(false);
  const [syncStatus,    setSyncStatus]    = useState('idle'); // idle | syncing | done | error

  const ac      = archetypeColors[archetype?.primary] || archetypeColors.quiet;
  const profile = profileDescriptions[archetype?.primary];

  // Load wishlist and recommendations from Sheets when userId is ready
  useEffect(() => {
    if (!apiReady || !userId) return;
    (async () => {
      try {
        const [wlRes] = await Promise.all([api.getWishlist(userId)]);
        if (wlRes.items) setWishlist(wlRes.items.map(i => ({
          id: i.perfumeId, perfumeId: i.perfumeId,
          name: i.perfumeName, brand: i.brand, family: i.family,
        })));
      } catch {}
    })();
  }, [userId, apiReady]);

  useEffect(() => {
    if (!apiReady || !userId || view !== 'recommendations') return;
    loadRecommendations();
  }, [view, userId]);

  const loadRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const res = await api.getRecommendations(userId);
      if (res.recommendations) setRecommendations(res.recommendations);
    } catch {}
    setLoadingRecs(false);
  };

  // Discover deck: use sheets perfumes if loaded, otherwise inline fallback
  const discoverDeck = perfumes.length > 0 ? perfumes : FALLBACK_PERFUMES;
  const currentPerfume = discoverDeck[swipeIndex % discoverDeck.length];

  const handleSwipe = async (dir) => {
    setSwipeDir(dir);
    if (dir === 'right' && currentPerfume) {
      const perfumeId = currentPerfume.perfumeId || String(currentPerfume.id);
      const already   = wishlist.find(w => (w.perfumeId||String(w.id)) === perfumeId);
      if (!already) {
        const entry = {
          id: perfumeId, perfumeId,
          name: currentPerfume.name, brand: currentPerfume.brand, family: currentPerfume.family,
          image: perfumeImage(currentPerfume),
        };
        setWishlist(w => [...w, entry]);
        if (apiReady && userId) {
          setSyncStatus('syncing');
          try {
            await api.saveWishlist({ userId, perfumeId, perfumeName: currentPerfume.name, brand: currentPerfume.brand, family: currentPerfume.family });
            setSyncStatus('done');
            setTimeout(()=>setSyncStatus('idle'),2000);
          } catch {
            setSyncStatus('error');
            setTimeout(()=>setSyncStatus('idle'),3000);
          }
        }
      }
    }
    setTimeout(() => {
      setSwipeDir(null);
      setSwipeIndex(i => i + 1);
    }, 380);
  };

  const removeFromWishlist = async (perfumeId) => {
    setWishlist(w => w.filter(p => (p.perfumeId||String(p.id)) !== perfumeId));
    if (apiReady && userId) {
      try { await api.removeWishlist({ userId, perfumeId }); } catch {}
    }
  };

  const css = `
    @keyframes float{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(28px,-28px) scale(1.08)}66%{transform:translate(-18px,18px) scale(0.93)}}
    @keyframes fadeIn{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
    @keyframes tw{from{width:0}to{width:100%}}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
    .fi1{animation:fadeIn 1s ease-out forwards}
    .fi2{opacity:0;animation:fadeIn 1s ease-out 1.4s forwards}
    .tw{display:inline-block;overflow:hidden;white-space:nowrap;animation:tw 2.5s steps(40) .5s forwards;width:0}
    .nbtn{background:none;border:none;cursor:pointer;transition:color .25s;padding:4px;display:flex;align-items:center}
    .fc{transition:transform .38s cubic-bezier(.25,.46,.45,.94),opacity .38s}
    .feat{transition:transform .35s}
    .feat:hover{transform:scale(1.025)!important}
    .wl-row{display:flex;align-items:center;gap:16px;padding:16px;border:0.5px solid #2A2622;transition:border-color .25s}
    .wl-row:hover{border-color:${ac.accent}}
  `;

  return (
    <div style={{minHeight:'100vh',background:'#0A0A0A'}}>
      <style>{css}</style>

      {/* ── Nav ── */}
      <nav style={{position:'fixed',top:0,left:0,right:0,zIndex:50,background:'rgba(10,10,10,0.92)',backdropFilter:'blur(20px)',borderBottom:'0.5px solid #1A1612'}}>
        <div style={{maxWidth:'1100px',margin:'0 auto',padding:'17px 26px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
            <h1 style={{fontFamily:'Georgia,serif',fontWeight:300,color:'#E8E3DB',letterSpacing:'6px',fontSize:'11px',margin:0}}>PERFUMERX</h1>
            {!apiReady && (
              <span style={{fontSize:'7px',letterSpacing:'2px',color:'#C47B4A',border:'0.5px solid #C47B4A',padding:'2px 7px',textTransform:'uppercase'}}>
                offline
              </span>
            )}
          </div>
          <div style={{display:'flex',gap:'26px',alignItems:'center'}}>
            {[
              {id:'home',     Icon:Home},
              {id:'discover', Icon:Sparkles},
              {id:'wishlist', Icon:Heart},
              {id:'recommendations', Icon:TrendingUp},
              {id:'profile',  Icon:User},
            ].map(({id,Icon})=>(
              <button key={id} className="nbtn" onClick={()=>setView(id)} style={{color:view===id?'#D4C5A9':'#4A4642',position:'relative'}}>
                <Icon size={14} strokeWidth={0.8}/>
                {id==='wishlist'&&wishlist.length>0&&<span style={{position:'absolute',top:'-2px',right:'-2px',width:'5px',height:'5px',borderRadius:'50%',background:'#D4C5A9'}}/>}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* ── HOME ── */}
      {view==='home'&&(
        <div style={{minHeight:'100vh',background:'linear-gradient(180deg,#0A0A0A,#1A1612)',position:'relative',overflow:'hidden'}}>
          <div style={{position:'absolute',inset:0,opacity:.14,background:'radial-gradient(circle at 30% 40%,rgba(212,197,169,.15),transparent 50%),radial-gradient(circle at 70% 60%,rgba(212,197,169,.1),transparent 50%)',animation:'float 20s ease-in-out infinite'}}/>
          <div style={{position:'absolute',inset:0,background:`radial-gradient(circle at 50% 30%,${ac.light},transparent 60%)`,pointerEvents:'none'}}/>
          <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'80vh',padding:'96px 24px 36px'}}>
            <div className="fi1" style={{textAlign:'center',maxWidth:'640px',width:'100%'}}>
              <div style={{width:'1px',height:'72px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 26px'}}/>
              {profile&&(
                <div className="fi2" style={{marginBottom:'20px',display:'flex',justifyContent:'center'}}>
                  <span style={{display:'inline-flex',alignItems:'center',gap:'7px',padding:'5px 13px',border:`0.5px solid ${ac.accent}`,background:ac.light,color:ac.accent,fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase'}}>
                    <FlaskConical size={9}/>{profile.name}
                  </span>
                </div>
              )}
              <p style={{color:'#D4C5A9',letterSpacing:'5px',fontWeight:300,fontSize:'9px',textTransform:'uppercase',marginBottom:'24px'}}>
                {userInfo?.firstName?`Welcome back, ${userInfo.firstName}`:'YOUR PRESCRIPTION'}
              </p>
              <h1 style={{fontFamily:'"Courier New",monospace',fontWeight:400,fontSize:'clamp(24px,5vw,46px)',color:'#E8E3DB',letterSpacing:'2px',lineHeight:1.3,marginBottom:'32px'}}>
                <span className="tw">Scents that make sense for you.</span>
              </h1>
              <div className="fi2" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:'13px',marginBottom:'36px'}}>
                <div style={{width:'34px',height:'1px',background:'#D4C5A9'}}/>
                <div style={{width:'40px',height:'40px',borderRadius:'50%',border:`0.5px solid ${ac.accent}`,display:'flex',alignItems:'center',justifyContent:'center',background:ac.light}}>
                  <span style={{fontFamily:'Georgia,serif',color:ac.accent,fontSize:'16px'}}>R</span>
                </div>
                <div style={{width:'34px',height:'1px',background:'#D4C5A9'}}/>
              </div>
              <button className="fi2" onClick={()=>setView('discover')} style={{color:'#E8E3DB',letterSpacing:'4px',fontSize:'9px',fontWeight:300,textTransform:'uppercase',background:'transparent',border:'none',padding:0,textDecoration:'underline',textDecorationColor:'#D4C5A9',textUnderlineOffset:'8px',textDecorationThickness:'.5px',cursor:'pointer',fontFamily:'inherit'}}>
                Enter
              </button>
            </div>
          </div>
          <div style={{padding:'0 24px 64px',maxWidth:'900px',margin:'0 auto'}}>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'18px'}}>
              {[
                {title:'Discover',desc:'Swipe through curated perfumes.',Icon:Sparkles,v:'discover'},
                {title:'For You',desc:profile?.tagline||'Scents matched to your archetype.',Icon:TrendingUp,v:'recommendations'},
                {title:'Collect',desc:'Build your fragrance wardrobe.',Icon:Heart,v:'wishlist'},
              ].map(({title,desc,Icon,v},i)=>(
                <div key={i} className="feat" onClick={()=>setView(v)} style={{textAlign:'center',padding:'30px 22px',background:'rgba(212,197,169,0.025)',border:'0.5px solid rgba(212,197,169,0.09)',cursor:'pointer'}}>
                  <div style={{marginBottom:'16px',display:'flex',justifyContent:'center'}}><Icon size={24} strokeWidth={0.8} style={{color:ac.accent}}/></div>
                  <h3 style={{fontFamily:'Georgia,serif',fontWeight:300,color:'#E8E3DB',letterSpacing:'1px',fontSize:'16px',marginBottom:'9px'}}>{title}</h3>
                  <p style={{color:'#9B8E7E',fontWeight:300,letterSpacing:'.5px',lineHeight:1.8,fontSize:'11px'}}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── DISCOVER ── */}
      {view==='discover'&&(
        <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'86px 16px 24px',background:'linear-gradient(180deg,#0A0A0A,#1A1612)'}}>
          <div style={{width:'100%',maxWidth:'520px'}}>
            {/* Sync status */}
            {syncStatus!=='idle'&&(
              <div style={{textAlign:'center',marginBottom:'12px'}}>
                {syncStatus==='syncing'&&<span style={{color:'#9B8E7E',fontSize:'9px',letterSpacing:'2px',textTransform:'uppercase',animation:'pulse 1.5s ease-in-out infinite'}}>Saving to your collection...</span>}
                {syncStatus==='done'&&<span style={{color:ac.accent,fontSize:'9px',letterSpacing:'2px',textTransform:'uppercase'}}>✓ Saved</span>}
                {syncStatus==='error'&&<span style={{color:'#C47B4A',fontSize:'9px',letterSpacing:'2px',textTransform:'uppercase'}}>⚠ Saved locally only</span>}
              </div>
            )}
            <div className="fc" style={{
              transform: swipeDir==='right'?'translateX(110%) rotate(6deg)':swipeDir==='left'?'translateX(-110%) rotate(-6deg)':'none',
              opacity: swipeDir ? 0 : 1,
              background:'linear-gradient(180deg,#C9BFB3,#B8ADA0)',
              minHeight:'78vh',padding:'40px 30px',position:'relative'
            }}>
              <div style={{position:'absolute',left:'50%',top:0,bottom:0,width:'.5px',background:'rgba(255,255,255,.12)',transform:'translateX(-50%)'}}/>
              {currentPerfume?.archetypes?.includes?.(archetype?.primary)&&(
                <div style={{position:'absolute',top:'14px',right:'14px',padding:'3px 9px',background:ac.light,border:`0.5px solid ${ac.accent}`}}>
                  <span style={{color:ac.accent,fontSize:'7px',letterSpacing:'2px',textTransform:'uppercase'}}>Matched for you</span>
                </div>
              )}
              {currentPerfume&&<>
                <div style={{textAlign:'center',marginBottom:'28px'}}>
                  <p style={{color:'rgba(0,0,0,.38)',letterSpacing:'4px',fontSize:'7px',textTransform:'uppercase',marginBottom:'16px'}}>{currentPerfume.family}</p>
                  <h2 style={{fontFamily:'Georgia,serif',fontWeight:300,fontSize:'clamp(24px,5vw,36px)',color:'#1A1612',letterSpacing:'2px',lineHeight:1.2,marginBottom:'6px'}}>{currentPerfume.name}</h2>
                  <p style={{color:'rgba(0,0,0,.48)',letterSpacing:'3px',fontSize:'9px',textTransform:'uppercase',fontWeight:300}}>{currentPerfume.brand}</p>
                </div>
                <div style={{textAlign:'center',marginBottom:'24px'}}>
                  <p style={{color:'#1A1612',fontWeight:300,lineHeight:2,fontStyle:'italic',fontSize:'12px',marginBottom:'12px'}}>{currentPerfume.quote}</p>
                  <p style={{color:'rgba(0,0,0,.55)',fontWeight:300,lineHeight:1.8,fontSize:'11px'}}>{currentPerfume.description}</p>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'14px',marginBottom:'24px',textAlign:'center'}}>
                  {[['Top',currentPerfume.topNotes],['Heart',currentPerfume.middleNotes],['Base',currentPerfume.baseNotes]].map(([lbl,notes])=>(
                    <div key={lbl}>
                      <div style={{width:'100%',height:'.5px',background:'rgba(0,0,0,.14)',marginBottom:'9px'}}/>
                      <p style={{color:'rgba(0,0,0,.38)',letterSpacing:'2px',fontSize:'7px',textTransform:'uppercase',marginBottom:'5px'}}>{lbl}</p>
                      <p style={{color:'#1A1612',fontWeight:300,fontSize:'10px'}}>{Array.isArray(notes)?notes.join(' · '):notes}</p>
                    </div>
                  ))}
                </div>
                <div style={{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'22px'}}>
                  <div style={{width:'46px',height:'46px',borderRadius:'50%',border:'.5px solid rgba(0,0,0,.18)',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'9px'}}>
                    <span style={{fontFamily:'Georgia,serif',fontSize:'7px',color:'rgba(0,0,0,.3)',letterSpacing:'9px',marginLeft:'5px'}}>· R ·</span>
                  </div>
                  <p style={{color:'rgba(0,0,0,.26)',letterSpacing:'2px',fontSize:'10px'}}>{(swipeIndex%discoverDeck.length)+1} of {discoverDeck.length}</p>
                </div>
                <div style={{display:'flex',gap:'18px',justifyContent:'center'}}>
                  <button onClick={()=>handleSwipe('left')} style={{width:'44px',height:'44px',borderRadius:'50%',border:'.5px solid rgba(0,0,0,.13)',background:'rgba(255,255,255,.3)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer'}}
                    onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.45)'}
                    onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.3)'}>
                    <X size={14} strokeWidth={0.8} style={{color:'#1A1612'}}/>
                  </button>
                  <button onClick={()=>handleSwipe('right')} style={{width:'44px',height:'44px',borderRadius:'50%',border:'.5px solid rgba(0,0,0,.2)',background:'rgba(0,0,0,.05)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer'}}
                    onMouseEnter={e=>e.currentTarget.style.background='rgba(0,0,0,.12)'}
                    onMouseLeave={e=>e.currentTarget.style.background='rgba(0,0,0,.05)'}>
                    <Heart size={14} strokeWidth={0.8} style={{color:'#1A1612'}}/>
                  </button>
                </div>
              </>}
            </div>
          </div>
        </div>
      )}

      {/* ── RECOMMENDATIONS ── */}
      {view==='recommendations'&&(
        <div style={{minHeight:'100vh',padding:'106px 24px 64px',background:'#0A0A0A'}}>
          <div style={{maxWidth:'1000px',margin:'0 auto'}}>
            <div style={{textAlign:'center',marginBottom:'56px'}}>
              <div style={{width:'1px',height:'52px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 22px'}}/>
              <p style={{color:'#D4C5A9',letterSpacing:'5px',fontSize:'8px',textTransform:'uppercase',marginBottom:'12px'}}>Curated For You</p>
              <h1 style={{fontFamily:'Georgia,serif',fontWeight:300,fontSize:'clamp(24px,5vw,40px)',color:'#E8E3DB',letterSpacing:'2px',marginBottom:'10px'}}>Your Prescription</h1>
              {profile&&<p style={{color:ac.accent,fontSize:'12px',fontStyle:'italic',letterSpacing:'.5px'}}>Based on your {profile.name} archetype</p>}
            </div>
            {!apiReady ? (
              <div style={{textAlign:'center',padding:'60px 0'}}>
                <AlertCircle size={32} style={{color:'#C47B4A',margin:'0 auto 16px'}}/>
                <p style={{color:'#9B8E7E',fontSize:'13px',letterSpacing:'1px',marginBottom:'8px'}}>Google Sheets not connected yet.</p>
                <p style={{color:'#6B6658',fontSize:'11px',letterSpacing:'.5px'}}>Follow the setup guide to enable personalized recommendations.</p>
              </div>
            ) : loadingRecs ? (
              <div style={{textAlign:'center',padding:'60px 0'}}>
                <Loader size={20} style={{color:'#9B8E7E',margin:'0 auto 14px',animation:'spin 1.5s linear infinite'}}/>
                <p style={{color:'#6B6658',fontSize:'11px',letterSpacing:'2px',textTransform:'uppercase'}}>Analyzing your profile...</p>
              </div>
            ) : recommendations.length === 0 ? (
              <div style={{textAlign:'center',padding:'60px 0'}}>
                <p style={{color:'#9B8E7E',fontSize:'13px',fontStyle:'italic',marginBottom:'20px'}}>No recommendations yet — save some perfumes first to help the algorithm learn.</p>
                <button onClick={()=>setView('discover')} style={{color:ac.accent,fontSize:'9px',letterSpacing:'3px',textTransform:'uppercase',background:'none',border:'none',cursor:'pointer',fontFamily:'inherit',textDecoration:'underline',textUnderlineOffset:'6px'}}>Start Discovering</button>
              </div>
            ) : (
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:'32px'}}>
                {recommendations.map((p,i)=>(
                  <div key={p.perfumeId||p.id||i} style={{background:'rgba(255,255,255,0.02)',border:'0.5px solid #2A2622',padding:'24px',transition:'border-color .3s'}}
                    onMouseEnter={e=>e.currentTarget.style.borderColor=ac.accent}
                    onMouseLeave={e=>e.currentTarget.style.borderColor='#2A2622'}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'16px'}}>
                      <p style={{color:'#6B6658',letterSpacing:'2px',fontSize:'7px',textTransform:'uppercase'}}>{p.family}</p>
                      {p.recommendationScore>=5&&<span style={{color:ac.accent,fontSize:'7px',letterSpacing:'2px',textTransform:'uppercase',border:`0.5px solid ${ac.accent}`,padding:'2px 7px'}}>Top Pick</span>}
                    </div>
                    <h3 style={{fontFamily:'Georgia,serif',color:'#E8E3DB',fontWeight:300,fontSize:'20px',letterSpacing:'1px',marginBottom:'4px'}}>{p.name}</h3>
                    <p style={{color:'#9B8E7E',fontSize:'11px',letterSpacing:'1px',marginBottom:'14px'}}>{p.brand}</p>
                    <p style={{color:'#6B6658',fontSize:'11px',fontStyle:'italic',lineHeight:1.7,marginBottom:'18px'}}>{p.quote}</p>
                    <div style={{borderTop:'0.5px solid #2A2622',paddingTop:'14px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <span style={{color:'#6B6658',fontSize:'9px',letterSpacing:'1px'}}>{p.season} · {p.longevity}</span>
                      <button onClick={()=>{setView('discover');}} style={{color:ac.accent,fontSize:'8px',letterSpacing:'2px',textTransform:'uppercase',background:'none',border:'none',cursor:'pointer',fontFamily:'inherit'}}>Explore →</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── WISHLIST ── */}
      {view==='wishlist'&&(
        <div style={{minHeight:'100vh',padding:'106px 24px 64px',background:'#0A0A0A'}}>
          <div style={{maxWidth:'1000px',margin:'0 auto'}}>
            <div style={{textAlign:'center',marginBottom:'56px'}}>
              <div style={{width:'1px',height:'52px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 22px'}}/>
              <p style={{color:'#D4C5A9',letterSpacing:'5px',fontSize:'8px',textTransform:'uppercase',marginBottom:'12px'}}>Your Collection</p>
              <h1 style={{fontFamily:'Georgia,serif',fontWeight:300,fontSize:'clamp(24px,5vw,40px)',color:'#E8E3DB',letterSpacing:'2px'}}>Saved Essences</h1>
            </div>
            {wishlist.length===0?(
              <div style={{textAlign:'center',padding:'64px 0'}}>
                <div style={{width:'50px',height:'50px',borderRadius:'50%',border:'.5px solid #3A3632',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 24px'}}>
                  <Heart size={18} strokeWidth={0.5} style={{color:'#3A3632'}}/>
                </div>
                <p style={{fontFamily:'Georgia,serif',color:'#6B6658',fontStyle:'italic',letterSpacing:'1px',marginBottom:'28px',fontSize:'13px'}}>A space for cherished scents awaits</p>
                <button onClick={()=>setView('discover')} style={{color:'#D4C5A9',letterSpacing:'4px',fontSize:'9px',textDecoration:'underline',textUnderlineOffset:'8px',textDecorationThickness:'.5px',background:'none',border:'none',cursor:'pointer',textTransform:'uppercase',fontFamily:'inherit'}}>Discover</button>
              </div>
            ):(
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:'36px'}}>
                {wishlist.map((p,i)=>(
                  <div key={`${p.perfumeId||p.id}-${i}`} style={{textAlign:'center'}}>
                    <div style={{marginBottom:'16px',aspectRatio:'3/4',overflow:'hidden',background:'#1A1612',position:'relative'}}>
                      <img src={p.image||FALLBACK_IMAGES[p.family]||FALLBACK_IMAGES.default} alt={p.name} style={{width:'100%',height:'100%',objectFit:'cover',opacity:.76,transition:'opacity .6s'}}
                        onMouseEnter={e=>e.target.style.opacity='1'} onMouseLeave={e=>e.target.style.opacity='.76'}/>
                      <button onClick={()=>removeFromWishlist(p.perfumeId||String(p.id))}
                        style={{position:'absolute',top:'10px',right:'10px',background:'rgba(10,10,10,0.7)',border:'.5px solid #3A3632',color:'#9B8E7E',width:'28px',height:'28px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',opacity:0,transition:'opacity .2s'}}
                        onMouseEnter={e=>{e.currentTarget.style.opacity='1';e.currentTarget.parentElement.querySelector('img').style.opacity='0.5'}}
                        onMouseLeave={e=>{e.currentTarget.style.opacity='0';e.currentTarget.parentElement.querySelector('img').style.opacity='0.76'}}>
                        <X size={10} strokeWidth={1}/>
                      </button>
                    </div>
                    <div style={{width:'40px',height:'.5px',background:'#D4C5A9',margin:'0 auto 11px'}}/>
                    <p style={{color:'#6B6658',letterSpacing:'3px',fontSize:'7px',textTransform:'uppercase',marginBottom:'6px'}}>{p.family}</p>
                    <h3 style={{fontFamily:'Georgia,serif',fontWeight:300,color:'#E8E3DB',letterSpacing:'1px',fontSize:'17px',marginBottom:'4px'}}>{p.name}</h3>
                    <p style={{color:'#9B8E7E',letterSpacing:'2px',fontSize:'10px'}}>{p.brand}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── PROFILE ── */}
      {view==='profile'&&(
        <div style={{minHeight:'100vh',padding:'106px 24px 64px',background:'#0A0A0A'}}>
          <div style={{maxWidth:'660px',margin:'0 auto'}}>
            <div style={{textAlign:'center',marginBottom:'48px'}}>
              <div style={{width:'1px',height:'52px',background:'linear-gradient(180deg,transparent,#D4C5A9,transparent)',margin:'0 auto 22px'}}/>
              <p style={{color:'#D4C5A9',letterSpacing:'5px',fontSize:'8px',textTransform:'uppercase',marginBottom:'12px'}}>Your Profile</p>
              <h1 style={{fontFamily:'Georgia,serif',fontWeight:300,fontSize:'clamp(24px,5vw,40px)',color:'#E8E3DB',letterSpacing:'2px',marginBottom:'5px'}}>{userInfo?.firstName||'Connoisseur'}</h1>
              {userInfo?.email&&<p style={{color:'#6B6658',fontSize:'11px',letterSpacing:'1px'}}>{userInfo.email}</p>}
              {userId&&<p style={{color:'#3A3632',fontSize:'9px',letterSpacing:'1px',marginTop:'4px'}}>ID: {userId}</p>}
            </div>
            {profile&&(
              <div style={{background:ac.light,border:`0.5px solid ${ac.accent}`,padding:'32px',marginBottom:'20px'}}>
                <div style={{display:'flex',alignItems:'center',gap:'9px',marginBottom:'18px'}}>
                  <FlaskConical size={13} style={{color:ac.accent}}/>
                  <p style={{color:ac.accent,letterSpacing:'3px',fontSize:'7px',textTransform:'uppercase',margin:0}}>Your Archetype</p>
                </div>
                <h2 style={{fontFamily:'"Courier New",monospace',fontWeight:400,color:'#E8E3DB',fontSize:'clamp(18px,4vw,28px)',letterSpacing:'2px',marginBottom:'5px'}}>{profile.name}</h2>
                <p style={{color:ac.accent,fontStyle:'italic',fontSize:'11px',letterSpacing:'.5px',marginBottom:'18px'}}>{profile.tagline}</p>
                <p style={{color:'#9B8E7E',fontWeight:300,lineHeight:1.9,fontSize:'12px',marginBottom:'22px'}}>{profile.description}</p>
                <div style={{borderTop:`0.5px solid ${ac.accent}`,paddingTop:'16px'}}>
                  <p style={{color:'#6B6658',letterSpacing:'2px',fontSize:'7px',textTransform:'uppercase',marginBottom:'9px'}}>Fragrances to Explore</p>
                  <p style={{color:'#9B8E7E',fontStyle:'italic',fontSize:'11px',lineHeight:1.8}}>{profile.examples}</p>
                </div>
              </div>
            )}
            {archetype?.percentages&&(
              <div style={{background:'rgba(255,255,255,.02)',border:'.5px solid #2A2622',padding:'26px',marginBottom:'20px'}}>
                <p style={{color:'#9B8E7E',letterSpacing:'3px',fontSize:'7px',textTransform:'uppercase',marginBottom:'18px'}}>Full Profile Breakdown</p>
                <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>
                  {Object.entries(archetype.percentages).sort((a,b)=>b[1]-a[1]).map(([key,pct])=>(
                    <div key={key}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px'}}>
                        <span style={{color:'#E8E3DB',fontSize:'11px',fontWeight:300,letterSpacing:'1px'}}>{profileDescriptions[key].name}</span>
                        <span style={{color:'#D4C5A9',fontSize:'10px',letterSpacing:'2px'}}>{pct}%</span>
                      </div>
                      <div style={{height:'1px',background:'#2A2622'}}>
                        <div style={{height:'1px',background:key===archetype.primary?ac.accent:'#3A3632',width:`${pct}%`,transition:'width .5s ease'}}/>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{background:'rgba(255,255,255,.02)',border:'.5px solid #2A2622',padding:'20px',marginBottom:'20px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <p style={{color:'#9B8E7E',fontSize:'11px',letterSpacing:'1px',marginBottom:'3px'}}>Saved to wishlist</p>
                <p style={{color:'#E8E3DB',fontFamily:'Georgia,serif',fontSize:'24px',fontWeight:300}}>{wishlist.length}</p>
              </div>
              <div style={{textAlign:'right'}}>
                <p style={{color:'#9B8E7E',fontSize:'11px',letterSpacing:'1px',marginBottom:'3px'}}>Sheets sync</p>
                <p style={{color:apiReady?ac.accent:'#C47B4A',fontSize:'11px',letterSpacing:'1px'}}>{apiReady?'Connected':'Not configured'}</p>
              </div>
            </div>
            <div style={{textAlign:'center',paddingTop:'24px',borderTop:'.5px solid #2A2622'}}>
              <p style={{color:'#6B6658',fontSize:'11px',letterSpacing:'1px',marginBottom:'16px',fontStyle:'italic'}}>Want to reassess your preferences?</p>
              <button onClick={onRetakeQuiz} style={{display:'inline-flex',alignItems:'center',gap:'6px',color:'#9B8E7E',fontSize:'8px',letterSpacing:'3px',textTransform:'uppercase',background:'none',border:'.5px solid #3A3632',padding:'10px 20px',cursor:'pointer',fontFamily:'inherit',transition:'all .25s'}}
                onMouseEnter={e=>{e.currentTarget.style.borderColor='#D4C5A9';e.currentTarget.style.color='#E8E3DB'}}
                onMouseLeave={e=>{e.currentTarget.style.borderColor='#3A3632';e.currentTarget.style.color='#9B8E7E'}}>
                <RotateCcw size={10}/> Retake Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Fallback catalog (used when Sheets isn't connected yet)
const FALLBACK_PERFUMES = [
  {id:1,perfumeId:'perf_001',name:"Bloom Éternel",brand:"Maison de Luxe",image:"https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&h=1200&fit=crop",family:"Floral",topNotes:["Rose","Peony","Bergamot"],middleNotes:["Jasmine","Lily of the Valley"],baseNotes:["Musk","Sandalwood"],quote:"A moment suspended in time, where petals meet skin and memory takes form.",description:"Soft florals dance with warm musk, creating an intimate harmony.",season:"Spring",longevity:"6-8 hours",archetypes:["girly","quiet"]},
  {id:2,perfumeId:'perf_002',name:"Velvet Noir",brand:"Élégance Paris",image:"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&h=1200&fit=crop",family:"Oriental",topNotes:["Black Currant","Pink Pepper"],middleNotes:["Turkish Rose","Iris"],baseNotes:["Vanilla","Patchouli","Amber"],quote:"In the quiet of evening, elegance speaks louder than words.",description:"Rich vanilla embraces deep florals, a composition of warmth and sophistication.",season:"Winter",longevity:"8-10 hours",archetypes:["femme","oldMoney"]},
  {id:3,perfumeId:'perf_003',name:"Citrus Dream",brand:"Fresh & Co",image:"https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=800&h=1200&fit=crop",family:"Citrus",topNotes:["Grapefruit","Lemon","Mandarin"],middleNotes:["Neroli","White Tea"],baseNotes:["Cedar","White Musk"],quote:"Morning light captured in glass, fresh as the first breath of day.",description:"Bright citrus notes soften into gentle florals and clean woods.",season:"Summer",longevity:"4-6 hours",archetypes:["cool","girly"]},
  {id:4,perfumeId:'perf_004',name:"Cashmere Dusk",brand:"Atelier Serein",image:"https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=800&h=1200&fit=crop",family:"Powdery",topNotes:["Iris","Violet"],middleNotes:["Heliotrope","Orris"],baseNotes:["Cashmere Wood","Musk","Sandalwood"],quote:"The warmth of last light, gathered and held.",description:"An intimate embrace of powder and warmth.",season:"Autumn",longevity:"7-9 hours",archetypes:["quiet","oldMoney"]},
  {id:5,perfumeId:'perf_005',name:"Molecule No.1",brand:"Lab Series",image:"https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&h=1200&fit=crop",family:"Woody",topNotes:["Cedar","Iso E Super"],middleNotes:["Ambroxide"],baseNotes:["Skin Musk"],quote:"Not perfume. Just you, amplified.",description:"A minimalist study in skin chemistry.",season:"All",longevity:"6-12 hours",archetypes:["cool"]},
  {id:6,perfumeId:'perf_006',name:"Praline Reverie",brand:"Douceur",image:"https://images.unsplash.com/photo-1616697819048-a9cdce3e9bce?w=800&h=1200&fit=crop",family:"Gourmand",topNotes:["Bergamot","Almond"],middleNotes:["Caramel","Tonka Bean"],baseNotes:["Vanilla","Benzoin","Musk"],quote:"Sweetness is never an apology.",description:"Unabashedly delicious—warm praline wrapped in a golden haze.",season:"Winter",longevity:"8-10 hours",archetypes:["gourmand"]},
];
