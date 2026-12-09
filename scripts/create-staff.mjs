import { betterAuth } from "better-auth";
import { getServerServices, STAFF_ROLES } from "../src/server/auth.mjs";

const [email, name, role = "sales"] = process.argv.slice(2);
const password = process.env.CRM_NEW_STAFF_PASSWORD;
if (!email || !name || !password || password.length < 12 || !STAFF_ROLES.includes(role)) {
  console.error(
    "Usage: npm run db:create-staff -- <email> <name> [admin|subadmin|manager|sales]  (default: sales)\n" +
    "Set CRM_NEW_STAFF_PASSWORD (at least 12 characters) first.",
  );
  process.exit(1);
}

let pool;
try {
  const services = getServerServices();
  pool = services.pool;
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Invalid email address.");
  }
  const provisioningAuth = betterAuth({
    ...services.auth.options,
    emailAndPassword: { ...services.auth.options.emailAndPassword, disableSignUp: false },
  });
  const { user } = await provisioningAuth.api.signUpEmail({
    body: { email: normalizedEmail, name: name.trim(), password },
  });
  // The role field is not accepted from sign-up input, so set it directly.
  await pool.query("UPDATE propdesk_user SET role = $1 WHERE id = $2", [role, user.id]);
  console.log(`Staff account created with the ${role} role.`);
} catch (error) {
  console.error("Staff account setup failed.", error.code ?? error.name);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
