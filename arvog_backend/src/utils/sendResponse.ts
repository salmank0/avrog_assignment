import { Response } from "express";

const sendResponse = (res: Response, success: boolean, statusCode: number, message: string, data?: any) => {
    const response = {
        success,
        status: statusCode,
        message,
        data
    };
    res.status(statusCode).json(response);
};

export default sendResponse;