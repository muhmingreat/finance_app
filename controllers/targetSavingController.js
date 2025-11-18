import TargetSavings from "../models/TargetSavings.js";
import { v4 as uuidv4 } from "uuid";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";

export const createTargetSavings = async (req, res) => {
  try {
    const { targetName, customName, targetAmount, duration, frequency, autoSave } = req.body;

    const durationInMonths = parseInt(duration, 10) || 0;
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + durationInMonths);

    const validTargets = [
      "Student", "Hajj", "House", "Christmas",
      "Wedding", "Vacation", "Ileya", "Custom",
    ];

    const formattedTargetName =
      targetName.charAt(0).toUpperCase() + targetName.slice(1).toLowerCase();

    // 🏦 Get wallet for deduction
    const wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    const amountToSave = Number(targetAmount);
    if (isNaN(amountToSave) || amountToSave <= 0) {
      return res.status(400).json({ message: "Invalid target amount" });
    }

    // 💸 Auto deduct target amount immediately
    if (wallet.balance < amountToSave) {
      return res.status(400).json({ message: "Insufficient balance for initial target savings" });
    }

    wallet.balance -= amountToSave;
    await wallet.save();

    // 🧩 Create target
    const target = await TargetSavings.create({
      user: req.user._id,
      targetName: validTargets.includes(formattedTargetName)
        ? formattedTargetName
        : "Custom",
      customName,
      targetAmount,
      duration,
      endDate,
      frequency,
      autoSave,
      savedAmount: amountToSave, // 👈 initial save = targetAmount
    });

    // 🧾 Log transaction
    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "target_auto_deduction",
      targetId: target._id,
      amount: amountToSave,
      reference: `TGTAUTO-${uuidv4()}`,
      description: `Initial automatic deduction for ${target.targetName || "Custom"} target`,
    });

    res.status(201).json({
      message: "Target created and amount auto-saved successfully",
      target,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};




export const depositToTarget = async (req, res) => {
  try {
    const  amount  = Number(req.body.amount);
       if (isNaN(amount) || amount <= 0)
      return res.status(400).json({ message: "Invalid amount" });

    const target = await TargetSavings.findById(req.params.id);
    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!target) return res.status(404).json({ message: "Target not found" });
    if (wallet.balance < amount)
      return res.status(400).json({ message: "Insufficient balance" });

    wallet.balance -= amount;
    target.savedAmount += amount;

    await wallet.save();
    await target.save();

    // Record transaction
    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "target_deposit",
      targetId: target._id,
      amount,
       reference: `TGTDEP-${uuidv4()}`,
      description: `Deposit to ${target.targetName || "Custom"} target`,
    });

    res.json({ message: "Deposit successful", target });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const withdrawFromTarget = async (req, res) => {
  try {
    const { reason } = req.body || {}
    const target = await TargetSavings.findById(req.params.id);
    const wallet = await Wallet.findOne({ user: req.user._id });

    // 🔍 Check for missing records
    if (!target) return res.status(404).json({ message: "Target not found" });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    const now = new Date();
    const endDate = new Date(target.endDate);
    let payout = target.savedAmount;
    let description = `Withdrawal from ${target.customName || target.targetName}`;
    let penalty = 0;
    let penaltyRate = 0;

    // ⚠️ Check if target has not matured
    if (now < endDate) {
      // Apply penalty for early withdrawal (5% of saved amount)
      penaltyRate = 5;
      penalty = (target.savedAmount * penaltyRate) / 100;
      payout = target.savedAmount - penalty;

      // Update description
      description += ` (Early withdrawal: ${penaltyRate}% penalty applied)`;
      if (reason) description += `. Reason: ${reason}`;
    }

    // 💸 Process withdrawal
    wallet.balance += payout;
    target.status = "closed";
    target.savedAmount = 0;

    await wallet.save();
    await target.save();

    // 🧾 Log transaction
    await Transaction.create({
      wallet: wallet._id,
      initiator: req.user._id,
      type: "target_withdrawal",
      targetId: target._id,
      amount: payout,
      reference: `TGTWDR-${uuidv4()}`,
      description,
    });

    // 🎯 Send response
    res.status(200).json({
      message:
        now < endDate
          ? `Withdrawal completed with a ₦${penalty.toFixed(
              2
            )} (${penaltyRate}%) penalty.`
          : "Withdrawal successful.",
      payout,
      penalty,
      penaltyRate,
      reason: reason || null,
      targetStatus: target.status,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// export const withdrawFromTarget = async (req, res) => {
//   try {
//     const target = await TargetSavings.findById(req.params.id);
//     const wallet = await Wallet.findOne({ user: req.user._id });

//     if (!target) return res.status(404).json({ message: "Target not found" });

//     let payout = target.savedAmount;
//     let description = `Withdrawal from ${target.targetName || "Custom"} target`;

    
//     if (target.locked && new Date() < target.endDate) {
//       const penalty = (target.savedAmount * target.penaltyRate) / 100;
//       payout = target.savedAmount - penalty;
//       description += ` (Early withdrawal with ${target.penaltyRate}% penalty)`;
//     }

//     wallet.balance += payout;
//     target.status = "closed";
//     target.savedAmount = 0;

//     await wallet.save();
//     await target.save();

    
//     await Transaction.create({
//       wallet: wallet._id,
//       initiator: req.user._id,
//       type: "target_withdrawal",
//       targetId: target._id,
//       amount: payout,
//       reference: `TGTDEP-${uuidv4()}`,
//       description,
//     });

//     res.json({ message: "Withdrawal successful", payout });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

export const getMyTargets = async (req, res) => {
  try {
    const targets = await TargetSavings.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(targets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const getSingleTarget = async (req, res) => {
  try {
    const target = await TargetSavings.findById(req.params.id);
    if (!target) return res.status(404).json({ message: "Target not found" });
    res.json(target);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTarget = async (req, res) => {
  try {
    const target = await TargetSavings.findById(req.params.id);
    if (!target) return res.status(404).json({ message: "Target not found" });

    if (target.user.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });

    await target.deleteOne();
    res.json({ message: "Target deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
