import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";
import fs from "fs";
import path from "path";
describe("E2E API Integration Tests", () => {
    let token;
    let adminId;
    let categoryId;
    let productId;
    const testUser = {
        name: "Test Admin User",
        email: `testadmin_${Date.now()}@example.com`,
        password: "Password123!",
    };
    // Clean up any test database items if they exist
    beforeAll(async () => {
        // Ensure uploads directory exists
        const uploadsDir = path.join(process.cwd(), "uploads");
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir);
        }
    });
    afterAll(async () => {
        // Clean up created entities to leave DB clean
        try {
            if (productId) {
                await prisma.productImage.deleteMany({ where: { productId } });
                const prod = await prisma.product.findUnique({ where: { id: productId } });
                if (prod && prod.image && fs.existsSync(prod.image)) {
                    fs.unlinkSync(prod.image);
                }
                await prisma.product.delete({ where: { id: productId } });
            }
            if (categoryId) {
                await prisma.category.delete({ where: { id: categoryId } });
            }
            if (adminId) {
                await prisma.user.delete({ where: { id: adminId } });
            }
        }
        catch (err) {
            console.error("Cleanup error in tests:", err);
        }
        finally {
            await prisma.$disconnect();
        }
    });
    // --- AUTH TESTS ---
    describe("Authentication Flow", () => {
        it("should register a new user as ADMIN (if it is the first/fresh test user)", async () => {
            const res = await request(app)
                .post("/api/auth/register")
                .send(testUser);
            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.user.role).toBe("ADMIN");
            adminId = res.body.data.user.id;
        });
        it("should login successfully and return a JWT token", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({
                email: testUser.email,
                password: testUser.password,
            });
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.token).toBeDefined();
            token = res.body.data.token;
        });
        it("should reject login with wrong password", async () => {
            const res = await request(app)
                .post("/api/auth/login")
                .send({
                email: testUser.email,
                password: "wrongpassword",
            });
            expect(res.status).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });
    // --- CATEGORY CRUD TESTS ---
    describe("Category CRUD Operations", () => {
        it("should fail to create a category without authentication", async () => {
            const res = await request(app)
                .post("/api/category")
                .send({ name: "Unauthenticated Category" });
            expect(res.status).toBe(401);
        });
        it("should create a category as ADMIN", async () => {
            const res = await request(app)
                .post("/api/category")
                .set("Authorization", `Bearer ${token}`)
                .send({
                name: `Electronics_${Date.now()}`,
                description: "All electronic goods",
            });
            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.category.id).toBeDefined();
            categoryId = res.body.data.category.id;
        });
        it("should fetch all categories publicly", async () => {
            const res = await request(app).get("/api/category");
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(Array.isArray(res.body.data.categories)).toBe(true);
        });
        it("should fetch a category by ID", async () => {
            const res = await request(app).get(`/api/category/${categoryId}`);
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.category.id).toBe(categoryId);
        });
    });
    // --- PRODUCT CRUD TESTS ---
    describe("Product CRUD Operations", () => {
        it("should create a product with an uploaded image", async () => {
            const dummyFileContent = "dummy image content";
            const filename = `test_image_${Date.now()}.png`;
            const res = await request(app)
                .post("/api/product")
                .set("Authorization", `Bearer ${token}`)
                .attach("image", Buffer.from(dummyFileContent), filename)
                .field("name", "E2E Test Laptop")
                .field("description", "High performance test laptop")
                .field("price", "999.99")
                .field("categoryId", categoryId.toString());
            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.product.id).toBeDefined();
            expect(res.body.data.product.image).toBeDefined();
            productId = res.body.data.product.id;
            // Verify physical file was uploaded
            expect(fs.existsSync(res.body.data.product.image)).toBe(true);
        });
        it("should get products list with pagination, sort, and search", async () => {
            const res = await request(app)
                .get("/api/product")
                .query({
                page: 1,
                limit: 5,
                sortBy: "price",
                sortOrder: "desc",
                search: "E2E Test",
            });
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.products.length).toBeGreaterThan(0);
            expect(res.body.data.products[0].name).toContain("E2E Test");
        });
        it("should get product by UUID/UniqueID", async () => {
            // First get the uuid
            const prodRes = await request(app).get(`/api/product/${productId}`);
            const uuid = prodRes.body.data.product.uniqueId;
            const res = await request(app).get(`/api/product/${uuid}`);
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.product.id).toBe(productId);
        });
        it("should update a product", async () => {
            const res = await request(app)
                .put(`/api/product/${productId}`)
                .set("Authorization", `Bearer ${token}`)
                .send({
                name: "E2E Test Laptop Updated",
                price: 899.99,
            });
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.product.name).toBe("E2E Test Laptop Updated");
            expect(res.body.data.product.price).toBe(899.99);
        });
    });
    // --- PASSWORD RESET ---
    describe("Password Reset Operations", () => {
        it("should successfully reset password with valid credentials", async () => {
            const res = await request(app)
                .post("/api/auth/reset-password")
                .set("Authorization", `Bearer ${token}`)
                .send({
                oldPassword: testUser.password,
                newPassword: "NewPassword123!",
            });
            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });
    });
});
