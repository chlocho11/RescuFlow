// UI component for Side Navigation.
import {
  BookOpen,
  ChevronRight,
  FileCheck,
  Info,
  LogIn,
  LogOut,
  Map,
  Phone,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
// Handles Side Navigation for this feature.
export function SideNavigation({
  volunteer,
  signedIn,
  onClose,
  onSignOut,
  openerRef,
}: {
  openerRef?: RefObject<HTMLElement | null>;
  volunteer: boolean;
  signedIn: boolean;
  onClose(): void;
  onSignOut(): void | Promise<void>;
}) {
  const location = useLocation();
  const prefix = volunteer ? "/volunteer" : "";
  const dialog = useRef<HTMLDialogElement>(null);
  const navigating = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  useEffect(() => {
    const opener =
      openerRef?.current ||
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      if (!navigating.current)
        requestAnimationFrame(() => {
          if (opener?.isConnected) opener.focus({ preventScroll: true });
        });
    };
  }, [openerRef]);
  const groups = [
    ...(signedIn
      ? [
          {
            title: "Account",
            items: [
              {
                to: volunteer ? "/volunteer/profile" : "/profile",
                label: "Profile information",
                icon: User,
              },
              ...(volunteer
                ? [
                    {
                      to: "/volunteer/application-status",
                      label: "Application & credentials",
                      icon: FileCheck,
                    },
                    { to: "/", label: "Public flood awareness", icon: Map },
                  ]
                : [
                    {
                      to: "/volunteer/login",
                      label: "Volunteer access",
                      icon: Users,
                    },
                  ]),
            ],
          },
        ]
      : []),
    {
      title: "Safety",
      items: [
        { to: `${prefix}/preparedness`, label: "Preparedness", icon: BookOpen },
      ],
    },
    {
      title: "Preferences",
      items: [
        {
          to: volunteer ? "/volunteer/settings" : "/settings",
          label: "Settings",
          icon: Settings,
        },
      ],
    },
    {
      title: "About",
      items: [{ to: `${prefix}/about`, label: "About RescuFlow", icon: Info }],
    },
  ];
  // Handles navigate for this feature.
  function navigate() {
    navigating.current = true;
    onClose();
  }
  // Handles sign Out for this feature.
  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      await onSignOut();
      onClose();
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="side-navigation"
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX >= box.right ||
          event.clientY < box.top ||
          event.clientY >= box.bottom
        )
          onClose();
      }}
    >
      <header className="side-navigation-header">
        <div>
          <h2>Menu</h2>
          <p>{volunteer ? "Volunteer" : signedIn ? "Citizen" : "Guest"}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close menu">
          <X size={24} />
        </button>
      </header>
      <nav aria-label={volunteer ? "Volunteer menu" : "Citizen menu"}>
        {groups.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    state={navigationOrigin(location)}
                    onClick={navigate}
                  >
                    <Icon size={21} aria-hidden="true" />
                    <span>{label}</span>
                    <ChevronRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <footer>
        <a href="tel:999">
          <Phone size={21} aria-hidden="true" />
          <span>Call 999</span>
        </a>
        {error && <p role="alert">Could not sign out. Please try again.</p>}
        {signedIn ? (
          <button
            type="button"
            className="side-navigation-signout"
            disabled={busy}
            onClick={() => {
              void signOut();
            }}
          >
            <LogOut size={21} aria-hidden="true" />
            {busy ? "Signing out…" : "Sign out"}
          </button>
        ) : (
          <Link
            to="/access"
            state={navigationOrigin(location)}
            onClick={navigate}
          >
            <LogIn size={21} aria-hidden="true" />
            <span>Sign in / Create account</span>
          </Link>
        )}
      </footer>
    </dialog>,
    document.body,
  );
}
