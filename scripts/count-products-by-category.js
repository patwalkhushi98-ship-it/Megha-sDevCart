const mongoose = require("mongoose");

const uri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/easyshop";

async function main() {
  await mongoose.connect(uri);

  const Product = mongoose.model(
    "Product",
    new mongoose.Schema({}, { strict: false, collection: "products" })
  );

  const byShopCategory = await Product.aggregate([
    { $group: { _id: "$shop_category", count: { $sum: 1 } } },
    { $sort: { count: 1 } },
  ]);

  const byFirstCategory = await Product.aggregate([
    {
      $addFields: {
        firstCategory: {
          $cond: [
            { $isArray: "$categories" },
            { $arrayElemAt: ["$categories", 0] },
            null,
          ],
        },
      },
    },
    { $group: { _id: "$firstCategory", count: { $sum: 1 } } },
    { $sort: { count: 1 } },
  ]);

  console.log("Connected to:", uri);
  console.log("\nCounts by shop_category:");
  console.log(JSON.stringify(byShopCategory, null, 2));
  console.log("\nCounts by first categories[0] (rough):");
  console.log(JSON.stringify(byFirstCategory, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await mongoose.disconnect();
    } catch {}
  });

