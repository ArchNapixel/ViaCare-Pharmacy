import argon2 from "argon2";
import { eq } from "drizzle-orm";
import { db, pool } from "./index.js";
import { pharmacySettings, users } from "./schema.js";

async function seed() {
  console.log("Seeding ViaCare Pharmacy database...");

  // 1. Default Pharmacy Settings
  await db
    .insert(pharmacySettings)
    .values({
      id: 1,
      storeName: "ViaCare Pharmacy",
      branchName: "Main Branch",
      address: "123 Rizal Avenue, Manila, Philippines",
      tin: "000-000-000-000",
      birPermitNo: "FP-2026-00001",
      receiptPrefix: "VC",
      vatRate: "0.1200",
      scPwdDiscountRate: "0.2000",
      expiryCriticalDays: 30,
      expiryWarningDays: 90,
    })
    .onConflictDoNothing();

  // 2. Default Staff Accounts (idempotent by email)
  const defaultStaff = [
    {
      name: "ViaCare Admin",
      username: "admin",
      email: "admin@viacare.ph",
      password: "admin123",
      pin: "1234",
      role: "admin" as const,
      syncPassword: true,
    },
    {
      name: "Lead Pharmacist",
      username: "pharmacist",
      email: "pharmacist@viacare.ph",
      password: "PharmacistPassword123!",
      pin: "2345",
      role: "pharmacist" as const,
      syncPassword: false,
    },
    {
      name: "Counter Cashier",
      username: "cashier",
      email: "cashier@viacare.ph",
      password: "CashierPassword123!",
      pin: "3456",
      role: "cashier" as const,
      syncPassword: false,
    },
  ];

  for (const staff of defaultStaff) {
    const [existing] = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.email, staff.email))
      .limit(1);

    if (!existing) {
      const passwordHash = await argon2.hash(staff.password);
      const pinHash = await argon2.hash(staff.pin);
      await db.insert(users).values({
        name: staff.name,
        username: staff.username,
        email: staff.email,
        passwordHash,
        pinHash,
        pinEnabled: true,
        role: staff.role,
        status: "active",
      });
      console.log(
        `  Created ${staff.role}: ${staff.username} / ${staff.email} (PIN: ${staff.pin})`
      );
    } else {
      const updates: Partial<typeof users.$inferInsert> = {};
      if (!existing.username) {
        updates.username = staff.username;
      }
      if (staff.syncPassword) {
        updates.passwordHash = await argon2.hash(staff.password);
        updates.username = staff.username;
      }
      if (Object.keys(updates).length > 0) {
        updates.updatedAt = new Date();
        await db.update(users).set(updates).where(eq(users.id, existing.id));
        console.log(
          `  Updated ${staff.role}: ${staff.username} (${staff.email})`
        );
      } else {
        console.log(`  Skipped existing ${staff.role}: ${staff.email}`);
      }
    }
  }

  console.log("Seed complete.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
