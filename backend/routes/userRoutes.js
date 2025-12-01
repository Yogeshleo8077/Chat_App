import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { getAllUsersExceptMe } from "../controllers/userController.js";

const router = express.Router();

router.get("/", protect, getAllUsersExceptMe);

export default router;
