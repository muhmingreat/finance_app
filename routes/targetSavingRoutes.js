import express from "express";
import {
  createTargetSavings,
  depositToTarget,
  withdrawFromTarget,
  getMyTargets,
  getSingleTarget,
  deleteTarget
} from "../controllers/targetSavingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create", protect, createTargetSavings);
router.post("/:id/deposit", protect, depositToTarget);
router.post("/:id/withdraw", protect, withdrawFromTarget);
router.get("/my-targets", protect, getMyTargets);
router.get("/:id", protect, getSingleTarget);
router.delete("/:id", protect, deleteTarget);

export default router;
