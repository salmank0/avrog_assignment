const sendResponse = (res, success, statusCode, message, data) => {
    const response = {
        success,
        status: statusCode,
        message,
        data
    };
    res.status(statusCode).json(response);
};
export default sendResponse;
