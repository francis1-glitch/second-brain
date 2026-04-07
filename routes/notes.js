const express = require('express');
const db = require('../db');

const router = express.Router();

function parseNote(note) {
  note.tags = JSON.parse(note.tags);
  return note;
}

// POST /notes
router.post('/', (req, res) => {
  const { title, body = '', tags = [] } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });

  const now = new Date().toISOString();
  const result = db
    .prepare('INSERT INTO notes (userId, title, body, tags, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, title, body, JSON.stringify(tags), now, now);

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(parseNote(note));
});

// GET /notes
router.get('/', (req, res) => {
  const { search } = req.query;
  let notes;
  if (search) {
    notes = db
      .prepare('SELECT * FROM notes WHERE userId = ? AND (title LIKE ? OR body LIKE ?) ORDER BY updatedAt DESC')
      .all(req.user.id, `%${search}%`, `%${search}%`);
  } else {
    notes = db
      .prepare('SELECT * FROM notes WHERE userId = ? ORDER BY updatedAt DESC')
      .all(req.user.id);
  }
  res.json(notes.map(parseNote));
});

// GET /notes/:id
router.get('/:id', (req, res) => {
  const note = db
    .prepare('SELECT * FROM notes WHERE id = ? AND userId = ?')
    .get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  res.json(parseNote(note));
});

// PUT /notes/:id
router.put('/:id', (req, res) => {
  const note = db
    .prepare('SELECT * FROM notes WHERE id = ? AND userId = ?')
    .get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });

  const title = req.body.title ?? note.title;
  const body = req.body.body ?? note.body;
  const tags = req.body.tags !== undefined ? req.body.tags : JSON.parse(note.tags);
  const updatedAt = new Date().toISOString();

  db.prepare('UPDATE notes SET title = ?, body = ?, tags = ?, updatedAt = ? WHERE id = ? AND userId = ?')
    .run(title, body, JSON.stringify(tags), updatedAt, req.params.id, req.user.id);

  const updated = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  res.json(parseNote(updated));
});

// DELETE /notes/:id
router.delete('/:id', (req, res) => {
  const result = db
    .prepare('DELETE FROM notes WHERE id = ? AND userId = ?')
    .run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });
  res.status(204).send();
});

module.exports = router;
