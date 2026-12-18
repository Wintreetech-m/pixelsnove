import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  gameId: { type: mongoose.Schema.Types.ObjectId, ref: 'Game', required: true },
  level: { type: Number, min: 1, default: 1 },
  highestScore: { type: Number, min: 0, default: 0 },
  completedLevels: { type: [Number], default: [] },
  playtime: { type: Number, min: 0, default: 0 },
  savedGameState: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });
progressSchema.index({ userId: 1, gameId: 1 }, { unique: true });

export default mongoose.model('PlayerGameProgress', progressSchema);
