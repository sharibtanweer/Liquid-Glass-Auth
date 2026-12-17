(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const auth = $("#auth");
  const loginView = $(".login-view");
  const signupView = $(".signup-view");
  const loginForm = $("#login-form");
  const signupForm = $("#signup-form");
  const dialog = $("#dialog");
  const config = window.LIQUID_AUTH || {};
  let mode = "login";
  let currentStep = 1;
  let noticeTimer;
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  function showStatus(id, message = "", error = false) {
    const target = $("#" + id);
    target.textContent = message;
    target.classList.toggle("error", error);
  }
  function notify(message) {
    const notice = $("#notice");
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 4500);
  }
  function setMode(nextMode) {
    if (mode === nextMode) return;
    const next = nextMode === "signup" ? signupView : loginView;
    const old = nextMode === "signup" ? loginView : signupView;
    if (old.contains(document.activeElement)) document.activeElement.blur();
    old.inert = true;
    old.setAttribute("aria-hidden", "true");
    next.inert = false;
    next.removeAttribute("aria-hidden");
    $(".login-story").setAttribute("aria-hidden", String(nextMode !== "login"));
    $(".register-story").setAttribute("aria-hidden", String(nextMode !== "signup"));
    mode = nextMode;
    auth.classList.add("has-switched");
    auth.dataset.mode = nextMode;
    document.title = nextMode === "signup" ? "Liquid — Create account" : "Liquid — Welcome";
    showStatus("login-status");
    showStatus("signup-status");
    if (nextMode === "login") {
      signupForm.reset();
      setStep(1);
      resetPasswords(signupForm);
    }
    window.setTimeout(() => {
      if (mode === nextMode) {
        const heading = nextMode === "signup" ? $("#signup-title") : $("#login-title");
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 25 : 770);
  }
  function resetPasswords(form) {
    $$("[data-password]", form).forEach(button => {
      $("#" + button.dataset.password).type = "password";
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", "Show password");
    });
    $("#password-hint").classList.remove("valid");
    $("#password-hint").textContent = "Use 12–64 characters, including upper and lowercase letters, a number and a symbol.";
  }
  function setStep(step) {
    currentStep = step;
    auth.dataset.step = String(step);
    $$(".signup-step").forEach(page => {
      const enabled = Number(page.dataset.page) === step;
      page.hidden = !enabled;
      $$("input, select", page).forEach(input => { input.disabled = !enabled; });
    });
    $$("[data-indicator]").forEach(tile => {
      const active = Number(tile.dataset.indicator) === step;
      tile.classList.toggle("current", active);
      if (active) tile.setAttribute("aria-current", "step");
      else tile.removeAttribute("aria-current");
    });
  }
  function loading(button, enabled) {
    button.disabled = enabled;
    button.classList.toggle("loading", enabled);
    button.setAttribute("aria-busy", String(enabled));
    const label = $(".button-label", button);
    if (!label) return;
    if (enabled) {
      button.dataset.label = label.textContent;
      label.textContent = "Please wait";
    } else { label.textContent = button.dataset.label || label.textContent; }
  }
  function passwordValid(value) {
    return value.length >= 12 && value.length <= 64 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value) && /[^a-zA-Z0-9\s]/.test(value);
  }
  async function send(url, data) {
    if (!url) { await delay(900); return { demo: true }; }
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(data)
    });
    let result = {};
    try { result = await response.json(); } catch (_) { /* handled below */ }
    if (!response.ok || result.success !== true) throw new Error(result.message || "Unable to continue. Please try again.");
    return result;
  }

  $$("[data-switch]").forEach(button => button.addEventListener("click", () => setMode(button.dataset.switch)));
  $$("[data-password]").forEach(button => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const input = $("#" + button.dataset.password);
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      button.setAttribute("aria-pressed", String(visible));
      button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
      input.focus({ preventScroll: true });
    });
  });
  $("#signup-password").addEventListener("input", event => {
    const valid = passwordValid(event.target.value);
    const hint = $("#password-hint");
    hint.classList.toggle("valid", valid);
    hint.textContent = valid ? "✓ Your password meets all requirements." : "Use 12–64 characters, including upper and lowercase letters, a number and a symbol.";
    event.target.setCustomValidity("");
  });
  $("#phone").addEventListener("input", event => event.target.setCustomValidity(""));

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    showStatus("login-status");
    const button = $(".primary", loginForm);
    if (button.disabled) return;
    loading(button, true);
    const data = {
      identifier: $("#login-id").value.trim(),
      password: $("#login-password").value,
      remember: $("[name=remember]").checked
    };
    try {
      const result = await send(config.loginUrl, data);
      if (mode !== "login") return;
      if (result.demo) showStatus("login-status", "Demo complete. Connect your authentication API in config.js to sign in.");
      else if (config.successUrl) location.assign(config.successUrl);
      else showStatus("login-status", result.message || "You're signed in.");
    } catch (error) {
      if (mode === "login") showStatus("login-status", error.message || "Please try again.", true);
    } finally {
      data.password = "";
      $("#login-password").value = "";
      resetPasswords(loginForm);
      loading(button, false);
    }
  });

  signupForm.addEventListener("submit", async event => {
    event.preventDefault();
    showStatus("signup-status");
    if (currentStep === 1) {
      const phone = $("#phone");
      const digits = phone.value.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        phone.setCustomValidity("Enter a valid phone number with 7–15 digits.");
        phone.reportValidity();
        return;
      }
      const password = $("#signup-password");
      if (!passwordValid(password.value)) {
        password.setCustomValidity("Enter 12–64 characters with uppercase, lowercase, a number and a symbol.");
        password.reportValidity();
        return;
      }
      const button = $('[data-page="1"] .primary');
      loading(button, true);
      await delay(650);
      loading(button, false);
      if (mode === "signup" && currentStep === 1) {
        setStep(2);
        $("#signup-email").focus({ preventScroll: true });
      }
      return;
    }
    if (currentStep !== 2) return;
    const button = $('[data-page="2"] .primary');
    if (button.disabled) return;
    loading(button, true);
    const data = {
      phone: $("#country").value + $("#phone").value.replace(/\D/g, ""),
      fullName: $("#full-name").value.trim(),
      username: $("#username").value.trim(),
      password: $("#signup-password").value,
      email: $("#signup-email").value.trim()
    };
    try {
      const result = await send(config.signupUrl, data);
      if (mode !== "signup") return;
      $("#finish-message").textContent = result.demo
        ? "The registration preview is complete. No real account was created. Connect your signup API to enable registration."
        : (result.message || "Your account has been created successfully.");
      signupForm.reset();
      setStep(3);
      resetPasswords(signupForm);
    } catch (error) {
      if (mode === "signup") showStatus("signup-status", error.message || "Unable to register. Please try again.", true);
    } finally {
      data.password = "";
      loading(button, false);
    }
  });
  $("#back-step").addEventListener("click", () => { showStatus("signup-status"); setStep(1); $("#phone").focus({ preventScroll: true }); });
  $$("[data-google]").forEach(button => button.addEventListener("click", () => {
    if (config.googleUrl) location.assign(config.googleUrl);
    else notify("Google login is a demo control. Configure your server's Google OAuth URL in config.js.");
  }));

  function openDialog(kind) {
    const title = $("#dialog-title");
    const content = $("#dialog-content");
    content.replaceChildren();
    if (kind === "reset") {
      title.textContent = "Reset your password";
      content.innerHTML = '<p>Enter the email address associated with your account.</p><form id="reset-form"><label class="field" for="reset-email">Email address<input id="reset-email" type="email" name="email" placeholder="name@example.com" required autocomplete="email"></label><button type="submit" class="primary"><span class="button-label">Send reset link</span><span class="spinner" aria-hidden="true"></span></button><p id="reset-status" class="form-status" role="status"></p></form>';
      $("#reset-form").addEventListener("submit", async event => {
        event.preventDefault();
        const button = $("#reset-form .primary");
        const status = $("#reset-status");
        loading(button, true);
        try {
          const result = await send(config.resetUrl, { email: $("#reset-email").value.trim() });
          status.textContent = result.demo ? "Demo only. No reset email was sent." : "If that account exists, a reset link will be sent.";
        } catch (error) {
          status.textContent = error.message || "Please try again.";
        } finally { loading(button, false); }
      });
    } else {
      title.textContent = kind === "privacy" ? "Privacy policy" : "Terms of service";
      const text = document.createElement("p");
      text.textContent = kind === "privacy"
        ? "This standalone demonstration does not store or transmit account credentials unless an authentication endpoint is configured. Replace this notice with your application's approved privacy policy before deployment."
        : "This is a front-end authentication template, not a live account service. Replace this text with your application's approved terms before deployment.";
      content.append(text);
    }
    dialog.showModal();
  }
  $$("[data-dialog]").forEach(button => button.addEventListener("click", () => openDialog(button.dataset.dialog)));
  $(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

  // Small pointer-responsive specular highlight, without moving the page itself.
  const story = $("#story");
  if (matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    story.addEventListener("pointermove", event => {
      const rect = story.getBoundingClientRect();
      story.style.setProperty("--shine-x", (event.clientX - rect.left) / rect.width * 100 + "%");
      story.style.setProperty("--shine-y", (event.clientY - rect.top) / rect.height * 100 + "%");
    });
    story.addEventListener("pointerleave", () => {
      story.style.removeProperty("--shine-x");
      story.style.removeProperty("--shine-y");
    });
  }
  setStep(1);
})();
