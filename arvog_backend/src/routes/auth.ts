import express from "express"
import { login, register, resetPassword } from "../controllers/auth"
import { authenticateJWT } from "../middlewares/auth"

const router = express.Router()

router.route("/register")
    .post(register as any)

router.route("/login")
    .post(login as any)

router.route("/reset-password")
    .post(authenticateJWT as any, resetPassword as any)


export default router