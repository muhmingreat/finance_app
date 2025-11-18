import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { fundWallet, transferFunds, getBalance,getAccName } from "../controllers/walletController.js";

const router = express.Router();

router.post("/fund", protect, fundWallet);
router.route("/pin",protect, transferFunds);
router.post("/transfer", protect, transferFunds);
router.get("/balance", protect, getBalance);
router.get("/acc-name", protect, getAccName);

export default router;
