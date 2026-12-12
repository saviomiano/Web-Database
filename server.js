// Reference [Week 11]: Load environment variables from .env using dotenv
require('dotenv').config();

// Reference [Weeks 9-12]: Express server and Mongoose ODM setup
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sports_scores';
const FRONTEND_ORIGINS = (process.env.FRONTEND_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
// Reference [Weeks 9 & 11]: Parse and serve static files
app.use(express.json());
app.use('/api', (req, res, next) => {
  const origin = req.get('Origin');

  if (origin && FRONTEND_ORIGINS.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public')));

// Reference [Weeks 11-12]: Mongoose Schema and Model with constraints and timestamps
const sportSchema = new mongoose.Schema(
  {
    sport_id: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 100
    },
    sport: {
      type: String,
      required: true,
      trim: true,
      minlength: 1
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    }
  },
  {
    timestamps: true
  }
);

const Sport = mongoose.model('Sport', sportSchema);
// Reference [Week 5 functions]: Rating classification from numeric score
function getRating(score) {
  if (score >= 80) {
    return 'Excellent';
  }

  if (score < 60) {
    return 'Low';
  }

  return 'Good';
}
// Reference [Weeks 9 & 11]: Database documents into clean JSON objects
function formatSport(doc) {
  return {
    id: doc._id,
    sport_id: doc.sport_id,
    sport: doc.sport,
    score: doc.score,
    rating: getRating(doc.score)
  };
}
// Reference [Week 11]: Six initial sports when the collection is empty
async function seedInitialSports() {
  const total = await Sport.countDocuments();

  if (total === 0) {
    const initialSports = [
      { sport_id: 1, sport: 'Racing', score: 75 },
      { sport_id: 2, sport: 'Skateboard', score: 82 },
      { sport_id: 3, sport: 'Football', score: 64 },
      { sport_id: 4, sport: 'Tennis', score: 90 },
      { sport_id: 5, sport: 'Basketball', score: 55 },
      { sport_id: 6, sport: 'Baseball', score: 70 }
    ];

    await Sport.bulkWrite(
      initialSports.map((sport) => ({
        updateOne: {
          filter: { sport_id: sport.sport_id },
          update: { $setOnInsert: sport },
          upsert: true
        }
      }))
    );
  }
}
// Reference [Week 12 CRUD]: Keep sport_id after deleting a record
async function renumberSports() {
  const sports = await Sport.find().sort({ sport_id: 1 });

  for (let i = 0; i < sports.length; i += 1) {
    sports[i].sport_id = i + 1;
    await sports[i].save();
  }
}
// Reference [Weeks 9, 11, 12]: Read all sports with Mongoose find()
app.get('/api/sports', async (req, res) => {
  try {
    await seedInitialSports();
    const sports = await Sport.find().sort({ sport_id: 1 });
    res.json(sports.map(formatSport));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch sports from MongoDB.' });
  }
});
// Reference [Week 12 CRUD]: Read a single sport by ID with Mongoose findById()
app.get('/api/sports/:id', async (req, res) => {
  try {
    const sport = await Sport.findById(req.params.id);

    if (!sport) {
      return res.status(404).json({ error: 'Sport not found.' });
    }

    res.json(formatSport(sport));
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid sport ID.' });
    }
    res.status(500).json({ error: 'Failed to retrieve sport.' });
  }
});
// Reference [Week 12 CRUD]: Create a new sport and Mongoose save()
app.post('/api/sports', async (req, res) => {
  try {
    await seedInitialSports();
    const count = await Sport.countDocuments();

    if (count >= 100) {
      return res.status(400).json({
        error: 'The maximum of 100 sports has been reached.'
      });
    }

    const sportName = typeof req.body.sport === 'string' ? req.body.sport.trim() : '';
    const score = Number(req.body.score);

    if (!sportName || Number.isNaN(score) || score < 0 || score > 100) {
      return res.status(400).json({
        error: 'Please enter a sport name and a score between 0 and 100.'
      });
    }

    const highest = await Sport.findOne().sort({ sport_id: -1 });
    const nextSportId = highest ? highest.sport_id + 1 : 1;

    if (nextSportId > 100) {
      return res.status(400).json({
        error: 'Unable to assign a valid sport_id within 1..100.'
      });
    }

    const newSport = new Sport({
      sport_id: nextSportId,
      sport: sportName,
      score
    });

    await newSport.save();
    res.status(201).json(formatSport(newSport));
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Failed to create sport.' });
  }
});
// Reference [Week 12 CRUD]: Delete a sport via Mongoose findByIdAndDelete()
app.delete('/api/sports/:id', async (req, res) => {
  try {
    const deleted = await Sport.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Sport not found.' });
    }

    await renumberSports();
    await seedInitialSports();
    res.status(204).send();
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid sport ID.' });
    }
    res.status(500).json({ error: 'Failed to delete sport.' });
  }
});
// Reference [Weeks 9 & 11]: Connect to MongoDB, seed initial data, and start Express
async function startServer() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
    await seedInitialSports();

    app.listen(PORT, () => {
      console.log(`Server is running! Open http://localhost:${PORT}`);
    });

  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
}

startServer();