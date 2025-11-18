import mongoose from "mongoose";

const esusuSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ["daily", "weekly", "monthly", "yearly"],
    required: true,
  },
  amount: { type: Number, required: true },
  maxParticipants: { type: Number, required: true },
  serviceChargePercent: { type: Number, default: 1 },
  participants: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      hasReceived: { type: Boolean, default: false },
      joinedAt: { type: Date, default: Date.now },
    },
  ],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  roundNumber: { type: Number, default: 1 },
  maxRounds: { type: Number, default: 0 },
  currentWinner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  totalPot: { type: Number, default: 0 },
  startDate: { type: Date, default: Date.now },
  closeDate: { type: Date, required: true }, // new field
  lastCashoutDate: { type: Date, default: null },
  nextCashoutDate: { type: Date, required: true },
  status: { type: String, enum: ["active", "completed"], default: "active" },
  deletedByUser: { type: Boolean, default: false }, // soft delete for user
  permanentlyDeleted: { type: Boolean, default: false }, // admin delete
});

export default mongoose.model("Esusu", esusuSchema);
