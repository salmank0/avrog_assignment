import { Request, Response } from "express";
import fs from "fs";
import * as csv from "fast-csv";
import { prisma } from "../config/prisma";
import sendResponse from "../utils/sendResponse";
import HTTP_STATUS from "../constants/http";

export const triggerBulkUpload = async (req: Request, res: Response): Promise<void> => {
    try {
        if (!req.file) {
            sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Please upload a CSV file");
            return;
        }

        const filePath = req.file.path.replace(/\\/g, "/");

        // Create a bulk upload job tracker
        const job = await prisma.bulkUploadJob.create({
            data: {
                status: "PENDING",
                totalRecords: 0,
                processedRecords: 0,
            }
        });

        // Run the processing in the background
        setImmediate(() => {
            processCsvInBackground(job.id, filePath).catch((err) => {
                console.error(`Failed to execute background job ${job.id}:`, err);
            });
        });

        sendResponse(res, true, 202, "Bulk upload started successfully in the background", {
            jobId: job.id,
            status: job.status,
        });
        return;
    } catch (error: any) {
        console.error("Trigger bulk upload error:", error);
        sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Internal server error");
        return;
    }
};

export const getBulkUploadStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { jobId } = req.params;
        const job = await prisma.bulkUploadJob.findUnique({
            where: { id: jobId as string }
        });

        if (!job) {
            sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Bulk upload job not found");
            return;
        }

        const progressPercent = job.totalRecords > 0
            ? Math.round((job.processedRecords / job.totalRecords) * 100)
            : 0;

        sendResponse(res, true, HTTP_STATUS.OK.code, "Job status retrieved successfully", {
            id: job.id,
            status: job.status,
            totalRecords: job.totalRecords,
            processedRecords: job.processedRecords,
            progressPercent,
            errors: job.errors,
            createdAt: job.createdAt,
            updatedAt: job.updatedAt,
        });
        return;
    } catch (error: any) {
        console.error("Get bulk upload status error:", error);
        sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Internal server error");
        return;
    }
};

interface CsvRow {
    name?: string;
    price?: string;
    category?: string;
    category_name?: string;
}

const processCsvInBackground = async (jobId: string, filePath: string): Promise<void> => {
    const job = await prisma.bulkUploadJob.findUnique({ where: { id: jobId } });
    if (!job) {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        return;
    }

    try {
        await prisma.bulkUploadJob.update({
            where: { id: jobId },
            data: { status: "PROCESSING" }
        });

        // 1. Count rows first to establish progress tracker
        let totalRows = 0;
        await new Promise<void>((resolve, reject) => {
            fs.createReadStream(filePath)
                .pipe(csv.parse({ headers: true, trim: true }))
                .on("data", () => {
                    totalRows++;
                })
                .on("end", () => {
                    resolve();
                })
                .on("error", (err) => {
                    reject(err);
                });
        });

        await prisma.bulkUploadJob.update({
            where: { id: jobId },
            data: { totalRecords: totalRows }
        });

        if (totalRows === 0) {
            await prisma.bulkUploadJob.update({
                where: { id: jobId },
                data: { status: "COMPLETED" }
            });
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            return;
        }

        // 2. Parse and insert row by row
        const categoryCache = new Map<string, number>(); // Cache category name -> id to minimize DB query overhead
        const errorList: { row: number; data: any; message: string }[] = [];
        let currentRowIndex = 0;
        let successCount = 0;

        const readStream = fs.createReadStream(filePath);
        const csvStream = readStream.pipe(csv.parse({ headers: true, trim: true }));

        for await (const row of csvStream) {
            currentRowIndex++;
            const csvRow = row as CsvRow;
            const productName = csvRow.name;
            const productPrice = csvRow.price;
            const categoryName = csvRow.category || csvRow.category_name;

            // Validation
            if (!productName || productName.trim() === "") {
                errorList.push({
                    row: currentRowIndex,
                    data: csvRow,
                    message: "Product name is missing or empty",
                });
                continue;
            }

            if (!productPrice || isNaN(Number(productPrice)) || Number(productPrice) < 0) {
                errorList.push({
                    row: currentRowIndex,
                    data: csvRow,
                    message: `Product price is invalid: ${productPrice}`,
                });
                continue;
            }

            if (!categoryName || categoryName.trim() === "") {
                errorList.push({
                    row: currentRowIndex,
                    data: csvRow,
                    message: "Category name is missing or empty",
                });
                continue;
            }

            try {
                // Resolve Category
                const normalizedCategoryName = categoryName.trim();
                let categoryId = categoryCache.get(normalizedCategoryName.toLowerCase());

                if (!categoryId) {
                    // Find or create category in database using Prisma
                    let categoryRecord = await prisma.category.findUnique({
                        where: { name: normalizedCategoryName }
                    });

                    if (!categoryRecord) {
                        categoryRecord = await prisma.category.create({
                            data: { name: normalizedCategoryName }
                        });
                    }

                    categoryId = categoryRecord.id;
                    categoryCache.set(normalizedCategoryName.toLowerCase(), categoryId);
                }

                // Create product
                await prisma.product.create({
                    data: {
                        name: productName.trim(),
                        price: Number(productPrice),
                        categoryId: categoryId,
                    }
                });

                successCount++;
            } catch (rowError: any) {
                errorList.push({
                    row: currentRowIndex,
                    data: csvRow,
                    message: rowError.message || "Error occurred while saving product",
                });
            }

            // Update progress in database every 10 rows (or at the end) to minimize db stress
            if (currentRowIndex % 10 === 0 || currentRowIndex === totalRows) {
                await prisma.bulkUploadJob.update({
                    where: { id: jobId },
                    data: { processedRecords: currentRowIndex }
                });
            }
        }

        // Set job outcome
        await prisma.bulkUploadJob.update({
            where: { id: jobId },
            data: {
                status: "COMPLETED",
                processedRecords: totalRows,
                errors: errorList.length > 0 ? (errorList as any) : null
            }
        });

    } catch (error: any) {
        console.error(`Background job ${jobId} failed:`, error);
        await prisma.bulkUploadJob.update({
            where: { id: jobId },
            data: {
                status: "FAILED",
                errors: [{ message: error.message || "An unexpected error occurred during import" }] as any
            }
        });
    } finally {
        // Cleanup temporary CSV file
        if (fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
            } catch (cleanupError) {
                console.error("Failed to delete temp file:", cleanupError);
            }
        }
    }
};
