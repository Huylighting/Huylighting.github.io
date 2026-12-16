const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Đóng menu" : "Mở menu");
    toggle.textContent = isOpen ? "×" : "☰";
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Mở menu");
      toggle.textContent = "☰";
    });
  });
}


// Copy Minecraft server address
 document.querySelectorAll(".copy-button[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    const originalText = button.textContent;
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = "Đã copy!";
      button.setAttribute("aria-label", "Đã sao chép địa chỉ máy chủ");
    } catch (error) {
      button.textContent = "Không copy được";
    }
    window.setTimeout(() => {
      button.textContent = originalText;
      button.setAttribute("aria-label", "Sao chép địa chỉ máy chủ");
    }, 1800);
  });
});
