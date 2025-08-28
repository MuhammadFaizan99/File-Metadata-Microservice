// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const busboy = require('busboy'); // <— no multer

const app = express();

app.use(cors());
app.use('/public', express.static(path.join(process.cwd(), 'public')));

app.get('/', (_req, res) => {
  res.sendFile(path.join(process.cwd(), 'views', 'index.html'));
});

// FCC endpoint: POST /api/fileanalyse  (field name MUST be "upfile")
app.post('/api/fileanalyse', (req, res) => {
  // Ensure request is multipart/form-data
  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
    return res.status(400).json({ error: 'Content-Type must be multipart/form-data' });
  }

  const bb = busboy({ headers: req.headers });

  let filename = '';
  let mimetype = '';
  let size = 0;

  // file stream
  bb.on('file', (_fieldname, file, info) => {
    // FCC form uses field name "upfile", but we don't need to check it
    filename = info.filename || '';
    mimetype = info.mimeType || info.mimetype || '';

    file.on('data', (data) => { size += data.length; });
    file.on('limit', () => { /* optional: handle limits */ });
  });

  bb.on('finish', () => {
    if (!filename) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    return res.json({ name: filename, type: mimetype, size });
  });

  bb.on('error', (err) => {
    console.error('Busboy error:', err);
    res.status(500).json({ error: 'server error' });
  });

  req.pipe(bb);
});

// local listen; export for serverless (Vercel)
if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log('Your app is listening on port ' + port));
} else {
  module.exports = app;
}
