import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@prisma/client";

const options = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

// The caller must hold the User row lock inside this transaction.
export async function replacePassword(tx: Prisma.TransactionClient, userId: string, passwordHash: string) {
  await tx.user.update({ where: { id: userId }, data: { passwordHash } });
  await tx.session.deleteMany({ where: { userId } });
  await tx.passwordResetToken.deleteMany({ where: { userId } });
  await tx.recoveryEmail.deleteMany({ where: { userId, kind: "reset" } });
  await tx.recoveryEmail.upsert({
    where: { userId_kind: { userId, kind: "notification" } },
    create: { userId, kind: "notification" }, update: { nextAttemptAt: new Date(), attempts: 0 },
  });
}

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);

  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, hash: string) {
  const [algorithm, salt, stored, extra] = hash.split("$");

  if (
    algorithm !== "scrypt" ||
    !salt ||
    !stored ||
    extra ||
    !/^[a-f0-9]{32}$/.test(salt) ||
    !/^[a-f0-9]{128}$/.test(stored)
  )
    return false;
  const key = await derive(password, salt);

  return timingSafeEqual(key, Buffer.from(stored, "hex"));
}
