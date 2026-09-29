const mongoose = require('mongoose');

const weatherDailySchema = new mongoose.Schema({
  locationKey: { type: String, required: true, trim: true, index: true },
  date: { type: Date, required: true, index: true },
  location: {
    type: { type: String, enum: ['Point'] },
    coordinates: { type: [Number], default: undefined },
  },
  geography: {
    state: { type: String, trim: true, default: '' },
    district: { type: String, trim: true, default: '' },
    block: { type: String, trim: true, default: '' },
    village: { type: String, trim: true, default: '' },
  },
  temperature: { type: Number, default: null },
  humidity: { type: Number, default: null },
  rainfall: { type: Number, default: null },
  source: { type: String, trim: true, default: 'SIMULATED' },
  status: { type: String, enum: ['LIVE', 'SIMULATED', 'CACHED'], default: 'SIMULATED' },
  providerMetadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

weatherDailySchema.index({ locationKey: 1, date: 1 }, { unique: true });
weatherDailySchema.index({ location: '2dsphere' }, { sparse: true });

module.exports = mongoose.model('WeatherDaily', weatherDailySchema);
