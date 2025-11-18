// import Loan from "../models/Loan.js";
import { onlyAdmin } from "../middleware/authMiddleware.js";
import mongoose from "mongoose";
import Wallet from "../models/Wallet.js";
import Loan from "../models/Loan.js";
import Transaction from "../models/Transaction.js";
import { disburseLoan, 
  generateRepaymentLink, 
  simulateLoanApproval ,
  createVirtualAccount

} from "../services/flutterwaveLoanService.js"; 
import { sendEmail } from "../utils/email.js";


//  Request Loan
export const requestLoan = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { amount, durationMonths } = req.body;
    const userId = req.user._id;

    const wallet = await Wallet.findOne({ user: userId }).session(session);
    if (!wallet) throw new Error("Wallet not found");

    const [loan] = await Loan.create([{ user: userId, amount, durationMonths }], { session });

    const [transaction] = await Transaction.create(
      [{
        wallet: wallet._id,
        initiator: userId,
        type: "loan_request",
        amount,
        reference: `LOAN-${Date.now()}`,
        description: "Loan request submitted",
        loanId: loan._id,
        loanStatus: "requested",
        status: "pending",
      }],
      { session }
    );

    wallet.transactions.push(transaction._id);
    await wallet.save({ session });

    await session.commitTransaction();
    res.status(200).json({ message: "Loan request submitted", loan });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    res.status(500).json({ message: err.message });
  } finally {
    session.endSession();
  }
};
// controllers/loanController.js

export const approveLoan = async (req, res) => {
  try {
    const { loanId } = req.body;
    const loan = await Loan.findById(loanId).populate("user");
    if (!loan) throw new Error("Loan not found");

    // ✅ Ensure only admin can approve
    if (req.user.role !== "admin") throw new Error("Unauthorized");

    // ✅ Simulate loan approval logic
    // const approval = await simulateLoanApproval(loan.user);
    // if (!approval.success) {
    //   throw new Error("Loan rejected by sandbox");
    // }
const approval = { success: true }; // Force approval in dev

    // ✅ Auto-fill missing bank details
    let { bankCode, accountNumber, accountName } = loan.user;
    if (!bankCode || !accountNumber) {
      // Use dummy sandbox-safe defaults
      loan.user.bankName = "Access Bank (Sandbox)";
      loan.user.bankCode = "044";
      loan.user.accountNumber = "0690000032";
      loan.user.accountName = loan.user.fullName || "Test User";
      await loan.user.save();

      bankCode = "044";
      accountNumber = "0690000032";
      accountName = loan.user.fullName || "Test User";
    }

    // ✅ Skip real Flutterwave API call during development
    let transfer;
    if (process.env.NODE_ENV === "development") {
      console.log("🚀 Sandbox mode: skipping real Flutterwave disbursement");
      transfer = {
        status: "success",
        data: { reference: `SANDBOX-REF-${Date.now()}` },
      };
    } else {
      // Real disbursement in production
      transfer = await disburseLoan({
        accountBank: bankCode,
        accountNumber,
        amount: loan.amount,
        narration: "Osave Loan Disbursement",
        beneficiary_name: accountName,
      });

      if (transfer.status !== "success") {
        throw new Error("Flutterwave transfer failed");
      }
    }

    // ✅ Update Loan & Wallet
    loan.status = "approved";
    loan.transferRef = transfer.data.reference;
    await loan.save();

    const wallet = await Wallet.findOne({ user: loan.user._id });
    wallet.balance = (wallet.balance || 0) + loan.amount;
    wallet.activeLoan = loan._id;
    await wallet.save();

    await Transaction.create({
      wallet: wallet._id,
      initiator: loan.user._id,
      type: "loan_disbursement",
      amount: loan.amount,
      reference: transfer.data.reference,
      description: "Loan disbursed successfully",
      loanId: loan._id,
      loanStatus: "approved",
      status: "success",
    });

    sendEmail(
      loan.user.email,
      "Loan Approved",
      `₦${loan.amount} has been credited to your Osave wallet.`
    );

    res.status(200).json({
      message: "Loan approved successfully (sandbox mode)",
      loan,
      transfer,
    });
  } catch (err) {
    console.error("Loan approval error:", err);
    res.status(500).json({ message: err.message });
  }
};






export const initiateRepayment = async (req, res) => {
  try {
    const { loanId } = req.body;
    const loan = await Loan.findById(loanId).populate("user");
    if (!loan) throw new Error("Loan not found");

    const totalRepayment = loan.amount * (1 + loan.interestRate / 100);

    const payment = await generateRepaymentLink({
      email: loan.user.email,
      amount: totalRepayment,
      loanId,
    });

    res.status(200).json({
      message: "Repayment link created successfully",
      repaymentLink: payment.data.link,
    });
  } catch (err) {
    console.error("Repayment link error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getAllLoans = async (req, res) => {
  try {
    const loans = await Loan.find()
      .populate("user", "fullName email")
      .sort({ createdAt: -1 });

    res.status(200).json({ loans });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getUserLoans = async (req, res) => {
  try {
    const loans = await Loan.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ loans });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


