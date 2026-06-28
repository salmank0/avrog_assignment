import swaggerJSDoc from "swagger-jsdoc";
const swaggerDefinition = {
    openapi: "3.0.0",
    info: {
        title: "Arvog Assignment API Documentation",
        version: "1.0.0",
        description: "API documentation for the backend system including user, category, and product CRUD, validations, file upload, and role-based authorization.",
    },
    servers: [
        {
            url: "http://localhost:3006",
            description: "Development Server",
        },
    ],
    components: {
        securitySchemes: {
            BearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Enter your JWT token in the format: Bearer <token>",
            },
        },
        schemas: {
            User: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    name: { type: "string", example: "John Doe" },
                    email: { type: "string", format: "email", example: "john@example.com" },
                    role: { type: "string", enum: ["ADMIN", "USER"], example: "USER" },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                },
            },
            Category: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    uniqueId: { type: "string", format: "uuid", example: "550e8400-e29b-41d4-a716-446655440000" },
                    name: { type: "string", example: "Electronics" },
                    description: { type: "string", example: "Gadgets and devices", nullable: true },
                    parentId: { type: "integer", example: null, nullable: true },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                },
            },
            Product: {
                type: "object",
                properties: {
                    id: { type: "integer", example: 1 },
                    uniqueId: { type: "string", format: "uuid", example: "3b29c5a1-432a-4dfa-bbcc-d313d5b00021" },
                    name: { type: "string", example: "Smartphone" },
                    description: { type: "string", example: "Latest model smartphone", nullable: true },
                    price: { type: "number", format: "float", example: 699.99 },
                    image: { type: "string", example: "uploads/1719561000000-123456789.png", nullable: true },
                    categoryId: { type: "integer", example: 2 },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                },
            },
        },
    },
    paths: {
        "/api/auth/register": {
            post: {
                tags: ["Authentication"],
                summary: "Register a new user",
                description: "Creates a new user. The very first user created in the database is automatically assigned the ADMIN role.",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name", "email", "password"],
                                properties: {
                                    name: { type: "string", example: "Jane Admin" },
                                    email: { type: "string", format: "email", example: "admin@example.com" },
                                    password: { type: "string", format: "password", example: "password123" },
                                    role: { type: "string", enum: ["ADMIN", "USER"], example: "ADMIN" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "User registered successfully" },
                    400: { description: "Invalid inputs or email already exists" },
                },
            },
        },
        "/api/auth/login": {
            post: {
                tags: ["Authentication"],
                summary: "Login and receive JWT",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email", "password"],
                                properties: {
                                    email: { type: "string", format: "email", example: "admin@example.com" },
                                    password: { type: "string", format: "password", example: "password123" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Login successful with token" },
                    400: { description: "Validation failed" },
                    401: { description: "Invalid credentials" },
                },
            },
        },
        "/api/auth/reset-password": {
            post: {
                tags: ["Authentication"],
                summary: "Reset user password",
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["oldPassword", "newPassword"],
                                properties: {
                                    oldPassword: { type: "string", example: "password123" },
                                    newPassword: { type: "string", example: "newpassword456" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Password reset successful" },
                    400: { description: "Incorrect old password or validation error" },
                    401: { description: "Unauthorized" },
                },
            },
        },
        "/api/user": {
            get: {
                tags: ["User CRUD"],
                summary: "Get all users (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "sortBy", in: "query", schema: { type: "string", default: "id" } },
                    { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "asc" } },
                    { name: "search", in: "query", schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Users list retrieved successfully" },
                    401: { description: "Unauthorized" },
                    403: { description: "Forbidden" },
                },
            },
            post: {
                tags: ["User CRUD"],
                summary: "Create a user (Admin only)",
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name", "email", "password"],
                                properties: {
                                    name: { type: "string", example: "Jane User" },
                                    email: { type: "string", format: "email", example: "jane@example.com" },
                                    password: { type: "string", example: "password123" },
                                    role: { type: "string", enum: ["ADMIN", "USER"], default: "USER" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "User created successfully" },
                    400: { description: "Bad Request" },
                    401: { description: "Unauthorized" },
                    403: { description: "Forbidden" },
                },
            },
        },
        "/api/user/{user_id}": {
            get: {
                tags: ["User CRUD"],
                summary: "Get user by ID (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "user_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "User found" },
                    404: { description: "User not found" },
                },
            },
            put: {
                tags: ["User CRUD"],
                summary: "Update user by ID (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "user_id", in: "path", required: true, schema: { type: "string" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    name: { type: "string" },
                                    email: { type: "string" },
                                    role: { type: "string", enum: ["ADMIN", "USER"] },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "User updated" },
                    404: { description: "User not found" },
                },
            },
            delete: {
                tags: ["User CRUD"],
                summary: "Delete user by ID (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "user_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "User deleted" },
                    404: { description: "User not found" },
                },
            },
        },
        "/api/category": {
            get: {
                tags: ["Category CRUD"],
                summary: "Get all categories",
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "sortBy", in: "query", schema: { type: "string", default: "id" } },
                    { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "asc" } },
                    { name: "search", in: "query", schema: { type: "string" } },
                ],
                responses: {
                    200: { description: "Categories list retrieved successfully" },
                },
            },
            post: {
                tags: ["Category CRUD"],
                summary: "Create category (Admin only)",
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["name"],
                                properties: {
                                    name: { type: "string", example: "Home Appliances" },
                                    description: { type: "string", example: "Devices for home use" },
                                    parentId: { type: "integer", example: null },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Category created" },
                    400: { description: "Bad Request" },
                },
            },
        },
        "/api/category/{category_id}": {
            get: {
                tags: ["Category CRUD"],
                summary: "Get category by ID or UUID",
                parameters: [{ name: "category_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Category retrieved successfully" },
                    404: { description: "Category not found" },
                },
            },
            put: {
                tags: ["Category CRUD"],
                summary: "Update category (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "category_id", in: "path", required: true, schema: { type: "string" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    name: { type: "string" },
                                    description: { type: "string" },
                                    parentId: { type: "integer" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Category updated" },
                    404: { description: "Category not found" },
                },
            },
            delete: {
                tags: ["Category CRUD"],
                summary: "Delete category (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "category_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Category deleted" },
                    400: { description: "Cannot delete category as it has associated products" },
                    404: { description: "Category not found" },
                },
            },
        },
        "/api/product": {
            get: {
                tags: ["Product CRUD"],
                summary: "Get all products (Paginated, Sorted, Searchable)",
                parameters: [
                    { name: "page", in: "query", schema: { type: "integer", default: 1 } },
                    { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
                    { name: "sortBy", in: "query", schema: { type: "string", enum: ["id", "price"], default: "id" }, description: "Sort by price or id" },
                    { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "asc" } },
                    { name: "search", in: "query", schema: { type: "string" }, description: "Search by product name or category name" },
                ],
                responses: {
                    200: { description: "Products retrieved successfully" },
                },
            },
            post: {
                tags: ["Product CRUD"],
                summary: "Create product with image upload (Admin only)",
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                required: ["name", "price", "categoryId"],
                                properties: {
                                    name: { type: "string", example: "Microwave Oven" },
                                    description: { type: "string", example: "1200W convection microwave" },
                                    price: { type: "number", example: 149.99 },
                                    categoryId: { type: "integer", example: 1 },
                                    image: { type: "string", format: "binary", description: "Product image file upload" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Product created" },
                    400: { description: "Validation error or category not found" },
                },
            },
        },
        "/api/product/{product_id}": {
            get: {
                tags: ["Product CRUD"],
                summary: "Get product by ID or UUID",
                parameters: [{ name: "product_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Product retrieved" },
                    404: { description: "Product not found" },
                },
            },
            put: {
                tags: ["Product CRUD"],
                summary: "Update product with optional image upload (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "product_id", in: "path", required: true, schema: { type: "string" } }],
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                properties: {
                                    name: { type: "string" },
                                    description: { type: "string" },
                                    price: { type: "number" },
                                    categoryId: { type: "integer" },
                                    image: { type: "string", format: "binary" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Product updated" },
                    404: { description: "Product not found" },
                },
            },
            delete: {
                tags: ["Product CRUD"],
                summary: "Delete product (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [{ name: "product_id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "Product deleted" },
                    404: { description: "Product not found" },
                },
            },
        },
        "/api/product/report": {
            get: {
                tags: ["Product Reports"],
                summary: "Stream product list report (CSV/XLSX)",
                parameters: [
                    { name: "format", in: "query", schema: { type: "string", enum: ["csv", "xlsx"], default: "csv" }, description: "Format of the download report" },
                ],
                responses: {
                    200: { description: "Report downloaded successfully" },
                    500: { description: "Internal Server Error" },
                },
            },
        },
        "/api/product/bulk-upload": {
            post: {
                tags: ["Product Bulk Upload"],
                summary: "Initiate asynchronous CSV bulk upload (Admin only)",
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                required: ["file"],
                                properties: {
                                    file: { type: "string", format: "binary", description: "CSV file with columns name, price, category" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    202: { description: "Bulk upload job started in background" },
                    400: { description: "Bad Request" },
                    401: { description: "Unauthorized" },
                    403: { description: "Forbidden" },
                },
            },
        },
        "/api/product/bulk-upload/status/{jobId}": {
            get: {
                tags: ["Product Bulk Upload"],
                summary: "Get status and progress of bulk upload job (Admin only)",
                security: [{ BearerAuth: [] }],
                parameters: [
                    { name: "jobId", in: "path", required: true, schema: { type: "string" }, description: "Unique job ID" },
                ],
                responses: {
                    200: { description: "Job status retrieved successfully" },
                    401: { description: "Unauthorized" },
                    403: { description: "Forbidden" },
                    404: { description: "Job not found" },
                },
            },
        },
    },
};
const options = {
    swaggerDefinition,
    apis: [], // Define inline since we have compiled definition
};
export const swaggerSpec = swaggerJSDoc(options);
