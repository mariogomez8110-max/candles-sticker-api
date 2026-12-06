export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt, sessionId } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Falta el texto del diseño' });

  // Controlar intentos: máximo 2 por sesión
  const attempts = global.attempts || {};
  const count = attempts[sessionId] || 0;
  if (count >= 50) {
    return res.status(429).json({ error: 'Límite de 3 intentos alcanzado' });
  }
  attempts[sessionId] = count + 1;
  global.attempts = attempts;

  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-image-2',
          quality: 'medium',
        prompt: `Sticker navideño circular para tapa de vela. Diseño: ${prompt}. Composición redonda completa, con el dibujo centrado y llenando todo el círculo, con fondo propio de color suave, sin recortes en los bordes, estilo elegante.`,
        n: 1,
        size: '1024x1024'
      })
    });
    
    const data = await response.json();
        if (!response.ok) {
      console.error('OpenAI error:', JSON.stringify(data));
      return res.status(500).json({ error: 'OpenAI: ' + (data.error && data.error.message ? data.error.message : 'error desconocido') });
    }
    const imageUrl = 'data:image/png;base64,' + data.data[0].b64_json;
    const response2 = await fetch('https://api.openai.com/v1/images/generations', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
  },
  body: JSON.stringify({
    model: 'gpt-image-2',
    quality: 'medium',
    prompt: `Etiqueta navideña horizontal para vaso de vela. Diseño: ${prompt}. Composición horizontal completa que llena todo el rectángulo, con fondo propio de color suave, sin recortes en los bordes, estilo elegante.`,
    n: 1,
    size: '1536x1024'
  })
});
const data2 = await response2.json();
if (!response2.ok) {
  return res.status(500).json({ error: 'OpenAI: ' + (data2.error && data2.error.message ? data2.error.message : 'error desconocido') });
}
const labelUrl = 'data:image/png;base64,' + data2.data[0].b64_json;
    res.status(200).json({ imageUrl,labelUrl, attemptsLeft: 50 - attempts[sessionId] });
  } catch (error) {
    res.status(500).json({ error: 'Error generando imagen' });
  }
}
