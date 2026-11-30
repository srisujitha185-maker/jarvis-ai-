import express from 'express';

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('வணக்கம்! Jarvis server ஓடுகிறது');
});

app.listen(PORT, () => console.log('Running on ' + PORT));
