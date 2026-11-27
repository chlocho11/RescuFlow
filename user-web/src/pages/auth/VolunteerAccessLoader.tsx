import { useEffect, useState } from "react";

export function VolunteerAccessLoader() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return visible ? <section className="access-page volunteer-access-loader" role="status">
    <span className="role-art role-art-volunteer" aria-hidden="true" />
    <strong>Checking your Volunteer access…</strong>
  </section> : null;
}
