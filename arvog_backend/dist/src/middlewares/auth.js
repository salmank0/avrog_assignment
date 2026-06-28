import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma";
import sendResponse from "../utils/sendResponse";
const JWT_SECRET = process.env.JWT_SECRET;
export const authenticateJWT = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return sendResponse(res, false, 401, "Authorization header missing or malformed");
    }
    const token = authHeader.split(" ")[1];
    try {
        if (!JWT_SECRET)
            return sendResponse(res, false, 500, "JWT secret is not defined");
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
        if (!user) {
            return sendResponse(res, false, 401, "User not found");
        }
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
        };
        next();
    }
    catch (error) {
        return sendResponse(res, false, 401, "Invalid or expired token");
    }
};
export const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "ADMIN") {
        return sendResponse(res, false, 403, "Access denied. Admins only.");
    }
    next();
};
