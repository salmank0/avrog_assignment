import { z } from "zod";
export const createCategorySchema = z.object({
    name: z.string().min(2, "Category name must be at least 2 characters long"),
    description: z.string().optional().nullable(),
    parentId: z.number().int().positive().optional().nullable(),
});
export const updateCategorySchema = z.object({
    name: z.string().min(2, "Category name must be at least 2 characters long").optional(),
    description: z.string().optional().nullable(),
    parentId: z.number().int().positive().optional().nullable(),
});
