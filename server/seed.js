// Fills an EMPTY local database with sample catalogue data: `npm run seed`.
// Skips collections that already have data, and refuses non-local databases.
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/db.js";

if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/]/.test(process.env.MONGODB_URI ?? "")) {
  console.error("Seed only runs against a local MONGODB_URI.");
  process.exit(1);
}

// [category, name, color, material, first toy id, [[toy name, image, price, stock], ...]]
const groups = [
  ["pull-toys", "Pull Toys", "#f6a5b5", "wooden", 1, [
    ["Pull Along Car", "car", 450, 6], ["Pull Along Duck", "duck", 480, 4],
    ["Pull Along Dog", "dog", 520, 5], ["Pull Along Elephant", "elephant", 560, 0],
    ["Pull Along Train", "train", 650, 7]]],
  ["travel-treasures", "Travel Treasures", "#8fd0e8", "Woolen", 6, [
    ["Travel Play Set", "travel1", 420, 5], ["Travel Game Kit", "travel2", 460, 3],
    ["Travel Activity Book", "travel3", 380, 8], ["Travel Buddy", "travel4", 540, 0],
    ["Travel Toy Pack", "travel5", 600, 4]]],
  ["wooden-wonders", "Wooden Wonders", "#e8c08f", "wooden", 11, [
    ["Wooden Play Set", "wooden1", 720, 5], ["Wooden Shape Puzzle", "wooden5", 580, 2],
    ["Wooden Animal Set", "wooden2", 850, 3], ["Wooden Builder", "wooden3", 690, 6],
    ["Wooden Classic Toy", "wooden4", 620, 0]]],
  ["soft-toys", "Soft Toys", "#c9a7eb", "Woolen", 16, [1, 2, 3, 4, 5].map((n) =>
    [`Soft Toy ${n}`, `soft${n}`, 400 + n * 60, n])],
  ["musical-toys", "Musical Toys", "#a5d6a7", "Plastic", 21, [1, 2, 3, 4, 5].map((n) =>
    [`Musical Toy ${n}`, `musical${n}`, 500 + n * 70, n])],
  ["Avengers", "Dolls & Figures", "#ffd166", "Plastic", 26, [
    ["Princess Doll", "doll1", 850, 5], ["Little Baby Doll", "doll2", 720, 4],
    ["Superhero Figure", "doll3", 680, 6], ["Classic Doll", "doll4", 750, 0],
    ["Fairy Doll", "doll5", 790, 2]]],
];

const toys = groups.flatMap(([category, label, , material, firstId, items]) =>
  items.map(([name, image, price, stock], i) => ({
    id: firstId + i, name, price, material, category, stock,
    image: `/categoryToys/${image}.jpg`,
    description: `${name} from our ${label} range.`,
    rating: 4 + (i % 2), addedOn: `2026-05-${10 + i}`,
    available: stock > 0, favorite: false,
  })));

const categories = groups.map(([category, name, color, , , items], i) => ({
  id: i + 1, name, color, category, image: `/categoryToys/${items[0][1]}.jpg`,
}));

await connectDB();
for (const [name, docs] of Object.entries({ toys, categories })) {
  const c = mongoose.connection.db.collection(name);
  if (await c.countDocuments()) console.log(`${name}: already has data, skipped`);
  else console.log(`${name}: inserted ${(await c.insertMany(docs)).insertedCount}`);
}
await mongoose.disconnect();
