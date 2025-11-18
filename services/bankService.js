import axios from "axios";

const FLW_BASE_URL = process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3";
const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY;

// 🔹 Verify Account
export async function verifyAccount({ accountNumber, bankCode }) {
  const headers = {
    Authorization: `Bearer ${FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  };

  // Flutterwave sandbox only accepts Access Bank (044)
  const codeToUse = process.env.NODE_ENV === "production" ? bankCode : "044";

  const payload = {
    account_number: accountNumber,
    account_bank: codeToUse,
  };

  try {
    const res = await axios.post(`${FLW_BASE_URL}/accounts/resolve`, payload, { headers });
    return res.data.data;
  } catch (error) {
    console.error("❌ Flutterwave verifyAccount error:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Verification failed");
  }
}

// 🔹 Send Bank Transfer
export async function sendBankTransfer({ bankCode, accountNumber, amount, narration, accountName }) {
  // ✅ Mock transfer in dev or sandbox mode
  
  if (process.env.NODE_ENV !== "production") {
    console.log("💡 Mocking bank transfer (sandbox mode)...");
    await new Promise((resolve) => setTimeout(resolve, 2000)); // simulate delay
    return {
      providerRef: `MOCK-${Date.now()}`,
      message: `Mock transfer successful to ${accountName}`,
    };
  }

  // ✅ Production (real transfer)
  const payload = {
    account_bank: bankCode, // e.g. "044"
    account_number: accountNumber,
    amount,
    currency: "NGN",
    narration,
    reference: `FLW-${Date.now()}`,
    debit_currency: "NGN",
  };

  const headers = {
    Authorization: `Bearer ${FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  };

  try {
    const res = await axios.post(`${FLW_BASE_URL}/transfers`, payload, { headers });
    return {
      providerRef: res.data.data.id,
      message: res.data.message,
    };
  } catch (error) {
    console.error("🔴 Flutterwave transfer error:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "Transfer failed");
  }
}

// 🔹 Get List of Banks
export const getBanks = async () => {
  const response = await axios.get(`${FLW_BASE_URL}/banks/NG`, {
    headers: {
      Authorization: `Bearer ${FLW_SECRET_KEY}`,
    },
  });
  return response.data.data;
};

// // services/flutterwaveBankService.js
// import axios from "axios";

// const FLW_BASE_URL = process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3";
// const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY;



// export async function verifyAccount({ accountNumber, bankCode }) {
//   const headers = {
//     Authorization: `Bearer ${FLW_SECRET_KEY}`,
//     "Content-Type": "application/json",
//   };

//   // Flutterwave sandbox only accepts 044 (Access Bank)
//   const codeToUse = process.env.NODE_ENV === "production" ? bankCode : "044";

//   const payload = {
//     account_number: accountNumber,
//     account_bank: codeToUse,
//   };

//   try {
//     const res = await axios.post(`${FLW_BASE_URL}/accounts/resolve`, payload, { headers });
//     return res.data.data;
//   } catch (error) {
//     console.error("❌ Flutterwave verifyAccount error:", error.response?.data || error.message);
//     throw new Error(error.response?.data?.message || "Verification failed");
//   }
// }

// // 🔹 Send bank transfer
// export async function sendBankTransfer({ bankCode, accountNumber, amount, narration }) {

//   const sandboxAccount = {
//     account_bank: process.env.NODE_ENV === "production" ? bankName : "044", // Access Bank
//     account_number: process.env.NODE_ENV === "production" ? accountNumber : "0690000031", // Flutterwave test acct
//   };
//   const payload = {
//      ...sandboxAccount,
//     account_bank: bankCode, // e.g. "044" (Access Bank)
//     account_number: accountNumber,
//     amount,
//     narration,
//     currency: "NGN",
//     reference: `FLW-${Date.now()}`,
//   };

//   const headers = {
//     Authorization: `Bearer ${FLW_SECRET_KEY}`,
//     "Content-Type": "application/json",
//   };

//   // const res = await axios.post(`${FLW_BASE_URL}/transfers`, payload, { headers });
//   // return res.data; // { status, message, data: { id, reference, status } }
//    try {
//     const res = await axios.post(`${FLW_BASE_URL}/transfers`, payload, { headers });
//     return {
//       providerRef: res.data.data.id,
//       message: res.data.message,
//     };
//   } catch (error) {
//     console.error("🔴 Flutterwave transfer error:", error.response?.data || error.message);
//     throw new Error(error.response?.data?.message || "Transfer failed");
//   }

// }
 
// export const getBanks = async () => {
//   const response = await axios.get(`${FLW_BASE_URL}/banks/NG`, {
//     headers: {
//       Authorization: `Bearer ${FLW_SECRET_KEY}`,
//     },
//   });
//   return response.data.data; 
// };




