/**
 * Seed the InsForge `users` table with hashed passwords.
 * Run once: node server/seed-db-users.js
 */
import bcrypt from "bcryptjs";
import { createClient } from "@insforge/sdk";

const insforge = createClient({
  baseUrl: "https://q3bnw3vt.us-east.insforge.app",
  anonKey: "ik_034d5f92462c0a208028b0f807ec9b0d",
});

const USERS = [
  { id:"u1", username:"admin",    password:"admin123",    display_name:"Administrator", role:"admin"   },
  { id:"u2", username:"manager",  password:"manager123",  display_name:"Manager",       role:"manager" },
  { id:"u3", username:"bookends", password:"bookends123", display_name:"Bookends",      role:"viewer"  },
];

for (const u of USERS) {
  const hash = bcrypt.hashSync(u.password, 10);
  const { error } = await insforge.database.from("users").upsert({
    id: u.id, username: u.username, password_hash: hash,
    display_name: u.display_name, role: u.role,
  });
  if (error) console.log(`⚠  ${u.username}: ${error.message}`);
  else       console.log(`✓  ${u.role}: ${u.username}`);
}
console.log("\nDone.");
