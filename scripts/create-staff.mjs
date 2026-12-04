import { betterAuth } from "better-auth";
import { getServerServices } from "../src/server/auth.mjs";

const [email, name] = process.argv.slice(2);
const password = process.env.CRM_NEW_STAFF_PASSWORD;
if (!email || !name || !password || password.length < 12) {
  console.error("Provide an email, display name and CRM_NEW_STAFF_PASSWORD (at least 12 characters).");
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
  await provisioningAuth.api.signUpEmail({
    body: { email: normalizedEmail, name: name.trim(), password },
  });
  console.log("Staff account created.");
} catch (error) {
  console.error("Staff account setup failed.", error.code ?? error.name);
  process.exitCode = 1;
} finally {
  await pool?.end();
}
