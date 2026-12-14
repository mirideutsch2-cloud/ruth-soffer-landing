// Admin sign-in, step 1 (Vercel function): send the editor to GitHub to approve access.
// Needs GITHUB_CLIENT_ID in the Vercel project's environment variables (see ADMIN.md).
const crypto = require("crypto");

module.exports = (req, res) => {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id) { res.statusCode = 500; return res.end("GITHUB_CLIENT_ID is not set"); }
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const state = crypto.randomBytes(16).toString("hex");
  const redirect = `https://${host}/api/callback`;
  res.setHeader("Set-Cookie", `decap_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  res.statusCode = 302;
  res.setHeader("Location", "https://github.com/login/oauth/authorize?" + new URLSearchParams({
    client_id: id, redirect_uri: redirect, scope: "repo", state
  }));
  res.end();
};
