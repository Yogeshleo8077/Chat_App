import User from "../models/User.js";

export const getAllUsersExceptMe = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select(
      "_id name email"
    );
    res.json(users);
  } catch (err) {
    console.error("getAllUsersExceptMe error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
