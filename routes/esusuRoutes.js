// routes/esusuRoutes.js
import express from "express";
import { protect, onlyAdmin } from "../middleware/authMiddleware.js";
import {
  createEsusuPlan,
  joinEsusuPlan,
  processCashout,
  getAllEsusuPlans,
  getSingleEsusuPlan,
  getUserEsusuPlans,
  getUserWallet,
  userDeleteEsusu,
  adminDeleteEsusu
} from "../controllers/esusuController.js";

const router = express.Router();

// Protected routes
router.post("/create", protect, createEsusuPlan);
router.post("/:esusuId/join", protect, joinEsusuPlan);
router.post("/:esusuId/cashout", protect, processCashout);

// ✅ Correct order
router.get("/all", protect, onlyAdmin, getAllEsusuPlans);
router.get("/my-plans", protect, getUserEsusuPlans);
router.get("/wallet/me", protect, getUserWallet);


router.delete("/:id/user-delete", protect, userDeleteEsusu);
router.delete("/:id/admin-delete",  onlyAdmin, protect, adminDeleteEsusu);

// Must come last to avoid collisions
router.get("/:esusuId", protect, getSingleEsusuPlan);

export default router;
