// services/github.js

const axios = require("axios");

/**
 * Fetch milestones of a repo from GitHub API.
 * @param {string} repoFullName - e.g., "facebook/react"
 */
async function getMilestones(repoFullName) {
  const [owner, repo] = repoFullName.split("/");

  if (!owner || !repo) {
    throw new Error("Invalid repository name. Use format owner/repo");
  }

  const url = `https://api.github.com/repos/${owner}/${repo}/milestones`;

  const response = await axios.get(url, {
    headers: {
      "User-Agent": "SegInf-GitTasks-App", // GitHub requires a user-agent header
      "Accept": "application/vnd.github+json"
    }
  });

  return response.data;
}

module.exports = { getMilestones };
