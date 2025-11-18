import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import jwt from "jsonwebtoken";
import cloudinary from "../config/cloudinary.js";
import Card from "../models/Card.js";
import CardSettings from "../models/CardSettings.js";
import { formatPhone } from "../utils/phoneFormat.js"; 

// helper
const generateCard = () => {
  const cardNumber =
    "4600" + Math.floor(100000000000 + Math.random() * 900000000000);
  const cvv = Math.floor(100 + Math.random() * 900).toString();
  const expiryDate = `${new Date().getMonth() + 1}/${new Date().getFullYear() + 3}`;
  return { cardNumber, cvv, expiryDate };
};

export const register = async (req, res) => {
  try {
    let { fullName, email, phone, password, role } = req.body;

    //  Normalize phone (both intl and local)
    const { intl, local } = formatPhone(phone);
    if (!intl) return res.status(400).json({ message: "Invalid phone number" });

    const userExists = await User.findOne({ email });
    if (userExists)
      return res.status(400).json({
        message: `The email exists with another account ${userExists._id}`,
      });

    let avatarUrl = null;
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "user_avatars",
      });
      avatarUrl = result.secure_url;
    }

    const newRole = role && ["admin", "user"].includes(role) ? role : "user";

    const user = await User.create({
      fullName,
      email,
      phone: intl, //store international version in DB
      localPhone: local, //  optional: store local too for SMS
      password,
      avatar: avatarUrl,
      role: newRole,
    });

    const wallet = await Wallet.create({ user: user._id });

    const { cardNumber, cvv, expiryDate } = generateCard();
    await Card.create({
      user: user._id,
      wallet: wallet._id,
      cardNumber,
      cvv,
      expiryDate,
      isActive: false,
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      message: "User registered successfully",
      user,
      token,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// export const register = async (req, res) => {
//   try {
//     const { fullName, email, phone, password,role } = req.body;

//     const userExists = await User.findOne({ email });
//     if (userExists) return res.status(400).json({ message: 
//       `The email exists with another account ${userExists._id}` });

//     let avatarUrl = null
     
//     if (req.file) {
//       const result = await cloudinary.uploader.upload(req.file.path, {
//         folder: "user_avatars",
//       });
//       avatarUrl = result.secure_url;
//     }
//     console.log("BODY:", req.body);
//     console.log("FILE:", req.file);
    
//   const newRole = role && ["admin", "user"].includes(role) ? role : "user";

//     const user = await User.create({
//       fullName,
//       email,
//       phone,
//       password,
//       avatar: avatarUrl,
//       role: newRole
//     });
//     const wallet =  await Wallet.create({ user: user._id });

//      const { cardNumber, cvv, expiryDate } = generateCard();
//     await Card.create({
//       user: user._id,
//       wallet: wallet._id,
//       cardNumber,
//       cvv,
//       expiryDate,
//       isActive: false, // not yet purchased
//     });

//     const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
//     // res.json({ user, token });
//     res.status(201).json({
//       message: "User registered successfully",
//       user,
//       token,
//     });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({ user, token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
