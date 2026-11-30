// Modal helper for <dialog> elements (settings, QR code).
// Older browsers (Safari < 15.4, e.g. iOS 12) have no <dialog>: show it with a
// class and our own backdrop instead, closing on Escape or a backdrop tap.
const nativeDialog = typeof HTMLDialogElement === "function" && typeof HTMLDialogElement.prototype.showModal === "function";

export const anyDialogOpen = () => !!document.querySelector("dialog[open]");

export function modal(dlg) {
  let backdrop = null;
  const isOpen = () => dlg.hasAttribute("open");
  function show() {
    if (nativeDialog) return dlg.showModal();
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "dialog-backdrop";
      backdrop.addEventListener("click", close);
      document.body.appendChild(backdrop);
    }
    backdrop.hidden = false;
    dlg.classList.add("fallback");
    dlg.setAttribute("open", "");
  }
  function close() {
    if (nativeDialog) return dlg.close();
    dlg.removeAttribute("open");
    if (backdrop) backdrop.hidden = true;
  }
  if (!nativeDialog) addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) close(); });
  return { show, close, isOpen };
}
