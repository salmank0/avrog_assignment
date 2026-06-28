import express from "express";
import { createProduct, deleteProduct, getAllProducts, getProductById, updateProduct } from "../controllers/product";
import { triggerBulkUpload, getBulkUploadStatus } from "../controllers/bulkUpload";
import { downloadProductReport } from "../controllers/report";
import { authenticateJWT, requireAdmin } from "../middlewares/auth";
import { upload, uploadCsv } from "../utils/fileUpload";
const router = express.Router();
router.route("/report")
    .get(downloadProductReport);
router.route("/bulk-upload")
    .post(authenticateJWT, requireAdmin, uploadCsv.single("file"), triggerBulkUpload);
router.route("/bulk-upload/status/:jobId")
    .get(authenticateJWT, requireAdmin, getBulkUploadStatus);
router.route("/")
    .get(getAllProducts)
    .post(authenticateJWT, requireAdmin, upload.single("image"), createProduct);
router.route("/:product_id")
    .get(getProductById)
    .put(authenticateJWT, requireAdmin, upload.single("image"), updateProduct)
    .patch(authenticateJWT, requireAdmin, upload.single("image"), updateProduct)
    .delete(authenticateJWT, requireAdmin, deleteProduct);
export default router;
