import { Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import HTTP_STATUS from "../constants/http";
import { prisma } from "../config/prisma";
import { createCategorySchema, updateCategorySchema } from "../validators/category.validator";

export const getAllcategories = async (req: Request, res: Response) => {
    try {
        let { page, limit, sortBy, sortOrder, search } = req.query;

        if (!page) page = "1";
        if (!limit) limit = "10";
        if (!sortBy) sortBy = "id";
        if (!sortOrder) sortOrder = "asc";

        const where = search ? { name: { contains: String(search) } } : {};

        const categories = await prisma.category.findMany({
            where,
            skip: (Number(page) - 1) * Number(limit),
            take: Number(limit),
            orderBy: { [String(sortBy)]: String(sortOrder) },
            include: {
                parent: {
                    select: {
                        id: true,
                        uniqueId: true,
                        name: true
                    }
                }
            }
        });

        if (!categories) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Categories not found");

        const totalCategories = await prisma.category.count({ where });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Categories retrieved successfully", {
            categories,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total: totalCategories
            }
        });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Categories fetch failed");
    }
}

export const getCategoryById = async (req: Request, res: Response) => {
    try {
        const { category_id } = req.params;
        const isNum = !isNaN(Number(category_id));

        const category = await prisma.category.findUnique({
            where: isNum ? { id: Number(category_id) } : { uniqueId: String(category_id) },
            include: {
                parent: true,
                subcategories: true
            }
        });

        if (!category) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Category not found");
        return sendResponse(res, true, HTTP_STATUS.OK.code, "Category retrieved successfully", { category });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Category fetch failed");
    }
}

export const createCategory = async (req: Request, res: Response) => {
    try {
        const result = createCategorySchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, description, parentId } = result.data;

        // Check unique constraint
        const existingCategory = await prisma.category.findUnique({ where: { name } });
        if (existingCategory) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Category with this name already exists");
        }

        // Verify parent category exists if provided
        if (parentId) {
            const parent = await prisma.category.findUnique({ where: { id: parentId } });
            if (!parent) {
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Parent category not found");
            }
        }

        const category = await prisma.category.create({
            data: {
                name,
                description,
                parentId: parentId || undefined
            }
        });

        return sendResponse(res, true, HTTP_STATUS.CREATED.code, "Category created successfully", { category });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Category creation failed");
    }
}

export const updateCategory = async (req: Request, res: Response) => {
    try {
        const { category_id } = req.params;
        const isNum = !isNaN(Number(category_id));

        const existingCategory = await prisma.category.findUnique({
            where: isNum ? { id: Number(category_id) } : { uniqueId: String(category_id) }
        });
        if (!existingCategory) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Category not found");

        const result = updateCategorySchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, description, parentId } = result.data;

        // Check if updating name to an existing category name
        if (name && name !== existingCategory.name) {
            const nameConflict = await prisma.category.findUnique({ where: { name } });
            if (nameConflict) {
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Category with this name already exists");
            }
        }

        // Verify parent category exists
        if (parentId) {
            if (parentId === existingCategory.id) {
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "A category cannot be its own parent");
            }
            const parent = await prisma.category.findUnique({ where: { id: parentId } });
            if (!parent) {
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Parent category not found");
            }
        }

        const category = await prisma.category.update({
            where: { id: existingCategory.id },
            data: {
                name,
                description,
                parentId: parentId === null ? null : (parentId || undefined)
            }
        });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Category updated successfully", { category });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Category update failed");
    }
}

export const deleteCategory = async (req: Request, res: Response) => {
    try {
        const { category_id } = req.params;
        const isNum = !isNaN(Number(category_id));

        const existingCategory = await prisma.category.findUnique({
            where: isNum ? { id: Number(category_id) } : { uniqueId: String(category_id) }
        });
        if (!existingCategory) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Category not found");

        // Check if there are products belonging to this category
        const productCount = await prisma.product.count({ where: { categoryId: existingCategory.id } });
        if (productCount > 0) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Cannot delete category as it has associated products");
        }

        const category = await prisma.category.delete({ where: { id: existingCategory.id } });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "Category deleted successfully", { category });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Category deletion failed");
    }
}