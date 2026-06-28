import { prisma } from "../src/config/prisma";
import crypto from "crypto";

async function main() {
  console.log("Starting database seeding...");
  const startTime = Date.now();

  // 1. Clear existing products and categories
  console.log("Cleaning up existing database records...");
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  // 2. Create categories
  console.log("Seeding categories...");
  const categoriesData = [
    { name: "Electronics", description: "Gadgets, devices, and more" },
    { name: "Clothing", description: "Apparel and fashion accessories" },
    { name: "Home & Kitchen", description: "Furniture, cookware, and appliances" },
    { name: "Books", description: "Literature, textbooks, and novels" },
    { name: "Beauty & Personal Care", description: "Cosmetics and grooming" },
    { name: "Sports & Outdoors", description: "Athletic gear and outdoor equipment" },
    { name: "Automotive", description: "Car parts and accessories" },
    { name: "Toys & Games", description: "Board games, action figures, and toys" },
    { name: "Groceries", description: "Food items and household essentials" },
    { name: "Health & Wellness", description: "Vitamins, supplements, and fitness" }
  ];

  const categories = [];
  for (const cat of categoriesData) {
    const created = await prisma.category.create({
      data: {
        name: cat.name,
        description: cat.description,
        uniqueId: crypto.randomUUID()
      }
    });
    categories.push(created);
  }
  console.log(`Successfully seeded ${categories.length} categories.`);

  // 3. Create products in batches
  const totalProducts = 1000000;
  const batchSize = 2000;
  const totalBatches = totalProducts / batchSize;

  console.log(`Seeding ${totalProducts} products in ${totalBatches} batches of ${batchSize}...`);

  for (let i = 0; i < totalBatches; i++) {
    const batch = [];
    const categoryIds = categories.map(c => c.id);

    for (let j = 0; j < batchSize; j++) {
      const productIndex = i * batchSize + j + 1;
      const categoryId = categoryIds[productIndex % categoryIds.length];
      
      batch.push({
        uniqueId: crypto.randomUUID(),
        name: `Product ${productIndex}`,
        description: `This is the high-quality product description for Product ${productIndex}`,
        price: parseFloat((10 + Math.random() * 1000).toFixed(2)),
        categoryId: categoryId,
        image: null
      });
    }

    await prisma.product.createMany({
      data: batch,
      skipDuplicates: true
    });

    if ((i + 1) % 10 === 0 || i + 1 === totalBatches) {
      const percentage = (((i + 1) / totalBatches) * 100).toFixed(0);
      console.log(`Seeded ${ (i + 1) * batchSize } / ${totalProducts} products (${percentage}%)`);
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`Database seeding completed in ${duration} seconds.`);
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
