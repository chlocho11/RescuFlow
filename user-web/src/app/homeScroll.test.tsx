// Tests for home Scroll.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreHomeScroll } from "./homeScroll";
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});
it("waits for delayed Home content then restores and stops", () => {
  let height = 100;
  let y = 0;
  const write = vi.fn((value: number) => {
    y = Math.min(value, height);
  });
  const stop = restoreHomeScroll(650, { read: () => y, write });
  expect(y).toBe(100);
  height = 1000;
  vi.advanceTimersByTime(32);
  expect(y).toBe(650);
  const calls = write.mock.calls.length;
  vi.advanceTimersByTime(6000);
  expect(write).toHaveBeenCalledTimes(calls);
  stop();
});
it("cancels delayed restoration on user interaction and cleanup", () => {
  const write = vi.fn();
  const stop = restoreHomeScroll(650, { read: () => 0, write });
  window.dispatchEvent(new Event("wheel"));
  const calls = write.mock.calls.length;
  vi.advanceTimersByTime(6000);
  expect(write).toHaveBeenCalledTimes(calls);
  stop();
  const cleanup = restoreHomeScroll(400, { read: () => 0, write });
  cleanup();
  const cleanCalls = write.mock.calls.length;
  vi.advanceTimersByTime(6000);
  expect(write).toHaveBeenCalledTimes(cleanCalls);
});

it("carries the source entry through app Back without mixing fresh Home navigation", async () => {
  const { render, screen, fireEvent, cleanup } =
    await import("@testing-library/react");
  const { MemoryRouter, Routes, Route, Link, useLocation } =
    await import("react-router");
  const { useHomeScroll } = await import("./homeScroll");
  const { navigationOrigin, appBackState } = await import("./navigation");
  let y = 0;
  let limit = 1000;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(window, "scrollTo").mockImplementation((options) => {
    y = Math.min((options as ScrollToOptions).top ?? 0, limit);
  });
  // Handles Shell for this feature.
  function Shell() {
    useHomeScroll("citizen", "owner");
    const location = useLocation();
    return (
      <Routes>
        <Route
          path="/"
          element={
            <Link to="/profile" state={navigationOrigin(location)}>
              Open profile
            </Link>
          }
        />
        <Route
          path="/profile"
          element={
            <>
              <Link to="/" state={appBackState(location.state)}>
                App Back
              </Link>
              <Link to="/">Fresh Home</Link>
            </>
          }
        />
      </Routes>
    );
  }
  render(
    <MemoryRouter>
      <Shell />
    </MemoryRouter>,
  );
  y = 650;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Open profile"));
  expect(y).toBe(0);
  limit = 100;
  fireEvent.click(screen.getByText("App Back"));
  expect(y).toBe(100);
  limit = 1000;
  const { act } = await import("react");
  act(() => vi.advanceTimersByTime(32));
  expect(y).toBe(650);
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Open profile"));
  fireEvent.click(screen.getByText("Fresh Home"));
  expect(y).toBe(0);
  cleanup();
  vi.restoreAllMocks();
});

it("restores browser Back per entry and clears positions when identity changes", async () => {
  const { render, screen, fireEvent, cleanup } =
    await import("@testing-library/react");
  const { MemoryRouter, Routes, Route, Link, useNavigate } =
    await import("react-router");
  const { useHomeScroll } = await import("./homeScroll");
  let y = 0;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(window, "scrollTo").mockImplementation((options) => {
    y = (options as ScrollToOptions).top ?? 0;
  });
  function Shell({ scope }: { scope: string }) {
    useHomeScroll("citizen", scope);
    const navigate = useNavigate();
    return (
      <>
        <button onClick={() => navigate(-1)}>Browser Back</button>
        <Routes>
          <Route path="/" element={<Link to="/profile">Profile</Link>} />
          <Route path="/profile" element={<Link to="/">New Home entry</Link>} />
        </Routes>
      </>
    );
  }
  const view = render(
    <MemoryRouter>
      <Shell scope="citizen:first" />
    </MemoryRouter>,
  );
  y = 650;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Profile"));
  fireEvent.click(screen.getByText("New Home entry"));
  expect(y).toBe(0);
  y = 240;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Profile"));
  fireEvent.click(screen.getByText("Browser Back"));
  expect(y).toBe(240);
  fireEvent.click(screen.getByText("Browser Back"));
  fireEvent.click(screen.getByText("Browser Back"));
  expect(y).toBe(650);
  fireEvent.click(screen.getByText("Profile"));
  view.rerender(
    <MemoryRouter>
      <Shell scope="citizen:second" />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByText("Browser Back"));
  expect(y).toBe(0);
  cleanup();
  vi.restoreAllMocks();
});

it("restores after data takes longer than five seconds", () => {
  let y = 0;
  let height = 50;
  const stop = restoreHomeScroll(700, {
    read: () => y,
    write: (value) => {
      y = Math.min(height, value);
    },
  });
  vi.advanceTimersByTime(16000);
  expect(y).toBe(50);
  height = 1000;
  vi.advanceTimersByTime(32);
  expect(y).toBe(700);
  stop();
});

it("keeps the entry across shell unmount and uses the actual MobilePage Back link", async () => {
  const { render, screen, fireEvent, cleanup } =
    await import("@testing-library/react");
  const { MemoryRouter, Routes, Route, Link, useLocation } =
    await import("react-router");
  const { useHomeScroll } = await import("./homeScroll");
  const { MobilePage } = await import("./layouts/MobilePage");
  const { navigationOrigin } = await import("./navigation");
  let y = 0;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(window, "scrollTo").mockImplementation((options) => {
    y = (options as ScrollToOptions).top ?? 0;
  });
  // Handles Home for this feature.
  function Home() {
    useHomeScroll("citizen", "remount-test");
    const location = useLocation();
    return (
      <Link to="/profile" state={navigationOrigin(location)}>
        Profile outside shell
      </Link>
    );
  }
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/profile"
          element={<MobilePage title="Profile">Profile</MobilePage>}
        />
      </Routes>
    </MemoryRouter>,
  );
  y = 700;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Profile outside shell"));
  y = 0;
  fireEvent.click(screen.getByRole("link", { name: "Back to Home" }));
  expect(y).toBe(700);
  cleanup();
  vi.restoreAllMocks();
});

it("uses a returned Home entry own scroll on later browser Back instead of its old app-return marker", async () => {
  const { render, screen, fireEvent, cleanup } =
    await import("@testing-library/react");
  const { MemoryRouter, Routes, Route, Link, useLocation, useNavigate } =
    await import("react-router");
  const { useHomeScroll } = await import("./homeScroll");
  const { MobilePage } = await import("./layouts/MobilePage");
  const { navigationOrigin } = await import("./navigation");
  let y = 0;
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => y);
  vi.spyOn(window, "scrollTo").mockImplementation((options) => {
    y = (options as ScrollToOptions).top ?? 0;
  });
  function Shell() {
    useHomeScroll("citizen", "marker-pop-test");
    const location = useLocation();
    const navigate = useNavigate();
    return (
      <>
        <button onClick={() => navigate(-1)}>Browser Back</button>
        <Routes>
          <Route
            path="/"
            element={
              <Link to="/profile" state={navigationOrigin(location)}>
                Profile
              </Link>
            }
          />
          <Route
            path="/profile"
            element={<MobilePage title="Profile">Profile details</MobilePage>}
          />
        </Routes>
      </>
    );
  }
  render(
    <MemoryRouter>
      <Shell />
    </MemoryRouter>,
  );
  y = 650;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Profile"));
  fireEvent.click(screen.getByRole("link", { name: "Back to Home" }));
  expect(y).toBe(650);
  y = 240;
  fireEvent.scroll(window);
  fireEvent.click(screen.getByText("Profile"));
  fireEvent.click(screen.getByText("Browser Back"));
  expect(y).toBe(240);
  cleanup();
  vi.restoreAllMocks();
});
