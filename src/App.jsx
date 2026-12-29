import React,{useEffect,useState,useRef} from 'react';
import {supabase,supabaseReady} from './supabase';
import {BrainCircuit,MessageCircle,Image as ImageIcon,Code2,Palette,Video,FileText,ScanSearch,Languages,LogOut,Plus,Send,Menu,X,Settings,Globe,Sparkles,Paperclip,ChevronRight,Download,Copy,PanelLeft,ImagePlus} from 'lucide-react';

const modules=[
  ['AI Chat','Ask anything',MessageCircle],
  ['Photo & Image','Generate images and plan edits',ImageIcon],
  ['Coding AI','Build and debug software',Code2],
  ['AI Design','Logo, label and poster ideas',Palette],
  ['Video AI','Scripts and storyboards',Video],
  ['Documents','Draft and analyze text',FileText],
  ['Textile QC','Fabric defects and QC reports',ScanSearch],
  ['Translation','Translate many languages',Languages]
];

export default function App(){
  const [session,setSession]=useState(null);
  const [authMode,setAuthMode]=useState('login');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [authError,setAuthError]=useState('');
  const [authBusy,setAuthBusy]=useState(false);
  const [showAuth,setShowAuth]=useState(false);

  const [active,setActive]=useState('AI Chat');
  const [messages,setMessages]=useState([]);
  const [prompt,setPrompt]=useState('');
  const [busy,setBusy]=useState(false);
  const [sidebar,setSidebar]=useState(false);
  const [file,setFile]=useState(null);
  const [image,setImage]=useState('');
  const [notice,setNotice]=useState('');

  const bottom=useRef(null);
  const fileRef=useRef(null);

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));
    return()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    bottom.current?.scrollIntoView({behavior:'smooth'});
  },[messages,busy]);

  async function auth(e){
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try{
      if(!supabaseReady)throw Error('Supabase key missing. Open .env and add your publishable/anon key.');
      if(authMode==='signup'){
        const {data,error}=await supabase.auth.signUp({email,password});
        if(error)throw error;
        setAuthError(data.session?'Account created.':'Account created. Check your email to confirm, then sign in.');
      }else{
        const {error}=await supabase.auth.signInWithPassword({email,password});
        if(error)throw error;
      }
    }catch(e){
      setAuthError(e.message);
    }finally{
      setAuthBusy(false);
    }
  }

  async function google(){
    try{
      if(!supabaseReady)throw Error('Supabase key missing in .env.');
      const {error}=await supabase.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:window.location.origin}
      });
      if(error)throw error;
    }catch(e){
      setAuthError(e.message);
    }
  }

  async function logout(){
    await supabase?.auth.signOut();
    setMessages([]);
    setImage('');
  }

  function pickModule(name){
    setActive(name);
    setMessages([]);
    setImage('');
    setSidebar(false);
    setNotice('');
  }

  async function send(e){
    e?.preventDefault();
    const q=prompt.trim();
    if(!q||busy)return;
    if(!session?.access_token){
      setNotice('Please sign in first.');
      return;
    }

    let content=q;
    if(file){
      if(file.type.startsWith('text/')||file.name.endsWith('.csv')||file.name.endsWith('.json')){
        content+=`\n\nAttached file (${file.name}):\n`+(await file.text()).slice(0,12000);
      }else{
        content+=`\n\nI attached ${file.name}. Please tell me how to analyze it. (This starter currently reads text files; image-based QC upload is planned for the next integration.)`;
      }
    }

    const next=[...messages,{role:'user',content}];
    setMessages(next);
    setPrompt('');
    setFile(null);
    setBusy(true);
    setNotice('');

    try{
      const r=await fetch('/api/chat',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${session.access_token}`
        },
        body:JSON.stringify({
          mode:active==='Photo & Image'?'AI Chat':
            active==='AI Design'?'AI Design':
            active==='Video AI'?'Video AI':
            active==='Documents'?'Documents':
            active==='Textile QC'?'Textile QC':
            active==='Translation'?'Translation':active,
          messages:next
        })
      });
      const d=await r.json();
      if(!r.ok)throw Error(d.error||'Request failed');
      setMessages([...next,{role:'assistant',content:d.answer}]);
    }catch(e){
      setMessages([...next,{role:'assistant',content:`⚠️ ${e.message}`}]);
    }finally{
      setBusy(false);
    }
  }

  async function generateImage(){
    if(!prompt.trim()||busy)return;
    setBusy(true);
    setNotice('');
    try{
      const r=await fetch('/api/image',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${session.access_token}`
        },
        body:JSON.stringify({prompt})
      });
      const d=await r.json();
      if(!r.ok)throw Error(d.error||'Image generation failed');
      setImage(d.image);
      setPrompt('');
    }catch(e){
      setNotice(e.message);
    }finally{
      setBusy(false);
    }
  }

  // PUBLIC HOMEPAGE - visible before login
  if(!session&&!showAuth){
    return (
      <main className="seo-home">
        <style>{`
          .seo-home{min-height:100vh;background:#080d1b;color:#f5f7ff;font-family:Arial,sans-serif;padding:35px 22px}
          .seo-inner{max-width:1050px;margin:auto}
          .seo-brand{font-size:28px;font-weight:800;color:#fff}
          .seo-brand span{color:#60a5fa}
          .seo-hero{text-align:center;padding:75px 0 55px}
          .seo-hero h1{font-size:clamp(36px,6vw,58px);margin:15px 0;color:#fff}
          .seo-hero p{font-size:18px;line-height:1.8;color:#b8c3d9;max-width:750px;margin:18px auto}
          .seo-btn{background:#2563eb;color:white;border:0;border-radius:10px;padding:14px 28px;font-size:16px;font-weight:bold;cursor:pointer;margin-top:18px}
          .seo-section{padding:35px 0}
          .seo-section h2{text-align:center;font-size:30px}
          .seo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:25px}
          .seo-card{background:#111b30;border:1px solid #263650;border-radius:14px;padding:22px}
          .seo-card h3{color:#93c5fd;margin-top:0}
          .seo-card p,.seo-section p{color:#b8c3d9;line-height:1.7}
          .seo-footer{text-align:center;color:#8291aa;padding:35px 0}
        `}</style>

        <div className="seo-inner">
          <div className="seo-brand">Mathan <span>AI</span></div>

          <section className="seo-hero">
            <div>YOUR AI WORKSPACE</div>
            <h1>Welcome to Mathan AI</h1>
            <p>
              Mathan AI is an AI-powered workspace for chatting, creative ideas,
              coding assistance, document support, textile QC guidance and
              multilingual communication.
            </p>
            <p>
              தமிழிலும் ஆங்கிலத்திலும் AI உதவியை ஒரே இடத்தில் பயன்படுத்துங்கள்.
            </p>
            <button className="seo-btn" onClick={()=>setShowAuth(true)}>
              Get Started / Sign In
            </button>
          </section>

          <section className="seo-section">
            <h2>Explore Mathan AI Tools</h2>
            <div className="seo-grid">
              <article className="seo-card">
                <h3>AI Chat</h3>
                <p>Ask questions and get AI assistance for everyday tasks, learning and work.</p>
              </article>
              <article className="seo-card">
                <h3>Photo & Image</h3>
                <p>Explore AI-powered image generation and creative image ideas.</p>
              </article>
              <article className="seo-card">
                <h3>Coding AI</h3>
                <p>Get help with programming, code explanations and debugging.</p>
              </article>
              <article className="seo-card">
                <h3>AI Design</h3>
                <p>Get creative ideas for logos, labels, posters and design projects.</p>
              </article>
              <article className="seo-card">
                <h3>Video AI</h3>
                <p>Get help preparing video scripts and storyboards.</p>
              </article>
              <article className="seo-card">
                <h3>Documents</h3>
                <p>Get assistance with drafting, understanding and working with text.</p>
              </article>
              <article className="seo-card">
                <h3>Textile QC</h3>
                <p>Get AI assistance with textile quality-control questions and QC report drafting.</p>
              </article>
              <article className="seo-card">
                <h3>Translation</h3>
                <p>Get multilingual translation assistance for your communication needs.</p>
              </article>
            </div>
          </section>

          <section className="seo-section">
            <h2>One Workspace for AI Assistance</h2>
            <p>
              Mathan AI brings multiple AI assistance tools together in one workspace.
              It is designed to support productivity, creative work, coding,
              textile-related tasks and communication in different languages.
            </p>
          </section>

          <section className="seo-section">
            <h2>Frequently Asked Questions</h2>
            <h3>What is Mathan AI?</h3>
            <p>Mathan AI is an AI-powered workspace with chat, creative, coding and productivity assistance.</p>
            <h3>Can I use Mathan AI in Tamil?</h3>
            <p>Yes. You can ask questions in Tamil or English.</p>
            <h3>How do I access Mathan AI tools?</h3>
            <p>Sign in to access the Mathan AI workspace and its available tools.</p>
          </section>

          <div className="seo-footer">
            © {new Date().getFullYear()} Mathan AI. All rights reserved.
          </div>
        </div>
      </main>
    );
  }

  // EXISTING LOGIN PAGE
  if(!session)return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="logo"><BrainCircuit size={28}/></div>
        <div className="eyebrow">ONE WORKSPACE. MANY POSSIBILITIES.</div>
        <h1>Welcome to <em>Mathan AI</em></h1>
        <p className="muted">Chat, create, code and work in your language.</p>
        <form onSubmit={auth}>
          <label>Email address</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/>
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" minLength="6" required/>
          <button className="primary" disabled={authBusy}>
            {authBusy?'Please wait…':authMode==='login'?'Sign in':'Create account'} <ChevronRight size={17}/>
          </button>
        </form>
        <div className="or"><span/>or<span/></div>
        <button className="google" onClick={google}><b>G</b> Continue with Google</button>
        {authError&&<div className="error">{authError}</div>}
        <p className="switch">
          {authMode==='login'?"Don't have an account?":"Already registered?"}
          {' '}
          <button onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setAuthError('');}}>
            {authMode==='login'?'Create account':'Sign in'}
          </button>
        </p>
        <button className="switch" onClick={()=>setShowAuth(false)}>
          Back to Mathan AI homepage
        </button>
        <small className="secure">Secure authentication powered by Supabase</small>
      </div>
    </main>
  );

  // EXISTING AI WORKSPACE
  return (
    <div className="shell">
      {sidebar&&<div className="scrim" onClick={()=>setSidebar(false)}/>}
      <aside className={`sidebar ${sidebar?'open':''}`}>
        <div className="brand">
          <span className="logo small"><BrainCircuit size={20}/></span>
          <b>Mathan <em>AI</em></b>
          <button className="close" onClick={()=>setSidebar(false)}><X/></button>
        </div>
        <button className="new" onClick={()=>pickModule('AI Chat')}><Plus size={17}/> New chat</button>
        <div className="navtitle">WORKSPACE</div>
        <nav>
          {modules.map(([n,d,I])=>
            <button key={n} className={active===n?'active':''} onClick={()=>pickModule(n)}>
              <I size={18}/><span>{n}</span>
            </button>
          )}
        </nav>
        <div className="sidebottom">
          <div className="plan">
            <Sparkles size={18}/>
            <div><b>Mathan AI</b><small>All-in-one assistant</small></div>
          </div>
          <div className="user">
            <span className="avatar">{session.user.email?.[0]?.toUpperCase()}</span>
            <div className="userinfo"><b>{session.user.email}</b><small>Signed in</small></div>
            <button title="Sign out" onClick={logout}><LogOut size={17}/></button>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <button className="menu" onClick={()=>setSidebar(true)}><PanelLeft/></button>
          <b className="mobilebrand">Mathan <em>AI</em></b>
          <div className="push"/>
          <span className="language"><Globe size={15}/> Multilingual</span>
          <button className="settings" title="Settings"><Settings size={18}/></button>
        </header>

        <section className="content">
          {messages.length===0&&!image?
            <div className="welcome">
              <div className="spark"><Sparkles/></div>
              <div className="eyebrow">YOUR AI WORKSPACE</div>
              <h1>{active==='AI Chat'?'What can I help you with?':active}</h1>
              <p className="muted">Ask in Tamil, English, Hindi or your preferred language.</p>
              <div className="cards">
                {modules.map(([n,d,I])=>
                  <button key={n} className={active===n?'chosen':''} onClick={()=>pickModule(n)}>
                    <span><I size={20}/></span>
                    <div><b>{n}</b><small>{d}</small></div>
                    <ChevronRight size={17}/>
                  </button>
                )}
              </div>
            </div>
          :
            <div className="conversation">
              {messages.map((m,i)=>
                <article className={`message ${m.role}`} key={i}>
                  <div className="bubbleicon">
                    {m.role==='assistant'?<BrainCircuit size={18}/>:<span>{session.user.email?.[0]?.toUpperCase()}</span>}
                  </div>
                  <div className="bubble">
                    <b>{m.role==='assistant'?'Mathan AI':'You'}</b>
                    <p>{m.content}</p>
                    {m.role==='assistant'&&
                      <button className="copy" onClick={()=>navigator.clipboard.writeText(m.content)}>
                        <Copy size={14}/> Copy
                      </button>
                    }
                  </div>
                </article>
              )}
              {image&&
                <div className="generated">
                  <img src={image}/>
                  <a href={image} download="mathan-ai-image.png"><Download size={15}/> Save image</a>
                </div>
              }
              {busy&&<div className="loading">Mathan AI is thinking<span>•••</span></div>}
              <div ref={bottom}/>
            </div>
          }
        </section>

        <div className="composerwrap">
          {notice&&<div className="notice">{notice}</div>}
          <form className="composer" onSubmit={active==='Photo & Image'?e=>{e.preventDefault();generateImage();}:send}>
            <textarea
              value={prompt}
              onChange={e=>setPrompt(e.target.value)}
              onKeyDown={e=>{
                if(e.key==='Enter'&&!e.shiftKey){
                  e.preventDefault();
                  active==='Photo & Image'?generateImage():send();
                }
              }}
              placeholder={active==='Photo & Image'?'Describe the image you want to create…':`Message Mathan AI about ${active}…`}
              rows="1"
            />
            <div className="composerbottom">
              <div className="attach">
                <button type="button" title="Attach a text file" onClick={()=>fileRef.current?.click()}>
                  <Paperclip size={16}/>
                </button>
                <input ref={fileRef} type="file" accept=".txt,.csv,.json,.md" hidden onChange={e=>setFile(e.target.files?.[0]||null)}/>
                {file&&<small>{file.name} <button type="button" onClick={()=>setFile(null)}>×</button></small>}
                <span>AI can make mistakes. Verify important information.</span>
              </div>
              <button className="send" disabled={!prompt.trim()||busy} type="submit">
                {active==='Photo & Image'?<ImagePlus size={18}/>:<Send size={18}/>}
              </button>
            </div>
          </form>
          <div className="foot">Mathan AI · Website + Desktop workspace</div>
        </div>
      </main>
    </div>
  );
}

