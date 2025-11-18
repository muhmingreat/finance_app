import mongoose from "mongoose";

const loanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    interestRate: { type: Number, default: 10 },
    durationMonths: { type: Number, required: true },
    status: {
  type: String,
  enum: ["pending", "approved", "repaid", "rejected"],
  default: "pending",
},

   
    repaymentDate: { type: Date },
    transferRef: {type: String},
    repaymentLink: {type: String}
  },
  { timestamps: true }
);

export default mongoose.model("Loan", loanSchema);
