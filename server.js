const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'designs.json');

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function readDb() {
  if (!fs.existsSync(DB_PATH)) return [];
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(designs) {
  fs.writeFileSync(DB_PATH, JSON.stringify(designs, null, 2));
}

app.get('/api/designs', (req, res) => {
  const designs = readDb().map(({ shapes, ...rest }) => rest);
  designs.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
  res.json(designs);
});

app.get('/api/designs/:id', (req, res) => {
  const designs = readDb();
  const design = designs.find(d => d.id === req.params.id);
  if (!design) return res.status(404).json({ error: 'Design not found' });
  res.json(design);
});

app.post('/api/designs', (req, res) => {
  const { name, author, type, shapes, thumbnail } = req.body;
  if (!name || !shapes || !Array.isArray(shapes)) {
    return res.status(400).json({ error: 'name and shapes[] are required' });
  }
  const designs = readDb();
  const now = new Date().toISOString();
  const design = {
    id: crypto.randomUUID(),
    name: name.slice(0, 100),
    author: (author || 'Anonymous').slice(0, 50),
    type: type || 'hat',
    shapes,
    thumbnail: thumbnail || null,
    created_at: now,
    updated_at: now,
  };
  designs.push(design);
  writeDb(designs);
  res.status(201).json({ id: design.id });
});

app.put('/api/designs/:id', (req, res) => {
  const { name, author, type, shapes, thumbnail } = req.body;
  const designs = readDb();
  const idx = designs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Design not found' });
  designs[idx] = {
    ...designs[idx],
    name: name.slice(0, 100),
    author: (author || 'Anonymous').slice(0, 50),
    type: type || 'hat',
    shapes,
    thumbnail: thumbnail || null,
    updated_at: new Date().toISOString(),
  };
  writeDb(designs);
  res.json({ ok: true });
});

app.delete('/api/designs/:id', (req, res) => {
  const designs = readDb();
  const idx = designs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Design not found' });
  designs.splice(idx, 1);
  writeDb(designs);
  res.json({ ok: true });
});

app.get('/edit/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Accessory Designer running at http://localhost:${PORT}`);
});
