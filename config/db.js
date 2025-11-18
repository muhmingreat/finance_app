// backend/config/db.js
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      console.error("❌ MONGODB_URI not found in .env");
      process.exit(1);
    }

    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI, );

    console.log("✅ MongoDB connected successfully");
  } catch (error) {
    console.error(" MongoDB connection error:", error.message);

    // Show full error for debugging
    console.error(error);

    // Don't kill the server instantly, just retry every 5s
    // setTimeout(connectDB, 5000);
  }
};

export default connectDB;



// import mongoose from "mongoose";

// const connectDB = async () => {
//   try {

//     const conn = await mongoose.connect(process.env.MONGO_URI);
//   console.log(' connecting to mongoDb', )
//     if(!process.env.MONGO_URI) {
//       throw new Error('MONGO_URI is not defined in environment variables');
//     }
//     console.log(`MongoDB Connected: ${conn.connection.host}`);
//     console.log('connected to db');
//   } catch (error) {
    
    

//     console.error(`Error: ${error.message}`);
//     setTimeout(connectDB, 5000);
//     process.exit(1);
//   }
// };

// export default connectDB;
