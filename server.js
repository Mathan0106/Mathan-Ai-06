import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {createClient} from '@supabase/supabase-js';
const app=express(),PORT=process.env.PORT||8787,__dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({limit:'15mb'}));
const supaUrl=process.env.VITE_SUPABASE_URL, supaKey=process.env.VITE_SUPABASE_ANON_KEY;
async function requireUser(req,res,next){try{const h=req.headers.authorization||'';const token=h.startsWith('Bearer ')?h.slice(7):'';if(!token)return res.status(401).json({error:'Please sign in first.'});if(!supaUrl||!supaKey)return res.status(503).json({error:'Supabase settings are missing in .env.'});const client=createClient(supaUrl,supaKey);const {data,error}=await client.auth.getUser(token);if(error||!data.user)return res.status(401).json({error:'Session expired. Please sign in again.'});req.user=data.user;next();}catch(e){res.status(401).json({error:'Could not verify login.'});}}
const prompts={
 'AI Chat':'You are Mathan AI, a helpful multilingual assistant. Reply in the language used by the user. Be accurate and practical.',
 'Coding AI':'You are Mathan AI Coding Assistant. Write working code, explain setup simply, and debug errors carefully.',
 'AI Design':'You are Mathan AI Design Assistant. Help create professional design concepts, layouts, colors, print-ready specifications and prompts.',
 'Textile QC':'You are a textile quality-control expert. Identify fabric, weaving, stitching and printing defects; explain likely causes and inspection/reporting methods. Do not claim certainty from unclear images.',
 'Documents':'You are a document assistant. Help draft, summarize, structure and analyze document text supplied by the user.',
 'Translation':'Translate accurately. Preserve names, measurements, technical terms and formatting.',
 'Video AI':'You are a video planning assistant. Create scripts, shot lists, storyboards and production plans.'
};
app.post('/api/chat',requireUser,async(req,res)=>{try{if(!process.env.AI_API_KEY)return res.status(503).json({error:'AI provider key is not configured. Add AI_API_KEY in .env.'});const mode=String(req.body.mode||'AI Chat');const msgs=Array.isArray(req.body.messages)?req.body.messages.slice(-16):[];if(!msgs.length)return res.status(400).json({error:'Enter a message.'});const messages=[{role:'system',content:prompts[mode]||prompts['AI Chat']},...msgs.map(m=>({role:m.role==='assistant'?'assistant':'user',content:typeof m.content==='string'?m.content.slice(0,20000):m.content}))];const base=(process.env.AI_BASE_URL||'https://openrouter.ai/api/v1').replace(/\/$/,'');const r=await fetch(base+'/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${process.env.AI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.AI_MODEL||'openai/gpt-4o-mini',messages,temperature:0.7})});const d=await r.json();if(!r.ok)return res.status(r.status).json({error:d.error?.message||'AI provider request failed.'});res.json({answer:d.choices?.[0]?.message?.content||'No response returned.'});}catch(e){console.error(e);res.status(500).json({error:'Server error. Check your AI provider settings.'});}});
app.post('/api/image',requireUser,async(req,res)=>{try{if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:'Image generation needs an OpenAI API key. Add OPENAI_API_KEY in .env.'});const prompt=String(req.body.prompt||'').slice(0,4000);if(!prompt)return res.status(400).json({error:'Describe the image first.'});const r=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-image-1',prompt,size:'1024x1024'})});const d=await r.json();if(!r.ok)return res.status(r.status).json({error:d.error?.message||'Image generation failed.'});res.json({image:d.data?.[0]?.b64_json?`data:image/png;base64,${d.data[0].b64_json}`:d.data?.[0]?.url});}catch(e){res.status(500).json({error:'Image service error.'});}});
app.get('/api/health',(_req,res)=>res.json({ok:true,aiConfigured:Boolean(process.env.AI_API_KEY),imageConfigured:Boolean(process.env.OPENAI_API_KEY),authConfigured:Boolean(supaUrl&&supaKey)}));
if(process.env.NODE_ENV==='production'){app.use(express.static(path.join(__dirname,'dist')));app.get('*',(_req,res)=>res.sendFile(path.join(__dirname,'dist','index.html')));}
app.listen(PORT,()=>console.log(`Mathan AI API ready at http://localhost:${PORT}`));
