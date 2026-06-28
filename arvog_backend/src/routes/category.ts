import express from "express"
import { createCategory, deleteCategory, getAllcategories, getCategoryById, updateCategory } from "../controllers/category"
import { authenticateJWT, requireAdmin } from "../middlewares/auth"

const router = express.Router()

router.route("/")
    .get(getAllcategories as any)
    .post(authenticateJWT as any, requireAdmin as any, createCategory as any)

router.route("/:category_id")
    .get(getCategoryById as any)
    .put(authenticateJWT as any, requireAdmin as any, updateCategory as any)
    .patch(authenticateJWT as any, requireAdmin as any, updateCategory as any)
    .delete(authenticateJWT as any, requireAdmin as any, deleteCategory as any)

export default router