import express from "express";
import authRoutes from "./auth";
import categoryRoutes from "./category";
import productRoutes from "./product";
import userRoutes from "./user";


const router = express.Router();

router.route("/").get((req, res) => {
  res.send("Category route");
});

router.use("/auth", authRoutes)
router.use("/category", categoryRoutes);
router.use("/product", productRoutes);
router.use("/user", userRoutes);

export default router;