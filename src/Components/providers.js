"use client";

import { Provider } from "react-redux";
import { store } from "../redux/store";
import { ConfirmModalHost } from "./ConfirmModal";

// Defensive patch against Google Translate / browser extensions modifying DOM text nodes
// which causes React reconciliation to crash with NotFoundError on insertBefore / removeChild.
if (typeof window !== "undefined" && typeof Node !== "undefined" && Node.prototype) {
  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("Google Translate / DOM mismatch intercepted (insertBefore):", newNode, referenceNode);
      }
      return this.appendChild(newNode);
    }
    return originalInsertBefore.apply(this, arguments);
  };

  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child && child.parentNode !== this) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("Google Translate / DOM mismatch intercepted (removeChild):", child);
      }
      return child;
    }
    return originalRemoveChild.apply(this, arguments);
  };
}

export default function Providers({ children }) {
  return (
    <Provider store={store}>
      {children}
      <ConfirmModalHost />
    </Provider>
  );
}
