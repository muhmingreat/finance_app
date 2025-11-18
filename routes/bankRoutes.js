import express from "express";
import { transferToBank, verifyAccountController, listBanks } from "../controllers/bankController.js";
import { protect } from "../middleware/authMiddleware.js"; 

const router = express.Router();


router.post("/verify", protect, verifyAccountController);

router.post("/transfer", protect, transferToBank);
router.get("/list", protect, listBanks);

export default router;
