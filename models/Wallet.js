import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    balance: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "NGN" },

    transactionPin: { type: String, select: false },

    bank: {
      name: { type: String },
      accountNumber: { type: String },
      accountName: { type: String },
    },

    transactions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Transaction",
      },
    ],

    // 💰 Optional loan info
    activeLoan: { type: mongoose.Schema.Types.ObjectId, ref: "Loan" },
  },
  { timestamps: true }
);

export default mongoose.model("Wallet", walletSchema);


