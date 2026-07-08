/**
 * Seed InsForge auth with the three default ComplianceGuard users.
 * Run once: node server/seed-users.js
 */
import { createClient } from "@insforge/sdk";

const insforge = createClient({
  baseUrl: "https://q3bnw3vt.us-east.insforge.app",
  anonKey: "ik_034d5f92462c0a208028b0f807ec9b0d",
});

const USERS = [
  { email: "admin@complianceguard.app",    password: "admin123",    name: "Administrator", role: "admin"   },
  { email: "manager@complianceguard.app",  password: "manager123",  name: "Manager",       role: "manager" },
  { email: "bookends@complianceguard.app", password: "bookends123", name: "Bookends",      role: "viewer"  },
];

for (const u of USERS) {
  const { data, error } = await insforge.auth.signUp({
    email:    u.email,
    password: u.password,
    name:     u.name,
  });
  if (error) {
    console.log(`⚠  ${u.email}: ${error.message}`);
  } else {
    console.log(`✓  Created ${u.role}: ${u.email} (id: ${data?.user?.id})`);
  }
}

console.log("\nDone. Users may need email verification disabled in InsForge dashboard.");
console.log("Login credentials:");
USERS.forEach(u => console.log(`  ${u.role.padEnd(8)} ${u.email}  /  ${u.password}`));
