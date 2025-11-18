import express from "express";
import { 
  requestLoan, 
  approveLoan, 
  initiateRepayment, 
  getAllLoans, 
  getUserLoans 
} from "../controllers/loanController.js";
import {handleFlutterwaveWebhook }from '../controllers/flutterwaveWebhookController.js'

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/request", protect, requestLoan);
router.post("/approve", protect, approveLoan);
router.post("/repay", protect, initiateRepayment);
router.get("/all", protect, getAllLoans);
router.get("/user", protect, getUserLoans);

// 🚨 Webhook (no auth middleware)
router.post("/webhook", express.json(), handleFlutterwaveWebhook);

export default router;




// // routes/loanRoutes.js
// import express from "express";
// import {
//   requestLoan,
//   approveLoan,
//   initiateRepayment,
//   getAllLoans,
//   getUserLoans,
// } from "../controllers/loanController.js";
// import { protect, onlyAdmin } from "../middleware/authMiddleware.js";

// const router = express.Router();

// // POST: Request for a loan
// router.post("/request", protect, requestLoan);

// // POST: Approve a loan (admin only)
// router.post("/approve", protect, onlyAdmin, approveLoan);

// // POST: Generate repayment link
// router.post("/repay", protect, initiateRepayment);

// // GET: All loans (admin)
// router.get("/all", protect, onlyAdmin, getAllLoans);

// // GET: User loans (authenticated user)
// router.get("/user", protect, getUserLoans);

// export default router;


