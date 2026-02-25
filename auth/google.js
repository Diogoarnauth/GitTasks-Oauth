// auth/google.js
// Google OpenID Connect Authentication Flow

const axios = require("axios");
const querystring = require("querystring");
const crypto = require("crypto");

const GOOGLE_AUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

// ENV values (put your client id/secret here)
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

const REDIRECT_URI = "http://localhost:3000/auth/callback";

// === STEP 1: Redirect user to Google ===
function startGoogleLogin(req, res) {
  const state = crypto.randomUUID();

  // Save state in memory to prevent CSRF
  req.app.locals.oauthState = state;

  const params = {
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile https://www.googleapis.com/auth/tasks",
    state: state,
    access_type: "offline",
    prompt: "consent"
  };

  const authUrl = `${GOOGLE_AUTH_BASE}?${querystring.stringify(params)}`;

  res.redirect(authUrl);
}

// === STEP 2: Google redirects back here ===
async function handleGoogleCallback(req, res) {
  const { code, state } = req.query;

  // Validate state
  if (state !== req.app.locals.oauthState) {
    return res.status(400).send("Invalid state");
  }

  try {
    // Exchange code for tokens
    const tokenRes = await axios.post(
      TOKEN_ENDPOINT,
      querystring.stringify({
        code: code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code",
      }),
      { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    );

    const tokens = tokenRes.data;

    // Get user info
    const userInfoRes = await axios.get(USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });

    const googleUser = userInfoRes.data;

    // Build session object
    const userSession = {
      userId: googleUser.sub,
      name: googleUser.name,
      email: googleUser.email,
      role: "free", // default role
      tokens: tokens
    };

    // Save session
    const sessionId = crypto.randomUUID();
    req.app.locals.sessions[sessionId] = userSession;

    res.cookie("sid", sessionId, {
      httpOnly: true,
      sameSite: "lax"
    });

    res.redirect("/");

  } catch (err) {
    console.error(err);
    res.status(500).send("Authentication failed");
  }
}

module.exports = {
  startGoogleLogin,
  handleGoogleCallback
};
