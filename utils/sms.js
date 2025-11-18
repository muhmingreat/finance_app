import axios from "axios";

export async function sendSMS(to, message) {
  try {
    const res = await axios.post(
      "https://api.ng.termii.com/api/sms/send",
      {
        to,
        from: "Termii",
        // process.env.TERMII_SENDER_ID,
        sms: message,
        type: "plain",
        channel: "generic",
        api_key: process.env.TERMII_API_KEY,
      }
    );

    console.log(" SMS sent:", res.data);
  } catch (error) {
    console.error(" SMS sending failed:", error.response?.data || error.message);
  }
}
