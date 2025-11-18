// controllers/billController.js
import mongoose from "mongoose";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { payBill, getBillers as fetchBillersFromFlutter } from "../services/billService.js";
import { sendEmail } from "../utils/email.js";
import { transferReceiptTemplate } from "../utils/emailTemplate.js";

// 🔹 Helper to fetch and map billers dynamically
async function getBillerMap() {
  const billers = await fetchBillersFromFlutter();
  console.log("✅ Flutterwave billers:", billers?.length);
  return billers.reduce((acc, b) => {
    const name = b.name.toLowerCase();
    if (name.includes("electric")) acc[b.biller_code] = "electricity";
    else if (name.includes("dstv") || name.includes("gotv")) acc[b.biller_code] = "cable";
    else if (name.includes("data")) acc[b.biller_code] = "data";
    else if (name.includes("airtime") || name.includes("recharge")) acc[b.biller_code] = "airtime";
    else acc[b.biller_code] = "other";
    return acc;
  }, {});
}
process.on("unhandledRejection", console.error);
process.on("uncaughtException", console.error);

// 🔹 PAY BILLS
export const payBills = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { customer, biller_code, amount, pin } = req.body;
    const userId = req.user._id;

    // 🔹 Ensure biller map exists and includes this biller_code
    const billerMap = await getBillerMap();
    const billType = billerMap[biller_code];
    if (!billType) throw new Error(`Invalid biller code: ${biller_code}`);
    
    // 🔹 Fetch wallet
    const wallet = await Wallet.findOne({ user: userId }).session(session);
    if (!wallet) throw new Error("Wallet not found");
    if (wallet.balance < amount) throw new Error("Insufficient balance");

    // 🔹 Create pending transaction
    const [transaction] = await Transaction.create(
      [
        {
          wallet: wallet._id,
          initiator: userId,
          type: "bill_payment",
          amount,
          reference: `BILL-${Date.now()}`,
          description: `Payment for ${biller_code} - ${customer}`,
          status: "pending",
          billType,
          customer,
        },
      ],
      { session }
    );

    // 🔹 Deduct balance immediately
    console.log("💰 Wallet:", wallet);

    wallet.balance -= amount;
    wallet.transactions.push(transaction._id);
    await wallet.save({ session });

    await session.commitTransaction();
    session.endSession();

    let providerResp;
    try {
  
      providerResp = await payBill({ customer, amount, biller_code });
    } catch (error) {
      console.error("Bill payment error stack:", error.stack);
      // Refund wallet on failure
      await Wallet.findByIdAndUpdate(wallet._id, { $inc: { balance: amount } });
      await Transaction.findByIdAndUpdate(transaction._id, {
        $set: { status: "failed", description: error.message },
      });
      throw new Error("Bill payment failed — refunded");
      
    }

    // 🔹 Mark transaction as successful
    await Transaction.findByIdAndUpdate(transaction._id, {
      $set: {
        status: "success",
        reference: providerResp?.data?.reference || transaction.reference,
      },
    });

    // 🔹 Send receipt email
    sendEmail(
      req.user.email,
      `Bill Payment Receipt`,
      providerResp.message,
      transferReceiptTemplate({
        senderName: req.user.fullName,
        recipientName: `${customer}`,
        amount,
        reference: providerResp?.data?.reference || transaction.reference,
        date: new Date(),
      })
    );

    res.status(200).json({ message: "Bill payment successful", data: providerResp });
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    console.error("Bill payment error:", err);
    res.status(500).json({ message: err.message });
  }
};

// 🔹 FETCH BILLERS
export const getBillers = async (req, res) => {
  try {
    const billers = await fetchBillersFromFlutter();
    res.status(200).json({ status: "success", data: billers });
  } catch (err) {
    console.error("Error fetching billers:", err);
    res.status(500).json({ status: "error", message: err.message });
  }
};







