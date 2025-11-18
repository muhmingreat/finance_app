import Transaction from "../models/Transaction.js";
import Wallet from "../models/Wallet.js";

export const getMyTransactions = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    const transactions = await Transaction.find({ wallet: wallet._id }).sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
