const express = require('express');
const { requireAuth } = require('./middleware/auth');
const authRouter = require('./routes/auth');
const notesRouter = require('./routes/notes');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

app.use('/auth', authRouter);
app.use('/notes', requireAuth, notesRouter);

app.listen(PORT, () => {
  console.log(`Second Brain server running at http://localhost:${PORT}`);
});
