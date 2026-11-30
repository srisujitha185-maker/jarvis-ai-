import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '1mb' }));
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const page = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Jarvis</title>
<style>
body{margin:0;background:#0b1020;color:#eef;font-family:sans-serif;height:100dvh;display:flex;flex-direction:column}
header{padding:12px;display:flex;justify-content:space-between;color:#5ee7ff;font-size:20px}
#chat{flex:1;overflow-y:auto;padding:12px}
#chat p{padding:10px 14px;border-radius:14px;background:#1c2540;white-space:pre-wrap;width:fit-content;max-width:85%}
#chat p.user{background:#2563eb;margin-left:auto}
footer{display:flex;gap:6px;padding:10px}
input{flex:1;min-width:0;padding:12px;border-radius:20px;border:0;font-size:16px}
button{padding:10px 14px;border:0;border-radius:20px;background:#5ee7ff;color:#000}
</style>
<header><b>🤖 Jarvis</b><button id="clear">அழி</button></header>
<div id="chat"></div>
<footer><button id="mic">🎤</button><input id="msg" placeholder="கேள்வி கேளுங்கள்"><button id="btn">➤</button></footer>
<script>
const $ = id => document.getElementById(id);
let history = [];
try { history = JSON.parse(localStorage.getItem('chat')) || []; } catch (e) {}
function add(text, role) {
  const p = document.createElement('p');
  p.className = role;
  p.textContent = text;
  $('chat').appendChild(p);
  p.scrollIntoView();
  return p;
}
history.forEach(m => add(m.text, m.role));
function save() {
  try { localStorage.setItem('chat', JSON.stringify(history)); } catch (e) {}
}
function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ta-IN';
  speechSynthesis.speak(u);
}
async function send(voice) {
  const text = $('msg').value.trim();
  if (!text || $('btn').disabled) return;
  $('msg').value = '';
  $('btn').disabled = $('clear').disabled = true;
  add(text, 'user');
  const wait = add('...', 'model');
  try {
    const r = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, history: history.slice(-20) })
    });
    const data = await r.json();
    wait.textContent = data.reply;
    if (data.ok) {
      history.push({ role: 'user', text: text }, { role: 'model', text: data.reply });
      history = history.slice(-20);
      save();
      if (voice) speak(data.reply);
    }
  } catch (e) {
    wait.textContent = 'Error வந்தது. மீண்டும் முயற்சிக்கவும்.';
  }
  $('btn').disabled = $('clear').disabled = false;
}
$('btn').onclick = () => send(false);
$('msg').onkeydown = e => { if (e.key === 'Enter') send(false); };
$('clear').onclick = () => { history = []; save(); $('chat').textContent = ''; };
$('mic').onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert('Chrome-ல் திறக்கவும்');
  if (window.speechSynthesis) speechSynthesis.cancel();
  const rec = new SR();
  rec.lang = 'ta-IN';
  rec.onstart = () => $('mic').textContent = '🔴';
  rec.onend = () => $('mic').textContent = '🎤';
  rec.onerror = e => alert('Mic error: ' + e.error);
  rec.onresult = e => { $('msg').value = e.results[0][0].transcript; send(true); };
  rec.start();
};
</script>`;

app.get('/', (req, res) => res.send(page));
app.post('/chat', async (req, res) => {
  try {
    const past = Array.isArray(req.body.history) ? req.body.history.slice(-20) : [];
    const contents = past.map(m => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m.text).slice(0, 4000) }]
    }));
    contents.push({ role: 'user', parts: [{ text: String(req.body.message).slice(0, 2000) }] });
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: { systemInstruction: 'You are Jarvis, a helpful assistant. Reply briefly in Tamil.' }
    });
    res.json({ ok: true, reply: response.text });
  } catch (e) {
    console.error(e.message);
    res.json({ ok: false, reply: 'Error வந்தது. சிறிது நேரம் கழித்து முயற்சிக்கவும்.' });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Jarvis running'));
