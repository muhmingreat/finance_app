import express from "express";
import { payBills , getBillers  } from "../controllers/billController.js";
import { protect} from "../middleware/authMiddleware.js";

const router = express.Router();

// 🔹 Pay electricity, TV, or other utility bills
router.post("/pay", protect, payBills);
router.get("/fetchBillers", protect, getBillers);

export default router;
