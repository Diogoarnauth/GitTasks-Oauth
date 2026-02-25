// app.js
const express = require("express");
const cookieParser = require("cookie-parser");
const crypto = require("crypto");
const { newEnforcer } = require("casbin");
const { getMilestones } = require("./services/github");
const { startGoogleLogin, handleGoogleCallback } = require("./auth/google");
const { createTask, getTaskLists } = require("./services/tasks");


const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cookieParser());


let enforcer;

async function initCasbin() {
  enforcer = await newEnforcer("./policies/model.conf", "./policies/policy.csv");
}

initCasbin();

// Casbin PEP Middleware
function authorize(obj, act) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const sub = req.user.role; // the role assigned in memory

    const allowed = await enforcer.enforce(sub, obj, act);

    if (!allowed) {
      return res.status(403).send("Forbidden: insufficient permissions");
    }

    next();
  };
}


// In-memory session store
app.locals.sessions = {};

// Attach user to req
app.use((req, res, next) => {
  const sid = req.cookies["sid"];
  if (sid && app.locals.sessions[sid]) {
    req.user = app.locals.sessions[sid];
  } else {
    req.user = null;
  }
   
  if (req.user) {
    //req.user.role = "premium";
    req.user.role = "regular";  
  }

  next();
});

// Middleware: requires login
function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).send("Please login first.");
  next();
}

//ROTAS

app.get("/debug/token", requireAuth, (req, res) => {
  res.send(req.user.tokens.access_token || "No access token");
});


app.post(
  "/tasks/create",
  requireAuth,
  authorize("tasks", "create"),
  async (req, res) => {
    res.send("Task created (dummy)");
  }
);

app.post(
  "/tasks/from-milestone",
  requireAuth,
  authorize("tasks", "create"),
  async (req, res) => {
    try {
      const { repo, milestone_title, listId } = req.body;
      const user = req.user;

      if (!repo || !milestone_title) {
        return res.status(400).send("Missing repo or milestone_title");
      }

      // Get all milestones to find the selected one
      const milestones = await getMilestones(repo);

      const selected = milestones.find(m => m.title === milestone_title);

      if (!selected) {
        return res.status(404).send("Milestone not found");
      }

      // Extract fields for the Google Task
      const title = selected.title;
      const notes = selected.description || "";
      const due = selected.due_on || null; // ISO date string


      let finalListId;

      const lists = await getTaskLists(user.tokens.access_token);

      if (user.role === "regular") {
        // look for list named "GitTasks"
        const fixed = lists.find(l => l.title === "GitTasks");

        if (!fixed) return res.status(400).send("List 'GitTasks' not found");

        finalListId = fixed.id;
      }

      if (user.role === "premium") {
        if (!listId) {
          return res.status(400).send("Premium users must provide listId");
        }
        finalListId = listId;
      }

      // free users would not reach here due to Casbin

      // Create task
      const newTask = await createTask(
        user.tokens.access_token,
        finalListId,
        title,
        notes,
        due
      );

      return res.send(`
        <h1>Task created successfully!</h1>
        <p>Title: ${newTask.title}</p>
        <p>Notes: ${newTask.notes}</p>
        <p>Due: ${newTask.due || "none"}</p>
        <a href="/">Back</a>
      `);

    } catch (err) {
      console.error(err);
      return res.status(500).send("Error creating task");
    }
  }
);


// Home page
app.get("/", (req, res) => {
  if (!req.user) {
    return res.send(`
      <h1>GitTasks</h1>
      <p>Not logged in</p>
      <a href="/auth/login">Login with Google</a>
    `);
  }

  res.send(`
    <h1>GitTasks</h1>
    <p>Hello ${req.user.name} (${req.user.email})</p>
    <p>Your role: <strong>${req.user.role}</strong></p>
    <a href="/milestones">View milestones</a><br>
    <a href="/logout">Logout</a>
  `);
});

// OAuth routes
app.get("/auth/login", startGoogleLogin);
app.get("/auth/callback", handleGoogleCallback);

// Logout
app.get("/logout", (req, res) => {
  const sid = req.cookies.sid;
  if (sid) {
    delete app.locals.sessions[sid];
    res.clearCookie("sid");
  }
  res.redirect("/");
});

// Protected route
app.get("/milestones", requireAuth, authorize("milestones", "read"), async (req, res) => {
  const repo = req.query.repo;

  if (!repo) {
    return res.send(`
      <h1>GitHub Milestones</h1>
      <p>Role: <strong>${req.user.role}</strong></p>

      <form method="GET" action="/milestones">
        <label>Repository (owner/repo):</label>
        <input name="repo" placeholder="ex: facebook/react" required />
        <button type="submit">Load milestones</button>
      </form>

      <a href="/">Back</a>
    `);
  }

  try {
    const milestones = await getMilestones(repo);

    let list = milestones.length === 0
      ? "<p>No milestones found.</p>"
      : `<ul>${milestones.map(m => `<li><strong>${m.title}</strong> — ${m.description || "No description"}</li>`).join("")}</ul>`;

    return res.send(`
      <h1>GitHub Milestones for ${repo}</h1>
      ${list}
      <br>
      <a href="/milestones">Choose another repo</a><br>
      <a href="/">Back</a>
    `);

  } catch (error) {
    console.error("GitHub error:", error);
    return res.status(500).send(`
      <h1>Error fetching milestones</h1>
      <p>${error.message}</p>
      <a href="/milestones">Try again</a>
    `);
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
