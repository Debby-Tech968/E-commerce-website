function getUsers() {
  const users = localStorage.getItem("users");
  return users ? JSON.parse(users) : [];
}

function handleLogin(event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const messageBox = document.getElementById("message");

  messageBox.textContent = "";

  if (!email || !password) {
    messageBox.textContent = "Please enter both email and password.";
    messageBox.style.color = "red";
    return;
  }

  const users = getUsers();

  const validUser = users.find(
    (user) => user.email === email && user.password === password,
  );

  if (validUser) {
    messageBox.style.color = "green";
    messageBox.textContent = "Login successful! Redirecting...";

    // Save logged-in user session
    localStorage.setItem("currentUser", JSON.stringify(validUser));

    setTimeout(() => {
      window.location.href = "cyber.html";
    }, 1500);
  } else {
    messageBox.style.color = "red";
    messageBox.textContent = "Invalid email or password.";
  }
}
