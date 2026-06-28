import express from "express";
import { login, register, resetPassword } from "../controllers/auth";
import { authenticateJWT } from "../middlewares/auth";
const router = express.Router();
router.route("/register")
    .post(register);
router.route("/login")
    .post(login);
router.route("/reset-password")
    .post(authenticateJWT, resetPassword);
export default router;
