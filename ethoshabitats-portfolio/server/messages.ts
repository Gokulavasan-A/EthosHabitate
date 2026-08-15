import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

const DATA_DIR = path.resolve("server/data");
const DATA_FILE = path.join(DATA_DIR, "messages.json");
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function ensureDataFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
  }
}

export async function readMessages(): Promise<ContactMessage[]> {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const messages = JSON.parse(raw) as ContactMessage[];
  return Array.isArray(messages) ? messages : [];
}

async function writeMessages(messages: ContactMessage[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(messages, null, 2));
}

export async function createMessage(input: {
  name: string;
  email: string;
  message: string;
}): Promise<ContactMessage> {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (!name) throw new Error("Name is required");
  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new Error("A valid email is required");
  }
  if (!message) throw new Error("Message is required");
  if (name.length > 200 || email.length > 200 || message.length > 5000) {
    throw new Error("Submission is too long");
  }

  const messages = await readMessages();
  const entry: ContactMessage = {
    _id: crypto.randomUUID(),
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
  };

  messages.unshift(entry);
  await writeMessages(messages);
  return entry;
}
