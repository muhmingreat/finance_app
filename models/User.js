import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowerCase: true },
    phone: { type: String, required: true, unique: true },
     localPhone:{type: String , required:true, unique: true}, 
    password: { type: String, required: true },
    avatar: { type: String, default: null },
    pinHash: { type: String, default: null },
    bankName: { type: String },
    bankCode: { type: String },
    accountNumber: { type: String },
    accountName: { type: String },

    role: { type: String, enum: ["user", "admin"], default: "user" },
    kycVerified: { type: Boolean, default: false },

    //  Extra aoptional details
    address: { type: String },
    bvn: { type: String },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ["male", "female", "other"] },
  },
  { timestamps: true }
);

// hash password
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", userSchema);


