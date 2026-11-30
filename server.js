import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json());
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const page = `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<h2>🤖 Jarvis</h2>
<div id="chat" style="white-space:pre-wrap"></div>
<input id="msg" placeholder="கேள்வி கேளுங்கள்" style="width:70%;padding:10px">
<button id="btn" style="padding:10px">Send</button>
<script>
const chat = document.getElementById('chat');
const msg = document.getElementById('msg');
const btn = document.getElementById('btn');
function add(text) {
  const p = document.createElement('p');
  p.textContent = text;
  chat.appendChild(p);
  return p;
}
btn.onclick = async () => {
  const text = msg.value.trim();
  if (!text) return;
  add('நீங்கள்: ' + text);
  msg.value = '';
  btn.disabled = true;
  const wait = add('Jarvis: ...');
  try {
    const r = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });
    const data = await r.json();
    wait.textContent = 'Jarvis: ' + data.reply;
  } catch (e) {
    wait.textContent = 'Error வந்தது';
  }
  btn.disabled = false;
};
</script>`;

app.get('/', (req, res) => res.send(page));

app.post('/chat', async (req, res) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: String(req.body.message).slice(0, 2000),
      config: { systemInstruction: 'You are Jarvis, a helpful assistant. Reply briefly in Tamil.' }
    });
    res.json({ reply: response.text });
  } catch (e) {
    console.error(e.message);
    res.json({ reply: 'Error வந்தது. Render logs பாருங்கள்.' });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Jarvis running'));
