import Esusu from "../models/Esusu.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import mongoose from "mongoose";
import { getNextCashoutDate, rollDiceForWinner ,getCloseDate} from "../utils/esusuHelper.js";


export const createEsusuPlan = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { name, type, amount, maxParticipants } = req.body;
    const userId = req.user._id;

    if (!maxParticipants || maxParticipants < 2) {
      return res.status(400).json({
        success: false,
        message: "Please specify a valid number of participants (min: 2)",
      });
    }

    const esusu = new Esusu({
      name,
      type,
      amount,
      maxParticipants,
      nextCashoutDate: getNextCashoutDate(type),
      closeDate: getCloseDate(type),
      createdBy: userId,
    });

  
    esusu.participants.push({ userId: new mongoose.Types.ObjectId(userId) });
    await esusu.save({ session });

    await session.commitTransaction();
    res.status(201).json({
      success: true,
      message: "Esusu plan created successfully",
      data: esusu,
    });
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    console.error("❌ Create Esusu Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  } finally {
    session.endSession();
  }
};

// 👥 Join an Esusu plan
export const joinEsusuPlan = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userId = req.user._id;
    const { esusuId } = req.params;

    // ✅ Log join attempt
    console.log("Joining Esusu:", esusuId, "for user:", userId);

    const esusu = await Esusu.findById(esusuId).session(session);
    if (!esusu) throw new Error("Esusu plan not found");

    // Prevent duplicate joins
    const already = esusu.participants.some(
      (p) => p.userId.toString() === userId.toString()
    );
    if (already) throw new Error("You already joined this Esusu");

    const wallet = await Wallet.findOne({ user: userId }).session(session);
    if (!wallet) throw new Error("Wallet not found");

    const contribution = esusu.amount;
    if (wallet.balance < contribution)
      throw new Error("Insufficient wallet balance");

    // 🔻 Deduct contribution
    wallet.balance -= contribution;
    await wallet.save({ session });

    // ✅ Add participant
    esusu.participants.push({ userId: new mongoose.Types.ObjectId(userId) });
    esusu.totalPot += contribution;
    esusu.maxRounds = esusu.participants.length;
    await esusu.save({ session });

    // 💾 Record transaction
    console.log("Joining Esusu Debug:", {
  wallet: wallet?._id,
  userId,
  type: "esusu_contribution",
  amount: esusu.amount,
  reference: `ESUSU-${Date.now()}`,
});

   
    const tx = new Transaction({
  wallet: wallet._id,
  initiator: userId,
  type: "esusu_contribution",
  amount: contribution,
  reference: `ESUSU-${userId}-${Date.now()}`,
  description: `Joined Esusu plan (${esusu.name})`,
  status: "success",
});

await tx.save({ session });


    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: `Successfully joined Esusu plan (${esusu.name})`,
      data: esusu,
    });
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    console.error("❌ Join Esusu Error:", error.message);
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};

// // 💸 Cashout (Creator Only)
export const processCashout = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userId = req.user._id;
    const { esusuId } = req.params;

    const esusu = await Esusu.findById(esusuId)
      .populate("participants.userId")
      .session(session);

    if (!esusu) throw new Error("Esusu not found");
    if (esusu.createdBy.toString() !== userId.toString())
      throw new Error("Only the Esusu creator can trigger a cashout");

    if (esusu.status === "completed")
      throw new Error("This Esusu plan has already ended");

    const now = new Date();
    if (now < esusu.nextCashoutDate)
      throw new Error("Cashout not available yet. Please wait until next cycle.");

    const winner = rollDiceForWinner(esusu.participants);
    if (!winner) {
      esusu.status = "completed";
      await esusu.save({ session });
      await session.commitTransaction();
      return res.json({ success: true, message: "All participants received payouts" });
    }

    const winnerWallet = await Wallet.findOne({ user: winner.userId._id }).session(session);
    if (!winnerWallet) throw new Error("Winner wallet not found");

    const totalPayout = esusu.totalPot;
    const serviceCharge = (totalPayout * esusu.serviceChargePercent) / 100;
    const finalPayout = totalPayout - serviceCharge;

    winnerWallet.balance += finalPayout;
    await winnerWallet.save({ session });

    const tx = new Transaction({
      wallet: winnerWallet._id,
      initiator: winner.userId._id,
      type: "esusu_payout",
      amount: finalPayout,
      reference: `ESUSU-PAY-${Date.now()}`,
      description: `Cashout for ${esusu.name}`,
      status: "success",
    });
    await tx.save({ session });

    const idx = esusu.participants.findIndex(
      (p) => p.userId._id.toString() === winner.userId._id.toString()
    );
    esusu.participants[idx].hasReceived = true;
    esusu.currentWinner = winner.userId._id;
    esusu.roundNumber += 1;
    esusu.totalPot = 0;
    esusu.lastCashoutDate = now;
    esusu.nextCashoutDate = getNextCashoutDate(esusu.type);
    if (esusu.participants.every((p) => p.hasReceived)) esusu.status = "completed";
    await esusu.save({ session });
    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: `Cashout sent to ${winner.userId.fullName}`,
      data: { esusu, winner: winner.userId.fullName },
    });
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    console.error("❌ Cashout Error:", error.message);
    res.status(400).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};


// 📊 Admin - Get All Esusu Plans
export const getAllEsusuPlans = async (req, res) => {
  try {
    const plans = await Esusu.find({ permanentlyDeleted: false }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 📄 Get Single Plan
export const getSingleEsusuPlan = async (req, res) => {
  try {
    const { esusuId } = req.params;
    const plan = await Esusu.findById(esusuId).populate(
      "participants.userId",
      "fullName email"
    );
    if (!plan)
      return res.status(404).json({ success: false, message: "Plan not found" });
    res.status(200).json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getUserEsusuPlans = async (req, res) => {
  try {
    const userId = req.user._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. No user ID found.",
      });
    }

    // ✅ Plans user has joined or created
    const myPlans = await Esusu.find({
      $or: [
        { "participants.userId": userId },
        { createdBy: userId },
      ],
         deletedByUser: false,
      permanentlyDeleted: false,
    }).sort({ createdAt: -1 });

    // ✅ Plans user has NOT joined (available to join)
    const availablePlans = await Esusu.find({
      "participants.userId": { $ne: userId },
      status: { $ne: "completed" }, 
        permanentlyDeleted: false,
    }).sort({ createdAt: -1 });

    console.log("✅ My plans:", myPlans.length);
    console.log("✅ Available plans:", availablePlans.length);

    res.status(200).json({
      success: true,
      data: {
        myPlans,
        availablePlans,
      },
    });
  } catch (error) {
    console.error("❌ getUserEsusuPlans Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// 🏦 Get My Wallet (with transactions)
export const getUserWallet = async (req, res) => {
  try {
    const userId = req.user._id;
    const wallet = await Wallet.findOne({ user: userId }).populate("transactions");
    res.status(200).json({ success: true, data: wallet });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🧹 Soft Delete (User)
export const userDeleteEsusu = async (req, res) => {
  try {
    const { esusuId } = req.params;
    const userId = req.user._id;
    const esusu = await Esusu.findById(esusuId);
    if (!esusu) throw new Error("Esusu not found");
    if (esusu.createdBy.toString() !== userId.toString())
      throw new Error("Unauthorized");

    esusu.deletedByUser = true;
    await esusu.save();
    res.status(200).json({ success: true, message: "Esusu hidden from user view" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// 🗑️ Hard Delete (Admin)
export const adminDeleteEsusu = async (req, res) => {
  try {
    const { esusuId } = req.params;
    await Esusu.findByIdAndUpdate(esusuId, { permanentlyDeleted: true });
    res.status(200).json({ success: true, message: "Esusu permanently deleted" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};