// controllers/flutterwaveWebhookController.js
import Loan from "../models/Loan.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js"; 

export const handleFlutterwaveWebhook = async (req, res) => {
  try {
    const secret = process.env.FLW_WEBHOOK_SECRET;
    // const signature = req.headers["verif-hash"];
    const signature = req.headers["verif-hash"] || req.headers["Verif-Hash"];


    // Verify webhook signature
    if (!signature || signature !== secret) {
      console.warn("⚠️ Invalid webhook signature");
      return res.status(401).send("Invalid signature");
    }
    console.log(secret,signature)
    // Log the incoming event body for debugging
    console.log("✅ Webhook received:");
    console.log(JSON.stringify(req.body, null, 2));

    const event = req.body;

    // Only process successful charge events
    if (event.event === "charge.completed") {
      const txRef = event.data.tx_ref;
      console.log("🔹 tx_ref:", txRef);

      // Extract loanId if you follow the pattern REPAY-{loanId}-{timestamp}
      const loanId = txRef.split("-")[1];
      console.log("🔹 Extracted loan ID:", loanId);

      const loan = await Loan.findById(loanId);
      if (loan && loan.status !== "repaid") {
        loan.status = "repaid";
        await loan.save();

        const wallet = await Wallet.findOne({ user: loan.user });
        if (wallet) {
          await Transaction.create({
            wallet: wallet._id,
            initiator: loan.user,
            type: "loan_repayment",
            amount: event.data.amount,
            reference: event.data.flw_ref,
            description: "Loan repayment via Flutterwave",
            loanId: loan._id,
            status: "success",
          });
        }
      }
    }

    // Always respond 200 to acknowledge receipt
    res.sendStatus(200);
  } catch (error) {
    console.error("❌ Webhook error:", error);
    res.sendStatus(500);
  }
};





