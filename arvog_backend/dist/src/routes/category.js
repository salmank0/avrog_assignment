import express from "express";
import { createCategory, deleteCategory, getAllcategories, getCategoryById, updateCategory } from "../controllers/category";
import { authenticateJWT, requireAdmin } from "../middlewares/auth";
const router = express.Router();
router.route("/")
    .get(getAllcategories)
    .post(authenticateJWT, requireAdmin, createCategory);
router.route("/:category_id")
    .get(getCategoryById)
    .put(authenticateJWT, requireAdmin, updateCategory)
    .patch(authenticateJWT, requireAdmin, updateCategory)
    .delete(authenticateJWT, requireAdmin, deleteCategory);
export default router;
