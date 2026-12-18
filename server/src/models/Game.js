import mongoose from 'mongoose';

const gameSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  description: { type: String, required: true },
  category: { type: String, required: true, enum: ['Strategy', 'Racing', 'Survival', 'Puzzle', 'Adventure', 'Defense'] },
  thumbnail: { type: String, default: '' },
  status: { type: String, enum: ['draft', 'published', 'disabled'], default: 'published', index: true }
}, { timestamps: true });

export default mongoose.model('Game', gameSchema);
