// routes/pinRoutes.js
import express from "express";
import { setTransactionPin, verifyTransactionPin } from "../controllers/pinController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/set", protect, setTransactionPin);
router.post("/verify", protect, verifyTransactionPin);

export default router;
