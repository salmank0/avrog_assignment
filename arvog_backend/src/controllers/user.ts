import { Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import HTTP_STATUS from "../constants/http";
import { prisma } from "../config/prisma";
import bcrypt from "bcryptjs";
import { createUserSchema, updateUserSchema } from "../validators/user.validator";

export const getAllUsers = async (req: Request, res: Response) => {
    let { page, limit, sortBy, sortOrder, search } = req.query;

    if(!page) page = "1";
    if(!limit) limit = "10";
    if(!sortBy) sortBy = "id";
    if(!sortOrder) sortOrder = "asc";

    const users = await prisma.user.findMany({
        where: search ? { name: { contains: String(search) } } : undefined,
        skip: page && limit ? (Number(page) - 1) * Number(limit) : undefined,
        take: limit ? Number(limit) : undefined,
        orderBy: sortBy ? { [String(sortBy)]: String(sortOrder) } : undefined,
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true
        }
    });

    if(!users) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "Users not found");

    const totalUsers = await prisma.user.count({
        where: search ? { name: { contains: String(search) } } : undefined
    });

    return sendResponse(res, true, HTTP_STATUS.OK.code, "Users retrieved successfully", { users, pagination: { page: page ? Number(page) : 1, limit: limit ? Number(limit) : users.length, total: totalUsers } });
}

export const getUserById = async (req: Request, res: Response) => {
    const { user_id } = req.params || req.query;
    const user = await prisma.user.findUnique({
        where: { id: Number(user_id) },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true
        }
    });

    if(!user) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "User not found");

    return sendResponse(res, true, HTTP_STATUS.OK.code, "User retrieved successfully", { user });
}

export const createUser = async (req: Request, res: Response) => {
    try {
        const result = createUserSchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, email, password, role } = result.data;

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Email already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role ? (role as any) : undefined
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return sendResponse(res, true, HTTP_STATUS.CREATED.code, "User created successfully", { user });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "User creation failed");
    }
}

export const updateUser = async (req: Request, res: Response) => {
    try {
        const { user_id } = req.params || req.query || req.body;
        
        const existingUser = await prisma.user.findUnique({ where: { id: Number(user_id) } });
        if(!existingUser) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "User not found");

        const result = updateUserSchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }

        const { name, email, password, role } = result.data;

        if (email && email !== existingUser.email) {
            const emailInUse = await prisma.user.findUnique({ where: { email } });
            if (emailInUse) {
                return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Email already in use");
            }
        }

        let hashedPassword;
        if (password) {
            hashedPassword = await bcrypt.hash(password, 10);
        }

        const user = await prisma.user.update({
            where: { id: Number(user_id) },
            data: {
                name,
                email,
                password: hashedPassword,
                role: role ? (role as any) : undefined
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "User updated successfully", { user });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "User update failed");
    }
}

export const deleteUser = async (req: Request, res: Response) => {
    try {
        const { user_id } = req.params || req.query || req.body;

        const existingUser = await prisma.user.findUnique({ where: { id: Number(user_id) } });
        if(!existingUser) return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "User not found");

        const user = await prisma.user.delete({
            where: { id: Number(user_id) },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        });

        return sendResponse(res, true, HTTP_STATUS.OK.code, "User deleted successfully", { user });
    } catch (error: any) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "User deletion failed");
    }
}