// Get users from localStorage
function getUsers() {
  const users = localStorage.getItem("users");
  return users ? JSON.parse(users) : [];
}

// Save users to localStorage
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

// Validate email format
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Handle Signup
function handleSignup(event) {
  event.preventDefault();

  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const firstNameInput = document.getElementById("firstName");
  const lastNameInput = document.getElementById("lastName");
  const messageBox = document.getElementById("message");

  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  const firstName = firstNameInput ? firstNameInput.value.trim() : "";
  const lastName = lastNameInput ? lastNameInput.value.trim() : "";

  // Clear previous message
  messageBox.textContent = "";

  if (!email || !password) {
    messageBox.textContent = "Please enter both email and password.";
    return;
  }

  if (!isValidEmail(email)) {
    messageBox.textContent = "Please enter a valid email address.";
    return;
  }

  if (password.length < 6) {
    messageBox.textContent = "Password must be at least 6 characters.";
    return;
  }

  let users = getUsers();

  const existingUser = users.find((user) => user.email === email);

  if (existingUser) {
    messageBox.textContent = "Account already exists.";

    return;
  }

  const newUser = {
    firstName,
    lastName,
    email,
    password, // ⚠ stored in plain text — demo only, not real auth
    created_at: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);

  messageBox.style.color = "green";
  messageBox.textContent = "Signup successful! Redirecting...";

  setTimeout(() => {
    window.location.href = "Login.html";
  }, 1500);
}

// Attach event safely
const signupForm = document.getElementById("signupForm");

if (signupForm) {
  signupForm.addEventListener("submit", handleSignup);
}

