import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  setupSmartSave,
  getSmartSave,
  withdrawSmartSave,
} from "../controllers/smartSaveController.js";

const router = express.Router();

router.post("/setup", protect, setupSmartSave);
router.get("/", protect, getSmartSave);
router.post("/withdraw", protect, withdrawSmartSave);

export default router;
