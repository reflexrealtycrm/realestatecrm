import { MIN_PASSWORD_LENGTH, STAFF_ROLES, createStaffAccount, getServerServices } from "../src/server/auth.mjs";

const [email, name, role = "sales"] = process.argv.slice(2);
const password = process.env.CRM_NEW_STAFF_PASSWORD;
if (!email || !name || !password || password.length < MIN_PASSWORD_LENGTH || !STAFF_ROLES.includes(role)) {
  console.error(
    "Usage: npm run db:create-staff -- <email> <name> [admin|subadmin|manager|sales]  (default: sales)\n" +
    `Set CRM_NEW_STAFF_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) first.`,
  );
  process.exit(1);
}

try {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Invalid email address.");
  await createStaffAccount({ email, name, password, role });
  console.log(`Staff account created with the ${role} role.`);
} catch (error) {
  console.error("Staff account setup failed.", error.message === "EMAIL_TAKEN" ? "That email already has an account." : (error.code ?? error.name));
  process.exitCode = 1;
} finally {
  await getServerServices().pool.end();
}
