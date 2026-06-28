import sendResponse from "../utils/sendResponse";
import HTTP_STATUS from "../constants/http";
import { prisma } from "../config/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { loginSchema, resetPasswordSchema } from "../validators/auth.validator";
import { createUserSchema } from "../validators/user.validator";
const JWT_SECRET = process.env.JWT_SECRET;
export const login = async (req, res) => {
    try {
        const result = loginSchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }
        const { email, password } = result.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return sendResponse(res, false, HTTP_STATUS.UNAUTHORIZED.code, "Invalid email or password");
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return sendResponse(res, false, HTTP_STATUS.UNAUTHORIZED.code, "Invalid email or password");
        }
        if (!JWT_SECRET) {
            return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, "JWT secret is not defined");
        }
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "1d" });
        const userResponse = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
        return sendResponse(res, true, HTTP_STATUS.OK.code, "Login successful", { user: userResponse, token });
    }
    catch (error) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Login failed");
    }
};
export const resetPassword = async (req, res) => {
    try {
        if (!req.user) {
            return sendResponse(res, false, HTTP_STATUS.UNAUTHORIZED.code, "Unauthorized");
        }
        const result = resetPasswordSchema.safeParse(req.body);
        if (!result.success) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Validation failed", { errors: result.error.issues });
        }
        const { oldPassword, newPassword } = result.data;
        const user = await prisma.user.findUnique({ where: { id: req.user.id } });
        if (!user) {
            return sendResponse(res, false, HTTP_STATUS.NOT_FOUND.code, "User not found");
        }
        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return sendResponse(res, false, HTTP_STATUS.BAD_REQUEST.code, "Incorrect old password");
        }
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: req.user.id },
            data: { password: hashedNewPassword },
        });
        return sendResponse(res, true, HTTP_STATUS.OK.code, "Password reset successful");
    }
    catch (error) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Password reset failed");
    }
};
export const register = async (req, res) => {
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
        // First user is ADMIN, subsequent are USER (or specified role)
        const userCount = await prisma.user.count();
        const finalRole = userCount === 0 ? "ADMIN" : (role || "USER");
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: finalRole,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        return sendResponse(res, true, HTTP_STATUS.CREATED.code, "User registered successfully", { user });
    }
    catch (error) {
        return sendResponse(res, false, HTTP_STATUS.INTERNAL_SERVER_ERROR.code, error.message || "Registration failed");
    }
};
