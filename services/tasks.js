// services/tasks.js

const axios = require("axios");

const TASKS_API = "https://tasks.googleapis.com/tasks/v1";

// Create a task in a specific list
async function createTask(accessToken, listId, title, notes, dueDate) {
  const url = `${TASKS_API}/lists/${listId}/tasks`;

  const body = {
    title: title,
    notes: notes || "",
    due: dueDate || null  // ISO date: YYYY-MM-DDT00:00:00.000Z
  };

  const response = await axios.post(url, body, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  return response.data;
}

// Get all task lists for this user
async function getTaskLists(accessToken) {
  const url = `${TASKS_API}/users/@me/lists`;
  const response = await axios.get(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });

  return response.data.items;
}

module.exports = {
  createTask,
  getTaskLists
};
