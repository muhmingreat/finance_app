import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import http from "http";
// import flutterwaveWebhookRoutes from "./routes/flutterwaveWebhookRoutes.js";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import pinRoutes from "./routes/pinRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import vtuRoutes from "./routes/vtuRoutes.js";
import billRoutes from "./routes/billRoutes.js";
import bankRoutes from "./routes/bankRoutes.js";
import loanRoutes from "./routes/loanRoutes.js";
import esusuRoutes from './routes/esusuRoutes.js'
import targetSavingRoutes from './routes/targetSavingRoutes.js'
import smartSaveRoutes from './routes/smartSaveRoutes.js'
import cardRoutes from './routes/cardRoutes.js'

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// Create express app
const app = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(helmet());
app.use(morgan("dev"));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/pin", pinRoutes);
app.use("/api/vtu", vtuRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/bank", bankRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/esusu", esusuRoutes);
app.use("/api/smartsave", smartSaveRoutes);
app.use("/api/target", targetSavingRoutes);
app.use("/api/card", cardRoutes);



// Root route
app.get("/", (req, res) => res.send("Fintech API running..."));




const PORT = process.env.PORT || 4000;

// Create HTTP + WebSocket server
const server = http.createServer(app);

// Export a shared userSocketMap
export const userSocketMap = new Map();

export const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Socket connection
io.on("connection", (socket) => {
  console.log("✅ Socket connected:", socket.id);

  // Identify and join personal room
  socket.on("identify", (userId) => {
    if (!userId) return;
    socket.userId = userId;
    socket.join(userId.toString());
    userSocketMap.set(userId.toString(), socket.id);
    console.log(` User ${userId} joined room and mapped to socket ${socket.id}`);
  });

  // Cleanup on disconnect
  socket.on("disconnect", () => {
    if (socket.userId) userSocketMap.delete(socket.userId);
    console.log(" Disconnected:", socket.id);
  });
});

// Start server
server.listen(PORT, () => console.log(` Server running on port ${PORT}`));

