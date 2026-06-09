// Import dependencies.
const express = require("express");
const cors = require("cors");

// Create the Express application.
const app = express();
const PORT = process.env.PORT || 3000;

// In-memory user storage.
// This resets every time the server restarts because no database is used.
let users = [
  {
    id: 1,
    name: "Karman",
    email: "karman@example.com",
  },
  {
    id: 2,
    name: "sarteg",
    email: "sarteg@example.com",
  },
  {
    id: 3,
    name: "priya",
    email: "priya@example.com",
  },
];

let nextUserId = 4;

// Enable CORS so clients from other origins can call this API.
app.use(cors());

// Parse incoming JSON request bodies.
app.use(express.json());

// Log every incoming request with its HTTP method and path.
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Helper function to send consistent JSON error responses.
function sendError(res, statusCode, message) {
  return res.status(statusCode).json({ error: message });
}

// Helper function to validate user input.
function validateUserInput(body, requireAllFields = true) {
  const errors = [];
  const data = body && typeof body === "object" && !Array.isArray(body) ? body : {};

  if (requireAllFields || Object.prototype.hasOwnProperty.call(data, "name")) {
    if (typeof data.name !== "string" || data.name.trim() === "") {
      errors.push("name is required and must be a non-empty string");
    }
  }

  if (requireAllFields || Object.prototype.hasOwnProperty.call(data, "email")) {
    if (typeof data.email !== "string" || data.email.trim() === "") {
      errors.push("email is required and must be a non-empty string");
    }
  }

  return errors;
}

// Helper function to find a user by numeric ID.
function findUserById(id) {
  return users.find((user) => user.id === id);
}

// Health check endpoint.
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// GET /users - Return all users.
app.get("/users", (req, res) => {
  res.status(200).json(users);
});

// GET /users/:id - Return one user by ID.
app.get("/users/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "id must be a positive integer");
  }

  const user = findUserById(id);

  if (!user) {
    return sendError(res, 404, "User not found");
  }

  return res.status(200).json(user);
});

// POST /users - Create a new user.
app.post("/users", (req, res) => {
  const validationErrors = validateUserInput(req.body);

  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();

  const emailAlreadyExists = users.some((user) => user.email.toLowerCase() === email);

  if (emailAlreadyExists) {
    return sendError(res, 400, "email must be unique");
  }

  const newUser = {
    id: nextUserId,
    name,
    email,
  };

  nextUserId += 1;
  users.push(newUser);

  return res.status(201).json(newUser);
});

// PUT /users/:id - Update an existing user.
app.put("/users/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "id must be a positive integer");
  }

  const user = findUserById(id);

  if (!user) {
    return sendError(res, 404, "User not found");
  }

  const validationErrors = validateUserInput(req.body, false);

  if (validationErrors.length > 0) {
    return res.status(400).json({ errors: validationErrors });
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "email")) {
    const email = req.body.email.trim().toLowerCase();
    const emailAlreadyExists = users.some(
      (existingUser) => existingUser.id !== id && existingUser.email.toLowerCase() === email,
    );

    if (emailAlreadyExists) {
      return sendError(res, 400, "email must be unique");
    }

    user.email = email;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "name")) {
    user.name = req.body.name.trim();
  }

  return res.status(200).json(user);
});

// DELETE /users/:id - Delete a user by ID.
app.delete("/users/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return sendError(res, 400, "id must be a positive integer");
  }

  const userIndex = users.findIndex((user) => user.id === id);

  if (userIndex === -1) {
    return sendError(res, 404, "User not found");
  }

  users.splice(userIndex, 1);

  return res.status(204).send();
});

// Return JSON for unknown routes.
app.use((req, res) => {
  return sendError(res, 404, "Route not found");
});

// Global error handler for unexpected errors.
app.use((err, req, res, next) => {
  console.error(err);
  return sendError(res, 500, "Internal server error");
});

// Start the API server.
app.listen(PORT, () => {
  console.log(`API server is running on http://localhost:${PORT}`);
});
