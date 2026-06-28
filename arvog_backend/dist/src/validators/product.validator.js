import { z } from "zod";
export const createProductSchema = z.object({
    name: z.string().min(2, "Product name must be at least 2 characters long"),
    description: z.string().optional().nullable(),
    price: z.coerce.number().min(0, "Price must be a non-negative number"),
    categoryId: z.coerce.number().int().positive("Category ID must be a positive integer"),
});
export const updateProductSchema = z.object({
    name: z.string().min(2, "Product name must be at least 2 characters long").optional(),
    description: z.string().optional().nullable(),
    price: z.coerce.number().min(0, "Price must be a non-negative number").optional(),
    categoryId: z.coerce.number().int().positive("Category ID must be a positive integer").optional(),
});
