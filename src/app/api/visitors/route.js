import { NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const VISITORS_FILE = path.join(DATA_DIR, "visitors.json");

// Simple in-process write queue so concurrent requests don't race on the JSON file.
let writeLock = Promise.resolve();

async function readCount() {
  try {
    const raw = await readFile(VISITORS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed?.count === "number" && parsed.count >= 0
      ? parsed.count
      : 0;
  } catch {
    return 0;
  }
}

async function writeCount(count) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(VISITORS_FILE, JSON.stringify({ count }, null, 2) + "\n", "utf8");
}

export async function GET() {
  const count = await readCount();
  return NextResponse.json({ count });
}

export async function POST() {
  let nextCount = 0;

  writeLock = writeLock.then(async () => {
    const current = await readCount();
    nextCount = current + 1;
    await writeCount(nextCount);
  });

  await writeLock;
  return NextResponse.json({ count: nextCount });
}
