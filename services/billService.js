
import axios from "axios";

const FLW_BASE_URL = process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3";
const FLW_SECRET_KEY = process.env.FLW_SECRET_KEY;


// 🔹 Pay electricity, cable, etc.
export async function payBill({ customer, amount, biller_code }) {
  const payload = {
    // country: "NG",
    // customer,
    // amount,
    // recurrence: "ONCE",
    // type: biller_code, // e.g., BIL112 = IKEDC
    // reference: `BILL-${Date.now()}`,
    
      country: "NG",
    customer,
    amount,
    recurrence: "ONCE",
    biller_code, // ✅ correct field name
    variation_code, // ✅ only needed for some billers (safe to include null)
    reference: `BILL-${Date.now()}`,


  };

  const headers = {
    Authorization: `Bearer ${FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  };

  const res = await axios.post(`${FLW_BASE_URL}/bills`, payload, { headers });
  return res.data; // { status, message, data: {...} }
}

// 🔹 Fetch all billers
export async function getBillers() {
  const headers = { Authorization: `Bearer ${FLW_SECRET_KEY}` };
  const res = await axios.get(`${FLW_BASE_URL}/bill-categories`, { headers });
  return res.data.data;
}




