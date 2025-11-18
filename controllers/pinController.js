// controllers/pinController.js
import bcrypt from "bcryptjs";
import User from "../models/User.js";

// 🔐 Set or update transaction PIN
export const setTransactionPin = async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin || pin.length !== 4) {
      return res.status(400).json({ message: "PIN must be 4 digits" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Hash the new PIN
    const salt = await bcrypt.genSalt(10);
    user.pinHash = await bcrypt.hash(pin, salt);

    await user.save();

    res.json({ message: "Transaction PIN set successfully" });
  } catch (err) {
    console.error("Set PIN error:", err);
    res.status(500).json({ message: "Failed to set PIN" });
  }
};

// 🧩 Optional: Verify PIN before sensitive actions
export const verifyTransactionPin = async (req, res) => {
  try {
    const { pin } = req.body;
    const user = await User.findById(req.user._id);

    if (!user || !user.pinHash) {
      return res.status(400).json({ message: "PIN not set" });
    }

    const match = await bcrypt.compare(pin, user.pinHash);
    if (!match) return res.status(401).json({ message: "Invalid PIN" });

    res.json({ message: "PIN verified successfully" });
  } catch (err) {
    console.error("Verify PIN error:", err);
    res.status(500).json({ message: "PIN verification failed" });
  }
};
