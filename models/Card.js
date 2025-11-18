import mongoose from "mongoose";

const cardSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    wallet: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true },

    cardNumber: { type: String, required: true },
    cvv: { type: String, required: true },
    expiryDate: { type: String, required: true },
    cardType: {
      type: String,
      enum: ["virtual", "physical"],
      default: "virtual",
    },
    balance: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isFrozen: { type: Boolean, default: false },
    provider: {
      type: String,
      enum: ["osave", "visa", "mastercard"],
      default: "osave",
    },
    maskedNumber: { type: String },
  },
  { timestamps: true }
);

// 🔐 Mask card number before saving
cardSchema.pre("save", function (next) {
  if (this.cardNumber && !this.maskedNumber) {
    this.maskedNumber = `**** **** **** ${this.cardNumber.slice(-4)}`;
  }
  next();
});

export default mongoose.model("Card", cardSchema);
