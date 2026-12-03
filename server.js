const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'https://a1-e.oneapp.dev')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.disable('x-powered-by');
app.use(cors({
  origin(origin, callback) {
    // Allow health checks and other requests that do not come from a browser page.
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json({ limit: '10kb' }));

// Demo storage only: registrations are lost whenever the server restarts.
let registrations = [];
let nextRegistrationId = 1;

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/registrations', (req, res) => {
  const { firstName, lastName, program } = req.body || {};
  if (![firstName, lastName, program].every((value) => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ error: 'Le prénom, le nom et la filière sont requis.' });
  }

  const registration = {
    id: nextRegistrationId++,
    firstName: firstName.trim().slice(0, 80),
    lastName: lastName.trim().slice(0, 80),
    program: program.trim().slice(0, 120),
  };
  registrations.unshift(registration);
  res.status(201).json(registration);
});

app.get('/api/registrations', (req, res) => {
  res.json(registrations);
});

app.delete('/api/registrations/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = registrations.findIndex((entry) => entry.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Inscription introuvable.' });
  }

  const [removed] = registrations.splice(index, 1);
  res.json(removed);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Le corps de la requête JSON est invalide.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La requête est trop volumineuse.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur.' });
});

app.listen(PORT, () => {
  console.log(`API démarrée sur le port ${PORT}`);
});
