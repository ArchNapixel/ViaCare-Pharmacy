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
      email: "admin@viacare.ph",
      password: "AdminPassword123!",
      pin: "1234",
      role: "admin" as const,
    },
    {
      name: "Lead Pharmacist",
      email: "pharmacist@viacare.ph",
      password: "PharmacistPassword123!",
      pin: "2345",
      role: "pharmacist" as const,
    },
    {
      name: "Counter Cashier",
      email: "cashier@viacare.ph",
      password: "CashierPassword123!",
      pin: "3456",
      role: "cashier" as const,
    },
  ];

  for (const staff of defaultStaff) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, staff.email))
      .limit(1);

    if (existing.length === 0) {
      const passwordHash = await argon2.hash(staff.password);
      const pinHash = await argon2.hash(staff.pin);
      await db.insert(users).values({
        name: staff.name,
        email: staff.email,
        passwordHash,
        pinHash,
        pinEnabled: true,
        role: staff.role,
        status: "active",
      });
      console.log(`  Created ${staff.role}: ${staff.email} (PIN: ${staff.pin})`);
    } else {
      console.log(`  Skipped existing ${staff.role}: ${staff.email}`);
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
