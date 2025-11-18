import Card from "../models/Card.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import CardSettings from "../models/CardSettings.js";
import { v4 as uuidv4 } from "uuid";

// 🔹 Generate mock card data
const generateCard = () => {
  const cardNumber =
    "4600" + Math.floor(100000000000 + Math.random() * 900000000000);
  const cvv = Math.floor(100 + Math.random() * 900).toString();
  const expiryDate = `${new Date().getMonth() + 1}/${new Date().getFullYear() + 3}`;
  return { cardNumber, cvv, expiryDate };
};

// 🆕 Create a new card (allow multiple)
export const createCard = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    const { cardNumber, cvv, expiryDate } = generateCard();

    // ✅ Create new card and sync its balance with wallet
    const card = await Card.create({
      user: req.user._id,
      wallet: wallet._id,
      cardNumber,
      cvv,
      expiryDate,
      balance: wallet.balance, // mirror wallet balance
      maskedNumber: `**** **** **** ${cardNumber.slice(-4)}`,
      isActive: false, // 🔹 user must pay to activate
    });

    // Log card creation
    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "info",
      amount: wallet.balance,
      description: "New card created  pending activation",
      reference: `CARD-${uuidv4()}`,
      status: "success",
    });

    res.status(201).json({ message: 
      "Card created successfully (pending activation)", card });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 💳 Activate (Purchase) Card — user pays from wallet
export const activateCard = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    const card = await Card.findOne({ user: req.user._id, isActive: false });
    if (!wallet || !card) return res.status(404).json({ message: "No inactive card or wallet found" });

    const settings = await CardSettings.findOne();
    const cardFee = settings?.price || 800; // dynamic fee fallback

    if (wallet.balance < cardFee)
      return res.status(400).json({ message: `Insufficient balance. Card costs ₦${cardFee}.` });

    wallet.balance -= cardFee;
    await wallet.save();

    card.isActive = true;
    await card.save();

    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "debit",
      amount: cardFee,
      description: "Card activation fee",
      reference: `CARD-${uuidv4()}`,
      status: "success",
    });

    res.json({ message: `Card activated successfully (₦${cardFee} deducted)`, card });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔁 Keep card and wallet balances in sync
export const syncCardBalances = async (req, res) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    const cards = await Card.find({ user: req.user._id });
    if (!cards.length) return res.status(404).json({ message: "No cards found" });

    for (const card of cards) {
      card.balance = wallet.balance;
      await card.save();
    }

    res.json({ message: "All cards synced with wallet balance", cards });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🧊 Toggle freeze/unfreeze card
export const toggleFreezeCard = async (req, res) => {
  try {
    const card = await Card.findOne({ _id: req.params.id, user: req.user._id });
    if (!card) return res.status(404).json({ message: "Card not found" });

    card.isFrozen = !card.isFrozen;
    await card.save();

    res.json({
      message: `Card has been ${card.isFrozen ? "frozen" : "unfrozen"}`,
      card,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 🔍 Get all my cards
export const getMyCards = async (req, res) => {
  try {
    const cards = await Card.find({ user: req.user._id }).select("-cvv -cardNumber");
    res.json(cards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ❌ Delete specific card
export const deleteCard = async (req, res) => {
  try {
    const card = await Card.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!card) return res.status(404).json({ message: "Card not found" });

    res.json({ message: "Card deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};





// import Card from "../models/Card.js";
// import Wallet from "../models/Wallet.js";
// import Transaction from "../models/Transaction.js";
// import { v4 as uuidv4 } from "uuid";

// // 🔹 Generate mock card data
// const generateCard = () => {
//   const cardNumber =
//     "4600" + Math.floor(100000000000 + Math.random() * 900000000000);
//   const cvv = Math.floor(100 + Math.random() * 900).toString();
//   const expiryDate = `${new Date().getMonth() + 1}/${new Date().getFullYear() + 3}`;
//   return { cardNumber, cvv, expiryDate };
// };

// // 🆕 Create a new card (allow multiple)
// export const createCard = async (req, res) => {
//   try {
//     const wallet = await Wallet.findOne({ user: req.user._id });
//     if (!wallet) return res.status(404).json({ message: "Wallet not found" });

//     const { cardNumber, cvv, expiryDate } = generateCard();

//     // ✅ Create new card and sync its balance with wallet
//     const card = await Card.create({
//       user: req.user._id,
//       wallet: wallet._id,
//       cardNumber,
//       cvv,
//       expiryDate,
//       balance: wallet.balance, // mirror wallet balance
//       maskedNumber: `**** **** **** ${cardNumber.slice(-4)}`,
//     });

//     // Record creation as a transaction log
//     await Transaction.create({
//       wallet: wallet._id,
//       initiator: req.user._id,
//       type: "info",
//       amount: wallet.balance,
//       description: "New card created - balance synced with wallet",
//       reference: `CARD-${uuidv4()}`,
//       status: "success",
//     });

//     res.status(201).json({ message: "Card created successfully", card });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // 🔁 Keep card and wallet balances in sync (optional utility)
// export const syncCardBalances = async (req, res) => {
//   try {
//     const wallet = await Wallet.findOne({ user: req.user._id });
//     if (!wallet) return res.status(404).json({ message: "Wallet not found" });

//     const cards = await Card.find({ user: req.user._id });
//     if (!cards.length) return res.status(404).json({ message: "No cards found" });

//     for (const card of cards) {
//       card.balance = wallet.balance;
//       await card.save();
//     }

//     res.json({ message: "All cards synced with wallet balance", cards });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // 🧊 Toggle freeze/unfreeze card
// export const toggleFreezeCard = async (req, res) => {
//   try {
//     const card = await Card.findOne({ _id: req.params.id, user: req.user._id });
//     if (!card) return res.status(404).json({ message: "Card not found" });

//     card.isFrozen = !card.isFrozen;
//     await card.save();

//     res.json({
//       message: `Card has been ${card.isFrozen ? "frozen" : "unfrozen"}`,
//       card,
//     });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // 🔍 Get all my cards
// export const getMyCards = async (req, res) => {
//   try {
//     const cards = await Card.find({ user: req.user._id }).select("-cvv -cardNumber");
//     res.json(cards);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // ❌ Delete specific card
// export const deleteCard = async (req, res) => {
//   try {
//     const card = await Card.findOneAndDelete({ _id: req.params.id, user: req.user._id });
//     if (!card) return res.status(404).json({ message: "Card not found" });

//     res.json({ message: "Card deleted successfully" });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };




// import Card from "../models/Card.js";
// import Wallet from "../models/Wallet.js";
// import Transaction from "../models/Transaction.js";
// import {v4 as uuidv4} from 'uuid'

// // 🔹 Generate mock card data
// const generateCard = () => {
//   const cardNumber = "4600" + Math.floor(100000000000 + Math.random() * 900000000000);
//   const cvv = Math.floor(100 + Math.random() * 900).toString();
//   const expiryDate = `${new Date().getMonth() + 1}/${new Date().getFullYear() + 3}`;
//   return { cardNumber, cvv, expiryDate };
// };

// // 🆕 Create a new card
// export const createCard = async (req, res) => {
//   try {
//     const wallet = await Wallet.findOne({ user: req.user._id });
//     if (!wallet) return res.status(404).json({ message: "Wallet not found" });

//     const existing = await Card.findOne({ user: req.user._id });
//     if (existing) return res.status(400).json({ message: "User already has a card" });

//     const { cardNumber, cvv, expiryDate } = generateCard();

//     const card = await Card.create({
//       user: req.user._id,
//       wallet: wallet._id,
//       cardNumber,
//       cvv,
//       expiryDate,
     
//       maskedNumber: `**** **** **** ${cardNumber.slice(-4)}`,
//     });

//     res.status(201).json({ message: "Card created successfully", card });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// }

// export const fundCard = async (req, res) => {
//   try {
//     const  amount  = Number(req.body.amount);
//     const wallet = await Wallet.findOne({ user: req.user._id });
//     const card = await Card.findOne({ user: req.user._id });

//     if (!wallet || !card) return res.status(404).json({ message: "Wallet or card not found" });
//     if (wallet.balance < amount) return res.status(400).json({ message: "Insufficient wallet balance" });

//     wallet.balance -= amount;
//     card.balance += amount;
//     await wallet.save();
//     await card.save();


//     await Transaction.create({
//       wallet: wallet._id,
//       initiator: req.user._id,
//       type: "debit",
//       amount,
//       description: "Funded OSave card",
//       reference: `TGTAUTO-${uuidv4()}`,
//       status: "success",
//     });

//     res.json({ message: "Card funded successfully", card });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };


// export const toggleFreezeCard = async (req, res) => {
//   try {
//     const card = await Card.findOne({ user: req.user._id });
//     if (!card) return res.status(404).json({ message: "Card not found" });

//     card.isFrozen = !card.isFrozen;
//     await card.save();

//     res.json({
//       message: `Card has been ${card.isFrozen ? "frozen" : "unfrozen"}`,
//       card,
//     });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // 🔍 Get my card
// export const getMyCard = async (req, res) => {
//   const card = await Card.findOne({ user: req.user._id }).select("-cvv -cardNumber");
//   if (!card) return res.status(404).json({ message: "Card not found" });
//   res.json(card);
// };

// //  Delete card
// export const deleteCard = async (req, res) => {
//   await Card.findOneAndDelete({ user: req.user._id });
//   res.json({ message: "Card deleted successfully" });
// };
