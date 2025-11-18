import { sendSMS } from "../utils/sms.js";
import { transferReceiptSMSTemplate, receiveMoneySMSTemplate } from "../utils/smsTemplate.js";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { v4 as uuidv4 } from "uuid";
import mongoose from "mongoose";
import { io } from "../app.js";
import { sendEmail } from "../utils/email.js";
import { transferReceiptTemplate } from "../utils/emailTemplate.js";
import bcrypt from "bcryptjs";
import { formatPhone } from "../utils/phoneFormat.js"; 
import { autoSmartSave } from "./smartSaveController.js";



// 💰 Fund wallet
export const fundWallet = async (req, res) => {
  try {
    const { amount } = req.body;
    const wallet = await Wallet.findOne({ user: req.user._id });

    wallet.balance += amount;
    await wallet.save();

    const transaction = await Transaction.create({
      wallet: wallet._id,
      type: "credit",
      amount,
      reference: uuidv4(),
      description: "Wallet funded",
    });

    res.json({
      message: "Wallet funded successfully",
      balance: wallet.balance,
      transaction,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


const userSocketMap = new Map();

export const transferFunds = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { phone, amount: rawAmount, pin } = req.body;
    const amount = Number(rawAmount);

    if (!phone || !amount || amount <= 0)
      return res.status(400).json({ message: "Invalid input" });

    // 🧾 Verify sender
    const senderUser = await User.findById(req.user._id).session(session);
    if (!senderUser) throw new Error("Sender not found");

    if (!senderUser.pinHash)
      return res.status(400).json({ message: "Set up your transaction PIN" });

    const pinOk = await bcrypt.compare(pin, senderUser.pinHash);
    if (!pinOk) return res.status(401).json({ message: "Invalid PIN" });

    
    const { intl, local } = formatPhone(phone);
    if (!intl || !local)
      return res.status(400).json({ message: "Invalid recipient phone number" });

    
    const recipient = await User.findOne({
      $or: [{ phone: intl }, { localPhone: local }],
    }).session(session);

    if (!recipient)
      return res.status(404).json({ message: "Recipient not found" });

    if (senderUser._id.equals(recipient._id))
      return res.status(400).json({ message: "Cannot transfer to self" });

    // 💼 Get wallets
    const senderWallet = await Wallet.findOne({ user: senderUser._id }).session(session);
    const recipientWallet = await Wallet.findOne({ user: recipient._id }).session(session);

    if (!senderWallet || !recipientWallet)
      return res.status(500).json({ message: "Wallet missing" });

    if (senderWallet.balance < amount)
      return res.status(400).json({ message: "Insufficient balance" });

    // 🧾 Generate transaction reference
    const reference = `TRX-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    // 💳 Record transactions
    await Transaction.create(
      [
        {
          wallet: senderWallet._id,
          type: "debit",
          amount,
          reference,
          description: `Transfer to ${recipient.fullName}`,
          status: "pending",
        },
        {
          wallet: recipientWallet._id,
          type: "credit",
          amount,
          reference,
          description: `Received from ${senderUser.fullName}`,
          status: "pending",
        },
      ],
      { session, ordered: true }
    );

    // 💰 Update balances
    senderWallet.balance -= amount;
    recipientWallet.balance += amount;
    await senderWallet.save({ session });
    await recipientWallet.save({ session });

    await session.commitTransaction();
    session.endSession();

    await Transaction.updateMany({ reference }, { $set: { status: "success" } });
    await autoSmartSave(req.user._id, amount, reference);

    res.status(200).json({
      message: "Transfer successful",
      reference,
      newBalance: senderWallet.balance,
    });

    
    const date = new Date();

    if (senderUser.email) {
      sendEmail(
        senderUser.email,
        "Osave Wallet Transfer Receipt",
        `Your transfer of ₦${amount.toLocaleString()} to ${recipient.fullName} was successful.`,
        transferReceiptTemplate({
          senderName: senderUser.fullName,
          recipientName: recipient.fullName,
          amount,
          reference,
          date,
        })
      );
    }

    if (recipient.email) {
      sendEmail(
        recipient.email,
        "You've Received Money ",
        `You received ₦${amount.toLocaleString()} from ${senderUser.fullName}.`,
        transferReceiptTemplate({
          senderName: recipient.fullName,
          recipientName: senderUser.fullName,
          amount,
          reference,
          date,
        })
      );
    }




// SEND SMS TO SENDER
if (senderUser.phone) {
  const senderSMS = transferReceiptSMSTemplate({
    senderName: senderUser.fullName,
    recipientName: recipient.fullName,
    amount,
    reference,
    date,
  });

  await sendSMS(senderUser.phone, senderSMS);
}

// SEND SMS TO RECIPIENT
if (recipient.phone) {
  const recipientSMS = receiveMoneySMSTemplate({
    senderName: senderUser.fullName,
    recipientName: recipient.fullName,
    amount,
    reference,
    date,
  });

  await sendSMS(recipient.phone, recipientSMS);
}





    // 📡 SOCKET EMISSION
    const senderId = senderUser._id.toString();
    const recipientId = recipient._id.toString();
    io.to(senderId).emit("balance:update", { balance: senderWallet.balance });
    io.to(recipientId).emit("balance:update", { balance: recipientWallet.balance });

    io.to(recipientId).emit("notification", {
      title: "You received money",
      amount,
      from: senderUser.fullName || senderUser.localPhone,
      reference,
    });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    console.error(" Transfer error:", err);
    res.status(500).json({ message: err.message || "Transfer failed" });
  }
};


// 💰 Get wallet balance
export const getBalance = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    res.json({ balance: wallet.balance, currency: wallet.currency });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 🔍 Get recipient name by phone
export const getAccName = async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone)
      return res.status(400).json({ message: "Phone number is required" });

    const { intl, local } = formatPhone(phone);

    const user = await User.findOne({
      $or: [{ phone: intl }, { localPhone: local }],
    }).select("fullName phone localPhone");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ fullName: user.fullName });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
