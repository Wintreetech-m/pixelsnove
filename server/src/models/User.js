import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 3, maxlength: 24 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  avatar: { type: String, default: '' },
  role: { type: String, enum: ['player', 'admin'], default: 'player' },
  credits: { type: Number, min: 0, default: 0 },
  experience: { type: Number, min: 0, default: 0 },
  playerLevel: { type: Number, min: 1, default: 1 },
  inventory: { type: [String], default: [] },
  achievements: { type: [String], default: [] }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
