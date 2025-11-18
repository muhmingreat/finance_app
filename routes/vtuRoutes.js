import express from "express";
import { purchaseAirtime, purchaseData } from "../controllers/vtuController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Airtime purchase
router.post("/airtime", protect, purchaseAirtime);

// Data purchase
router.post("/data", protect, purchaseData);

export default router;
