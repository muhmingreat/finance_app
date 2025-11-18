// services/flutterwaveLoanService.js
import axios from "axios";

const FLW_BASE_URL = "https://api.flutterwave.com/v3";
const headers = {
  Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
};

/**
 * 🏦 Disburse loan amount to user bank account via Flutterwave
 */
export async function disburseLoan({ accountBank,
             accountNumber, amount, narration, beneficiary_name }) {
  try {
    const payload = {
      account_bank: accountBank, // e.g. "044" for Access Bank
      account_number: accountNumber,
      amount,
      narration: narration || "Loan disbursement via Osave",
      currency: "NGN",
      reference: `FLW-LOAN-${Date.now()}`,
      beneficiary_name,
    };

    const response = await axios.post(`${FLW_BASE_URL}/transfers`, payload, { headers });
    return response.data;
  } catch (error) {
    console.error("❌ Flutterwave Transfer Error:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Loan disbursement failed");
  }
}

/**
 * 💰 Generate Flutterwave repayment payment link
 */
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
    throw new Error(error.response?.data?.message || "Unable to create repayment link");
  }
}

/**
 * 🧪 Optional Sandbox Approval Simulation
 */
// export async function simulateLoanApproval() {
//   // simple mock logic for testing
//   const random = Math.random();
//   return { success: random > 0.2 }; // 80% chance of approval
// }


export const createVirtualAccount = async (userData) => {
  try {
    const response = await axios.post(
      "https://api.flutterwave.com/v3/virtual-account-numbers",
      {
        email: userData.email,
        is_permanent: true,
        bvn: "12345678901", // optional test BVN
        tx_ref: `VA-${Date.now()}`,
        ...userData,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Flutterwave Virtual Account Error:", error.response?.data || error.message);
    throw new Error("Failed to create virtual account");
  }
};

// helpers/loanHelper.js or inside your controller

export const simulateLoanApproval = async (user) => {
  if (process.env.NODE_ENV === "development") {
    return { success: true, message: "Auto-approved in sandbox" };
  }

  // Optional: add real credit scoring logic here for production
  const random = Math.random();
  return { success: random > 0.3 }; // 70% chance approval
};


// export async function simulateLoanApproval(userData = {}) {
//   // Simulate async delay like calling an external API
//   await new Promise((resolve) => setTimeout(resolve, 800));

//   // Simple scoring example
//   const score = Math.floor(Math.random() * 100); // random score 0–99
//   const goodStanding = userData?.kycVerified || false;

//   // Basic decision rules
//   if (score > 60 && goodStanding) {
//     return {
//       success: true,
//       score,
//       message: "Loan approved based on credit score and KYC verification",
//     };
//   } else if (score > 75) {
//     return {
//       success: true,
//       score,
//       message: "Loan approved (strong credit history simulated)",
//     };
//   } else {
//     return {
//       success: false,
//       score,
//       message: "Loan rejected: low credit score or unverified KYC",
//     };
//   }
// }


