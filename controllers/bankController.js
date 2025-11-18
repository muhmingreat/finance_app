import mongoose from "mongoose";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { sendBankTransfer, verifyAccount } from "../services/bankService.js";
import { getBanks } from "../services/bankService.js";
import { sendEmail } from "../utils/email.js";
import { transferReceiptTemplate } from "../utils/emailTemplate.js";

// ✅ Transfer to Bank Controller
export const transferToBank = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { bankName, accountNumber, accountName, amount, pin } = req.body;
     if (process.env.NODE_ENV !== "production") {
    console.log("💡 Mocking bank transfer (sandbox mode)...");
    await new Promise((resolve) => setTimeout(resolve, 2000)); // simulate delay
    return {
      providerRef: `MOCK-${Date.now()}`,
      message: `Mock transfer successful to ${accountName}`,
    };
  
  }
    const userId = req.user._id;

    const wallet = await Wallet.findOne({ user: userId }).session(session);
    
    if (!wallet) throw new Error("Wallet not found");
    if (wallet.balance < amount) throw new Error("Insufficient balance");

    const [transaction] = await Transaction.create(
      [
        {
          wallet: wallet._id,
          initiator: userId,
          type: "transfer",
          amount,
          reference: `BANK-${Date.now()}`,
          description: `Transfer to ${accountName} (${bankName})`,
          status: "pending",
          bankName,
          accountNumber,
          accountName,
        },
      ],
      { session }
    );

    wallet.balance -= amount;
    wallet.transactions.push(transaction._id);
    await wallet.save({ session });

    await session.commitTransaction();
    session.endSession();

    // 🔹 Flutterwave bank transfer
    let providerResp;
    try {
      providerResp = await sendBankTransfer({
        bankName,
        accountNumber,
        accountName,
        amount,
      });
    } catch (error) {
      console.error("🔴 Flutterwave transfer error:", error.response?.data || error.message);
  
      await Wallet.findByIdAndUpdate(wallet._id, { $inc: { balance: amount } });
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: { status: "failed", description: error.message },
      });
      throw new Error("Bank transfer failed. Wallet refunded.");
    }

    await Transaction.findByIdAndUpdate(transaction._id, {
      $set: { status: "success", reference: providerResp.providerRef },
    });

    sendEmail(
      req.user.email,
      "Osave Bank Transfer Receipt",
      providerResp.message,
      transferReceiptTemplate({
        senderName: req.user.fullName,
        recipientName: accountName,
        amount,
        reference: providerResp.providerRef,
        date: new Date(),
      })
    );

    res.status(200).json({ message: "Transfer successful", data: providerResp });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    console.error("❌ Bank transfer error:", err);
    res.status(500).json({ message: err.message });
  }
};

// ✅ Verify Account Controller
export const verifyAccountController = async (req, res) => {
  try {
    const { accountNumber, bankCode } = req.body;
    const result = await verifyAccount({ accountNumber, bankCode });
    res.status(200).json(result);
  } catch (error) {
    console.error("❌ Error verifying account:", error);
    res.status(500).json({ message: "Account verification failed" });
  }
};

// ✅ List Banks Controller
export const listBanks = async (req, res) => {
  try {
    const banks = await getBanks();
    res.status(200).json(banks);
  } catch (error) {
    console.error("❌ Error fetching banks:", error.message);
    res.status(500).json({ message: "Failed to fetch banks" });
  }
};


