import express from "express";
import { createUser, deleteUser, getAllUsers, getUserById, updateUser } from "../controllers/user";
import { authenticateJWT, requireAdmin } from "../middlewares/auth";
const router = express.Router();
router.use(authenticateJWT);
router.use(requireAdmin);
router.route("/")
    .get(getAllUsers)
    .post(createUser);
router.route("/:user_id")
    .get(getUserById)
    .put(updateUser)
    .patch(updateUser)
    .delete(deleteUser);
export default router;
