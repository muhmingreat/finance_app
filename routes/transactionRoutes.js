import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getMyTransactions } from "../controllers/transactionController.js";

const router = express.Router();

router.get("/my", protect, getMyTransactions);

export default router;
