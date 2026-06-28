import { z } from "zod";
export const createUserSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters long"),
    email: z.string().email("Invalid email format"),
    password: z.string().min(6, "Password must be at least 6 characters long"),
    role: z.enum(["ADMIN", "USER"]).optional(),
});
export const updateUserSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters long").optional(),
    email: z.string().email("Invalid email format").optional(),
    password: z.string().min(6, "Password must be at least 6 characters long").optional(),
    role: z.enum(["ADMIN", "USER"]).optional(),
});
