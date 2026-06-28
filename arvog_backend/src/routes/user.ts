import express from "express"
import { createUser, deleteUser, getAllUsers, getUserById, updateUser } from "../controllers/user"
import { authenticateJWT, requireAdmin } from "../middlewares/auth"

const router = express.Router()

router.use(authenticateJWT as any)
router.use(requireAdmin as any)

router.route("/")
    .get(getAllUsers as any)
    .post(createUser as any)

router.route("/:user_id")
    .get(getUserById as any)
    .put(updateUser as any)
    .patch(updateUser as any)
    .delete(deleteUser as any)

export default router