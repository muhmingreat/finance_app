import express from "express";
import {
  createCard,
  getMyCards,
  toggleFreezeCard,
  deleteCard,
  syncCardBalances,
  activateCard
} from "../controllers/cardController.js";
import { protect,onlyAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create",  protect, createCard);
router.get("/me", protect, getMyCards);
router.post("/balance", protect, syncCardBalances);
router.put("/:id/freeze", protect, toggleFreezeCard);
router.delete("/:id", protect, deleteCard);
router.post("/:id/activate", protect, activateCard);

export default router;
