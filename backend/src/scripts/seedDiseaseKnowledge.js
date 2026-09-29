/* eslint-disable no-console */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const DiseaseKnowledge = require('../models/DiseaseKnowledge');
const seed = require('../seeds/diseaseKnowledge.seed');

(async () => {
  if (process.env.NODE_ENV === 'production' && String(process.env.ALLOW_DRAFT_DISEASE_SEED || '').toLowerCase() !== 'true') {
    throw new Error('Draft disease-knowledge seeding is disabled in production unless ALLOW_DRAFT_DISEASE_SEED=true is explicitly set.');
  }
  await connectDB();
  for (const row of seed) {
    await DiseaseKnowledge.findOneAndUpdate(
      { diseaseId: row.diseaseId },
      { $set: { ...row, validationStatus: 'DRAFT' } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`Seeded ${seed.length} DRAFT decision-support disease records.`);
})().catch((error) => {
  console.error('[seed:diseases] failed:', error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
});
