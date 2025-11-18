import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    wallet: { type: mongoose.Schema.Types.ObjectId, ref: "Wallet", required: true },
    initiator: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    counterpartyUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    type: {
      type: String,
      enum: [
        "credit",
        "debit",
        "bill_payment",
        
        "bill_payment",
        "transfer",
        "loan_request",
        "loan_disbursement",
        "loan_repayment",
        "esusu_contribution",
        "esusu_payout",
        "service_charge",
        "target_deposit",
        "info",
         "smart_save",
        "smart_save_withdrawal",
        "target_withdrawal",
        "target_auto_deduction",
        

      ],
      required: true,
    },


    amount: { type: Number, required: true },
    reference: { type: String, required: true, unique: true },
    description: { type: String },
    status: {
      type: String,
      enum: ["pending", "success", "failed"],
      default: "success",
    },


    billType: {
      type: String,
      enum: ["electricity", "airtime", "data", "cable","other", "none"],
      default: "none",
    },
    meterNumber: { type: String },
    
    disco: { type: String },
    phoneNumber: { type: String },


    bankName: { type: String },
    accountNumber: { type: String },
    accountName: { type: String },


    loanId: { type: mongoose.Schema.Types.ObjectId, ref: "Loan" },
    loanStatus: {
      type: String,
      enum: ["requested", "approved", "repaid", "rejected"],
      default: null,
    },

     targetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TargetSavings",
    },
  },
  { timestamps: true }
);

transactionSchema.pre("save", function (next) {
  if (!this.reference) {
    this.reference = `TX-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  }
  next();
});
export default mongoose.model("Transaction", transactionSchema);

