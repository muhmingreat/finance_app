// controllers/vtuController.js
import mongoose from "mongoose";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { buyAirtime, buyData } from "../services/vtuSandboxService.js";
import { sendEmail } from "../utils/email.js";
import { transferReceiptTemplate } from "../utils/emailTemplate.js";

export const purchaseAirtime = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { phone, network, amount, pin } = req.body;
    const userId = req.user._id;

    // 🧭 Find wallet
    const wallet = await Wallet.findOne({ user: userId }).session(session);
    if (!wallet) throw new Error("Wallet not found");
    if (wallet.balance < amount) throw new Error("Insufficient balance");

    // (Optional) 🔒 Verify transaction pin here (compare hash)
    // e.g. bcrypt.compare(pin, wallet.transactionPin)

    // 🧾 Create pending transaction
    const [transaction] = await Transaction.create(
      [
        {
          wallet: wallet._id,
          type: "debit",
          amount,
          reference: `VTU-AIR-${Date.now()}`,
          description: `Airtime to ${phone}`,
          status: "pending",
          initiator: userId,
        },
      ],
      { session }
    );

    // 💳 Deduct from wallet balance
    wallet.balance -= amount;
    wallet.transactions.push(transaction._id);
    await wallet.save({ session });

    // ✅ Commit local DB updates before calling provider
    await session.commitTransaction();
    session.endSession();

    // 🌐 Call fake provider (sandbox)
    let providerResp;
    try {
      providerResp = await buyAirtime(phone, network, amount);
    } catch (providerErr) {
      // ❌ Provider failed → refund + mark failed
      await Wallet.findByIdAndUpdate(wallet._id, { $inc: { balance: amount } });
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: { status: "failed", description: providerErr.message },
      });
      throw new Error("Airtime provider failed — wallet refunded.");
    }

    // ✅ Provider succeeded → mark success
    await Transaction.findByIdAndUpdate(transaction._id, {
      $set: {
        status: "success",
        reference: providerResp.providerRef,
        description: `Airtime sent to ${phone}`,
      },
    });

    // 📧 Email receipt
    sendEmail(
      req.user.email,
      "Osave - Airtime Receipt",
      `₦${amount} airtime successfully sent to ${phone}`,
      transferReceiptTemplate({
        senderName: req.user.fullName,
        recipientName: phone,
        amount,
        reference: providerResp.transactionId,
        date: new Date(),
      })
    );

    return res.status(200).json({
      message: "Airtime purchase successful",
      data: providerResp,
    });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    console.error("Airtime error:", err);
    res.status(500).json({ message: err.message });
  }
};

// 💾 Purchase Data
export const purchaseData = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { phone, network, plan, pin } = req.body;
    const userId = req.user._id;

    // 🧭 Find wallet
    const wallet = await Wallet.findOne({ user: userId }).session(session);
    if (!wallet) throw new Error("Wallet not found");

    // 🧾 Create transaction
    const [transaction] = await Transaction.create(
      [
        {
          wallet: wallet._id,
          type: "debit",
          amount: 0, // optional, data plan can have dynamic cost
          reference: `VTU-DATA-${Date.now()}`,
          description: `Data plan for ${phone}`,
          status: "pending",
          initiator: userId,
        },
      ],
      { session }
    );

    wallet.transactions.push(transaction._id);
    await wallet.save({ session });
    await session.commitTransaction();
    session.endSession();

    // 🌐 Call mock API
    const providerResp = await buyData(phone, network, plan);

    // ✅ Mark success
    await Transaction.findByIdAndUpdate(transaction._id, {
      $set: {
        status: "success",
        reference: providerResp.providerRef,
      },
    });

    // 📧 Email user
    sendEmail(
      req.user.email,
      "Osave - Data Purchase Receipt",
      `Data plan activated for ${phone}`,
      transferReceiptTemplate({
        senderName: req.user.fullName,
        recipientName: phone,
        amount: providerResp.amount || "Varies",
        reference: providerResp.transactionId,
        date: new Date(),
      })
    );

    res.status(200).json({ message: "Data purchase successful", data: providerResp });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    console.error("Data purchase error:", err);
    res.status(500).json({ message: err.message });
  }
};
