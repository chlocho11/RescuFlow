import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach,describe,expect,it } from "vitest";
import { service } from "../app/context";
import AdminApp from "../../../admin-web/src/app/AdminApp";







describe("Admin scenario operations", () => {
  beforeEach(() => service.reset());
  it("reviews the Citizen record and publishes an available mission", async () => {
    await service.execute({
      type: "submit",
      description: "Four people need evacuation",
      people: 4,
      area: "USJ 6, Subang Jaya",
      vulnerabilities: [],
      location: { lat: 3.048, lng: 101.587 },
    });
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AdminApp />
      </MemoryRouter>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enter development workspace" }),
    );
    await userEvent.click(screen.getByRole("link", { name: "SOS Requests" }));
    await userEvent.type(screen.getByLabelText("Search requests"), "RF-1024");
    await userEvent.click(screen.getByRole("link", { name: "Review" }));
    expect(screen.getByText("Four people need evacuation")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Approve request" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirm approval" }),
    );
    expect(
      service.getSnapshot().requests.find((r) => r.id === "RF-1024")?.status,
    ).toBe("Approved");
  });
  it("shows three distinct source timestamps and a diagnostic error", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <AdminApp />
      </MemoryRouter>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enter development workspace" }),
    );
    await userEvent.click(screen.getByRole("link", { name: "Data Sources" }));
    expect(
      screen.getByRole("columnheader", { name: "Last checked" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Last successful sync" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Latest source data" }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("link", { name: "JPS-style sample" }),
    );
    expect(
      screen.getByText(/Expected station table was not found/, {
        selector: "p",
      }),
    ).toBeInTheDocument();
  });
});
