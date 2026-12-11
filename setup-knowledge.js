import fs from "node:fs";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.OPENAI_API_KEY) {
  throw new Error("أضف OPENAI_API_KEY إلى ملف .env أولاً.");
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// 1) ارفع الملف إلى Files API
const uploadedFile = await openai.files.create({
  file: fs.createReadStream("./knowledge/office-info.txt"),
  purpose: "assistants"
});

// 2) أنشئ Vector Store
const store = await openai.vectorStores.create({
  name: "Dar Al Adl - Saudi Legal Knowledge"
});

// 3) اربط الملف بقاعدة المعرفة
await openai.vectorStores.files.create(store.id, {
  file_id: uploadedFile.id
});

// 4) انتظر حتى تنتهي الفهرسة
const deadline = Date.now() + 60_000;
let indexed = false;

while (Date.now() < deadline) {
  const listing = await openai.vectorStores.files.list(store.id);
  const item = listing.data.find((file) => file.id === uploadedFile.id);

  if (item?.status === "completed") {
    indexed = true;
    break;
  }
  if (item?.status === "failed" || item?.status === "cancelled") {
    throw new Error(`فشلت فهرسة الملف: ${item.status}`);
  }

  await new Promise((resolve) => setTimeout(resolve, 1500));
}

if (!indexed) {
  throw new Error("انتهت مهلة انتظار فهرسة الملف. تحقق من حالة الملف في لوحة OpenAI.");
}

console.log("\\nتم إنشاء قاعدة المعرفة وفهرسة الملف بنجاح.");
console.log("انسخ السطر التالي إلى ملف .env:");
console.log(`VECTOR_STORE_ID=${store.id}`);
