import express from "express"
import { createProduct, deleteProduct, getAllProducts, getProductById, updateProduct } from "../controllers/product"
import { triggerBulkUpload, getBulkUploadStatus } from "../controllers/bulkUpload"
import { downloadProductReport } from "../controllers/report"
import { authenticateJWT, requireAdmin } from "../middlewares/auth"
import { upload, uploadCsv } from "../utils/fileUpload"

const router = express.Router()

router.route("/report")
    .get(downloadProductReport as any)

router.route("/bulk-upload")
    .post(authenticateJWT as any, requireAdmin as any, uploadCsv.single("file"), triggerBulkUpload as any)

router.route("/bulk-upload/status/:jobId")
    .get(authenticateJWT as any, requireAdmin as any, getBulkUploadStatus as any)

router.route("/")
    .get(getAllProducts as any)
    .post(authenticateJWT as any, requireAdmin as any, upload.single("image"), createProduct as any)

router.route("/:product_id")
    .get(getProductById as any)
    .put(authenticateJWT as any, requireAdmin as any, upload.single("image"), updateProduct as any)
    .patch(authenticateJWT as any, requireAdmin as any, upload.single("image"), updateProduct as any)
    .delete(authenticateJWT as any, requireAdmin as any, deleteProduct as any)

export default router