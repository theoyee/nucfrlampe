import "dotenv/config";

async function main() {
  // Import only after loading environment variables.
  const { ensureDatabaseSeeded } = await import("./bootstrap.ts");
  const { pool } = await import("./index.ts");

  try {
    console.log("Starting database seeding...");

    await ensureDatabaseSeeded();

    console.log("Database seeding completed successfully.");
  } catch (error) {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
