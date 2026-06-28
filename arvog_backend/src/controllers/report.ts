import { Request, Response } from "express";
import * as csv from "fast-csv";
import ExcelJS from "exceljs";
import { prisma } from "../config/prisma";

export const downloadProductReport = async (req: Request, res: Response): Promise<void> => {
    try {
        const format = (req.query.format || "csv").toString().toLowerCase();

        if (format === "xlsx") {
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            res.setHeader("Content-Disposition", "attachment; filename=products_report.xlsx");

            // Streaming workbook writer to avoid keeping everything in memory
            const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
                stream: res,
                useStyles: false,
                useSharedStrings: false,
            });

            const worksheet = workbook.addWorksheet("Products");
            
            // Define columns
            worksheet.columns = [
                { header: "Product ID", key: "id", width: 15 },
                { header: "Product Unique ID", key: "uniqueId", width: 40 },
                { header: "Product Name", key: "name", width: 30 },
                { header: "Price", key: "price", width: 15 },
                { header: "Category Name", key: "categoryName", width: 25 },
                { header: "Image Path", key: "image", width: 40 },
                { header: "Created At", key: "createdAt", width: 25 },
            ];

            const batchSize = 500;
            let skip = 0;
            let hasMore = true;

            while (hasMore) {
                const products = await prisma.product.findMany({
                    skip,
                    take: batchSize,
                    orderBy: { id: "asc" },
                    include: {
                        category: {
                            select: { name: true }
                        }
                    }
                });

                if (products.length === 0) {
                    hasMore = false;
                    break;
                }

                for (const product of products) {
                    worksheet.addRow({
                        id: product.id,
                        uniqueId: product.uniqueId,
                        name: product.name,
                        price: product.price,
                        categoryName: product.category ? product.category.name : "Uncategorized",
                        image: product.image || "No Image",
                        createdAt: product.createdAt.toISOString(),
                    }).commit();
                }

                skip += batchSize;

                // Yield to event loop to prevent blocking
                await new Promise((resolve) => setImmediate(resolve));

                if (products.length < batchSize) {
                    hasMore = false;
                }
            }

            worksheet.commit();
            await workbook.commit();
            console.log("XLSX Report generated successfully.");
        } else {
            // Default to CSV
            res.setHeader("Content-Type", "text/csv");
            res.setHeader("Content-Disposition", "attachment; filename=products_report.csv");
            res.setHeader("Transfer-Encoding", "chunked");

            const csvStream = csv.format({ headers: true });
            csvStream.pipe(res);

            const batchSize = 500;
            let skip = 0;
            let hasMore = true;

            while (hasMore) {
                const products = await prisma.product.findMany({
                    skip,
                    take: batchSize,
                    orderBy: { id: "asc" },
                    include: {
                        category: {
                            select: { name: true }
                        }
                    }
                });

                if (products.length === 0) {
                    hasMore = false;
                    break;
                }

                for (const product of products) {
                    csvStream.write({
                        "Product ID": product.id,
                        "Product Unique ID": product.uniqueId,
                        "Product Name": product.name,
                        "Price": product.price,
                        "Category Name": product.category ? product.category.name : "Uncategorized",
                        "Image Path": product.image || "No Image",
                        "Created At": product.createdAt.toISOString(),
                    });
                }

                skip += batchSize;

                // Yield to event loop
                await new Promise((resolve) => setImmediate(resolve));

                if (products.length < batchSize) {
                    hasMore = false;
                }
            }

            csvStream.end();
            console.log("CSV Report generated successfully.");
        }
    } catch (error: any) {
        console.error("Report download error:", error);
        if (!res.headersSent) {
            res.status(500).json({ message: "Internal server error while generating report", error: error.message });
        } else {
            res.end();
        }
    }
};
