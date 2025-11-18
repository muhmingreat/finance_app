import cron from "node-cron";
import Esusu from "../models/Esusu";
import { processCashout } from "../controllers/esusuController.js";

const fakeRes = { status: () => ({ json: () => {} }), json: () => {} };

cron.schedule("0 * * * *", async () => {
  try {
    const now = new Date();
    const duePlans = await Esusu.find({ status: "active", nextCashoutDate: { $lte: now } });

    if (!duePlans.length) return console.log("⏱ No Esusu plans due for cashout");

    for (const plan of duePlans) {
      try {
        await processCashout({ params: { esusuId: plan._id } }, fakeRes);
      } catch (err) {
        console.error(`❌ Auto cashout failed for ${plan.name}:`, err.message);
      }
    }
  } catch (err) {
    console.error("❌ Esusu cron job error:", err.message);
  }
});






