import SmartSave from "../models/smartSave.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { v4 as uuidv4 } from "uuid";

// ✅ Create or update user SmartSave settings
export const setupSmartSave = async (req, res) => {
  try {
    const { percentage, isActive } = req.body;

    let smartSave = await SmartSave.findOne({ user: req.user._id });
    if (!smartSave) {
      smartSave = await SmartSave.create({ user: req.user._id, percentage, isActive });
    } else {
      smartSave.percentage = percentage ?? smartSave.percentage;
      smartSave.isActive = isActive ?? smartSave.isActive;
      await smartSave.save();
    }

    res.json({ message: "SmartSave settings updated", smartSave });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Auto-trigger saving after any spend transaction
export const autoSmartSave = async (userId, amount, transactionRef) => {
  const smartSave = await SmartSave.findOne({ user: userId, isActive: true });
  if (!smartSave) return;

  const wallet = await Wallet.findOne({ user: userId });
  if (!wallet) return;

  const saveAmount = (amount * smartSave.percentage) / 100;
  if (wallet.balance < saveAmount) return; // avoid negative balance

  wallet.balance -= saveAmount;
  smartSave.balance += saveAmount;

  await wallet.save();
  await smartSave.save();

  await Transaction.create({
    wallet: wallet._id,
    initiator: userId,
    type: "smart_save",
    amount: saveAmount,
    reference: `TGTDEP-${uuidv4()}`,
    description: `Auto SmartSave: ${smartSave.percentage}% from transaction ${transactionRef}`,
  });
};

// ✅ Get user SmartSave balance and settings
export const getSmartSave = async (req, res) => {
  try {
    const smartSave = await SmartSave.findOne({ user: req.user._id });
    if (!smartSave) return res.json({ balance: 0, percentage: 0, isActive: false });
    res.json(smartSave);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Withdraw from SmartSave balance
export const withdrawSmartSave = async (req, res) => {
  try {
    const smartSave = await SmartSave.findOne({ user: req.user._id });
    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!smartSave || smartSave.balance <= 0)
      return res.status(400).json({ message: "No SmartSave balance to withdraw" });

    wallet.balance += smartSave.balance;

    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "smart_save_withdrawal",
      amount: smartSave.balance,
      reference: `TGTDEP-${uuidv4()}`,
      description: "Withdrawal from SmartSave balance",
    });

    smartSave.balance = 0;
    await smartSave.save();
    await wallet.save();

    res.json({ message: "SmartSave withdrawn successfully", wallet });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
