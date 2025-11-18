import mongoose from "mongoose";

const CardSettingsSchema = new mongoose.Schema({
  price: { type: Number, required: true, default: 800 },
  currency: { type: String, default: "NGN" },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.model("CardSettings", CardSettingsSchema);
