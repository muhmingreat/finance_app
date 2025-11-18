import mongoose from "mongoose";

const targetSavingsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  targetName: {
    type: String,
    required: true,
    enum: ["Student", "Hajj", "House", "Christmas", "Wedding", "Vacation", "Ileya", "Custom"],
    default: "Custom",
  },
  customName: {
    type: String,
    trim: true,
  },
  targetAmount: {
    type: Number,
    required: true,
  },
  savedAmount: {
    type: Number,
    default: 0,
  },
  duration: {
    type: Number, 
    required: true,
  },
  startDate: {
    type: Date,
    default: Date.now,
  },
  endDate: {
    type: Date,
  },
  autoSave: {
    type: Boolean,
    default: false,
  },
  frequency: {
    type: String,
    enum: ["daily", "weekly", "monthly"],
    default: "monthly",
  },
  status: {
    type: String,
    enum: ["active", "completed", "closed"],
    default: "active",
  },
  penaltyRate: {
    type: Number, 
    default: 2,
  },
  locked: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

export default mongoose.model("TargetSavings", targetSavingsSchema);
