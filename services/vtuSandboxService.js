// services/flutterwaveVtuService.js
import axios from "axios";

const FLW_BASE_URL = process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3";
const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY;

// 🔹 Buy airtime
export async function buyAirtime({ phone, amount }) {
  const payload = {
    country: "NG",
    customer: phone,
    amount,
    recurrence: "ONCE",
    type: "AIRTIME",
    reference: `AIR-${Date.now()}`,
  };

  const headers = {
    Authorization: `Bearer ${FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  };

  const res = await axios.post(`${FLW_BASE_URL}/bills`, payload, { headers });
  return res.data;
}

// 🔹 Buy data plan
export async function buyData({ phone, biller_code, amount }) {
  const payload = {
    country: "NG",
    customer: phone,
    amount,
    recurrence: "ONCE",
    type: biller_code, // e.g. BIL099 for MTN data
    reference: `DATA-${Date.now()}`,
  };

  const headers = {
    Authorization: `Bearer ${FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  };

  const res = await axios.post(`${FLW_BASE_URL}/bills`, payload, { headers });
  return res.data;
}




// // services/vtuSandboxService.js
// import axios from "axios";

// const SANDBOX_BASE_URL = "https://jsonplaceholder.typicode.com"; // mock endpoint
// const VTU_API_KEY = process.env.VTU_SANDBOX_KEY || "mock-demo-key";

// // 🔹 Utility: simulate network delay
// const delay = (min = 500, max = 1500) =>
//   new Promise((resolve) => setTimeout(resolve, Math.random() * (max - min) + min));

// // 🔹 Utility: simulate random success/failure
// const randomSuccess = (rate = 0.9) => Math.random() < rate;

// // 🔹 Simulate Airtime Purchase
// export async function buyAirtime(phone, network, amount) {
//   await delay();
//   const providerRef = `MOCK-AIR-${Date.now()}-${Math.floor(Math.random() * 9000)}`;
//   const success = randomSuccess(0.92);

//   try {
//     const response = await axios.post(
//       `${SANDBOX_BASE_URL}/posts`,
//       { phone, network, amount, type: success ? "airtime" : "airtime-fail" },
//       { headers: { Authorization: `Bearer ${VTU_API_KEY}` } }
//     );

//     if (!success) throw new Error("Simulated provider failure");

//     return {
//       success: true,
//       providerRef,
//       transactionId: `AIR-${Date.now()}`,
//       message: `₦${amount} airtime sent to ${phone} (${network})`,
//       providerData: response.data,
//     };
//   } catch (error) {
//     throw new Error(error.message || "Airtime purchase failed");
//   }
// }

// // 🔹 Simulate Data Purchase
// export async function buyData(phone, network, plan) {
//   await delay();
//   const providerRef = `MOCK-DATA-${Date.now()}-${Math.floor(Math.random() * 9000)}`;
//   const success = randomSuccess(0.94);

//   try {
//     const response = await axios.post(
//       `${SANDBOX_BASE_URL}/posts`,
//       { phone, network, plan, type: success ? "data" : "data-fail" },
//       { headers: { Authorization: `Bearer ${VTU_API_KEY}` } }
//     );

//     if (!success) throw new Error("Simulated provider failure");

//     return {
//       success: true,
//       providerRef,
//       transactionId: `DATA-${Date.now()}`,
//       message: `Data plan ${plan} activated for ${phone} (${network})`,
//       providerData: response.data,
//     };
//   } catch (error) {
//     throw new Error(error.message || "Data purchase failed");
//   }
// }




// // // services/airtimeService.js
// // import axios from "axios";

// // const VTU_API_KEY = process.env.VTU_API_KEY;

// // export async function buyAirtime(phone, network, amount) {
// //   const response = await axios.post(
// //     "https://vtuapi.example.com/airtime",
// //     { phone, network, amount },
// //     { headers: { Authorization: `Bearer ${VTU_API_KEY}` } }
// //   );
// //   return response.data;
// // }

// // export async function buyData(phone, network, plan) {
// //   const response = await axios.post(
// //     "https://vtuapi.example.com/data",
// //     { phone, network, plan },
// //     { headers: { Authorization: `Bearer ${VTU_API_KEY}` } }
// //   );
// //   return response.data;
// // }
