// services/flutterwaveLoanService.js
import axios from "axios";

const FLW_BASE_URL = "https://api.flutterwave.com/v3";
const headers = {
  Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
};

/**
 * 🏦 Send loan amount to user's bank account
 */
export async function disburseLoan({ accountBank, accountNumber, amount, narration }) {
  try {
    const payload = {
      account_bank: accountBank, // bank code, e.g. "044" for Access Bank
      account_number: accountNumber,
      amount,
      narration: narration || "Loan disbursement via Osave",
      currency: "NGN",
      reference: `FLW-LOAN-${Date.now()}`,
    };

    const response = await axios.post(`${FLW_BASE_URL}/transfers`, payload, { headers });
    return response.data;
  } catch (error) {
    console.error("❌ Flutterwave Transfer Error:", error.response?.data || error.message);
    throw new Error("Loan disbursement failed");
  }
}


export async function generateRepaymentLink({ email, amount, loanId }) {
  try {
    const payload = {
      tx_ref: `REPAY-${loanId}-${Date.now()}`,
      amount,
      currency: "NGN",
      redirect_url: `${process.env.CLIENT_URL}/loan/repayment-success`,
      customer: { email },
      payment_options: "card,banktransfer",
      customizations: {
        title: "Osave Loan Repayment",
        description: "Repay your Osave loan securely via Flutterwave",
      },
    };

    const response = await axios.post(`${FLW_BASE_URL}/payments`, payload, { headers });
    return response.data;
  } catch (error) {
    console.error("❌ Flutterwave Payment Error:", error.response?.data || error.message);
    throw new Error("Unable to create repayment link");
  }
}
