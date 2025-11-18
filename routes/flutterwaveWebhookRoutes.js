
import express from "express";
import { handleFlutterwaveWebhook } from "../controllers/flutterwaveWebhookController.js";

const router = express.Router();

router.post("/repay", express.json({ limit: "5mb" }), handleFlutterwaveWebhook);

export default router;

