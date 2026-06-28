import { Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import HTTP_STATUS from "../constants/http";
import { prisma } from "../config/prisma";
import fs from "fs";
import { createProductSchema, updateProductSchema } from "../validators/product.validator";

export const getAllProducts = async (req: Request, res: Response) => {
    try {
        let { page, limit, sortBy, sortOrder, search } = req.query;

        if (!page) page = "1";
        if (!limit) limit = "10";
        if (!sortBy) sortBy = "id";
        if (!sortOrder) sortOrder = "asc";

        const pageNum = Number(page);
        const limitNum = Number(limit);

        const orderByField = String(sortBy) === "price" ? "price" : "id";
        const orderByOrder = String(sortOrder).toLowerCase() === "desc" ? "desc" : "asc";

        const where: any = {};
        if (search) {
            where.OR = [
                { name: { contains: String(search) } },
                { category: { name: { contains: String(search) } } }
            ];
        }

        const products = await prisma.product.findMany({
            where,
            skip: (pageNum - 1) * limitNum,
            take: limitNum,
            orderBy: { [orderByField]: orderByOrder },
            include: {
                category: {
                    select: {
                        id: true,
                        uniqueId: true,
                        name: true
                    }
                },
                productImages: true
            }
        });

        if (!products) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Products not found");

        const totalProducts = await prisma.product.count({ where });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Products retrieved successfully", {
            products,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: totalProducts
            }
        });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Products fetch failed");
    }
}

export const getProductById = async (req: Request, res: Response) => {
    try {
        const { product_id } = req.params;
        const isNum = !isNaN(Number(product_id));

        const product = await prisma.product.findUnique({
            where: isNum ? { id: Number(product_id) } : { uniqueId: String(product_id) },
            include: {
                category: true,
                productImages: true
            }
        });

        if (!product) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Product not found");

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Product retrieved successfully", { product });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Product fetch failed");
    }
}

export const createProduct = async (req: Request, res: Response) => {
    try {
        const result = createProductSchema.safeParse(req.body);
        if (!result.success) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, description, price, categoryId } = result.data;

        // Verify category exists
        const category = await prisma.category.findUnique({ where: { id: categoryId } });
        if (!category) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Category not found");
        }

        const imagePath = req.file ? req.file.path.replace(/\\/g, "/") : null;

        const product = await prisma.product.create({
            data: {
                name,
                description,
                price,
                categoryId,
                image: imagePath
            },
            include: {
                category: true
            }
        });

        if (imagePath) {
            await prisma.productImage.create({
                data: {
                    url: imagePath,
                    productId: product.id
                }
            });
        }

        return sendResponse(res, true, HTTP_STATUS.CREATED.code, "Product created successfully", { product });
    } catch (error: any) {
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Product creation failed");
    }
}

export const updateProduct = async (req: Request, res: Response) => {
    try {
        const { product_id } = req.params;
        const isNum = !isNaN(Number(product_id));

        const existingProduct = await prisma.product.findUnique({
            where: isNum ? { id: Number(product_id) } : { uniqueId: String(product_id) }
        });
        if (!existingProduct) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Product not found");
        }

        const result = updateProductSchema.safeParse(req.body);
        if (!result.success) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, description, price, categoryId } = result.data;

        if (categoryId) {
            const category = await prisma.category.findUnique({ where: { id: categoryId } });
            if (!category) {
                if (req.file) {
                    fs.unlinkSync(req.file.path);
                }
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Category not found");
            }
        }

        let imagePath = existingProduct.image;
        if (req.file) {
            imagePath = req.file.path.replace(/\\/g, "/");
            if (existingProduct.image && fs.existsSync(existingProduct.image)) {
                try {
                    fs.unlinkSync(existingProduct.image);
                } catch (e) {
                    console.error("Failed to delete old image:", e);
                }
            }
        }

        const product = await prisma.product.update({
            where: { id: existingProduct.id },
            data: {
                name,
                description,
                price,
                categoryId,
                image: imagePath
            },
            include: {
                category: true
            }
        });

        if (req.file) {
            await prisma.productImage.create({
                data: {
                    url: imagePath as string,
                    productId: product.id
                }
            });
        }

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Product updated successfully", { product });
    } catch (error: any) {
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Product update failed");
    }
}

export const deleteProduct = async (req: Request, res: Response) => {
    try {
        const { product_id } = req.params;
        const isNum = !isNaN(Number(product_id));

        const existingProduct = await prisma.product.findUnique({
            where: isNum ? { id: Number(product_id) } : { uniqueId: String(product_id) }
        });
        if (!existingProduct) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Product not found");

        const productImages = await prisma.productImage.findMany({ where: { productId: existingProduct.id } });
        for (const img of productImages) {
            if (fs.existsSync(img.url)) {
                try {
                    fs.unlinkSync(img.url);
                } catch (e) {
                    console.error("Failed to delete product image file:", e);
                }
            }
        }
        
        await prisma.productImage.deleteMany({ where: { productId: existingProduct.id } });

        if (existingProduct.image && fs.existsSync(existingProduct.image)) {
            try {
                fs.unlinkSync(existingProduct.image);
            } catch (e) {
                console.error("Failed to delete main product image file:", e);
            }
        }

        const product = await prisma.product.delete({ where: { id: existingProduct.id } });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Product deleted successfully", { product });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Product deletion failed");
    }
}