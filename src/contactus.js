const contactForm = document.getElementById("contactForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const messageInput = document.getElementById("message");
const messageBox = document.getElementById("messageBox");

contactForm.addEventListener("submit", function (e) {
  e.preventDefault(); // Stop page refresh

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const message = messageInput.value.trim();

  if (name === "" || email === "" || message === "") {
    messageBox.textContent = "Please fill in all fields.";
    messageBox.classList.remove("text-green-600");
    messageBox.classList.add("text-red-600");
    return;
  }

  // Success
  messageBox.textContent = "Message sent successfully!";
  messageBox.classList.remove("text-red-600");
  messageBox.classList.add("text-green-600");

  contactForm.reset();
});
