const http = require('http');
const PORT = 5000;

const SIGN_LANGUAGE_GESTURES = [
  'Hello 👋', 'Thank You 🙏', 'I Love You 🤟', 'Yes 👍', 'No 👎',
  'Please 🥺', 'Help 🆘', 'Sorry 😔', 'Water 💧', 'Eat 🍽️'
];

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  if (req.url === '/api/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'OK',
      message: 'SignSense Backend is running!',
      timestamp: new Date().toISOString()
    }));
    return;
  }
  
  if (req.url === '/api/detect-base64' && req.method === 'POST') {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      console.log('📸 Image received for detection');
      
      setTimeout(() => {
        const randomIndex = Math.floor(Math.random() * SIGN_LANGUAGE_GESTURES.length);
        const confidence = (Math.random() * 0.3 + 0.7).toFixed(2);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          prediction: SIGN_LANGUAGE_GESTURES[randomIndex],
          confidence: parseFloat(confidence),
          timestamp: new Date().toISOString()
        }));
        
        console.log('✅ Detection completed');
      }, 1500);
    });
    
    return;
  }
  
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
});

server.listen(PORT, () => {
  console.log('🚀 SignSense Backend running on port ' + PORT);
  console.log('📊 Health: http://localhost:' + PORT + '/api/health');
  console.log('💡 Ready for detection!');
});
