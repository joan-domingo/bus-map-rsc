import { describe, expect, it, mock } from "bun:test";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Header } from "../Header";

describe("Header", () => {
  it("shows the generic title when no line is highlighted", () => {
    render(<Header showOnlyStarred={false} onToggleStarred={() => {}} />);

    expect(
      screen.getByRole("heading", {
        name: "QuanTriga.com",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Mapa interactiu amb parades i horaris actualitzats de/),
    ).toBeInTheDocument();
  });

  it("puts the highlighted line, uppercased, in the title and subtitle", () => {
    render(
      <Header
        showOnlyStarred={false}
        onToggleStarred={() => {}}
        highlightedLineName="n80"
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "QuanTriga.com | Bus N80 temps real",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Properes arribades i parades de la línia N80 de/),
    ).toBeInTheDocument();
  });

  it("links the brand home and Moventis in the subtitle to the Moventis page", () => {
    render(<Header showOnlyStarred={false} onToggleStarred={() => {}} />);

    expect(screen.getByRole("link", { name: "QuanTriga.com" })).toHaveAttribute(
      "href",
      "/",
    );

    const moventisLink = screen.getByRole("link", { name: "Moventis" });
    expect(moventisLink).toHaveAttribute(
      "href",
      "https://www.moventis.es/ca/temps-real",
    );
    expect(moventisLink).toHaveAttribute("target", "_blank");
    expect(moventisLink).toHaveAttribute("rel", "noreferrer");
  });

  it("links Moventis externally in the subtitle on line pages", () => {
    render(
      <Header
        showOnlyStarred={false}
        onToggleStarred={() => {}}
        highlightedLineName="n80"
      />,
    );

    const moventisLink = screen.getByRole("link", { name: "Moventis" });
    expect(moventisLink).toHaveAttribute(
      "href",
      "https://www.moventis.es/ca/temps-real",
    );
    expect(moventisLink).toHaveAttribute("target", "_blank");
    expect(moventisLink).toHaveAttribute("rel", "noreferrer");
  });

  it("offers an empty star and the 'show only starred' label when unfiltered", async () => {
    const onToggleStarred = mock();
    render(
      <Header showOnlyStarred={false} onToggleStarred={onToggleStarred} />,
    );

    const button = screen.getByRole("button", {
      name: "Mostrar només parades preferides",
    });
    expect(button).toHaveTextContent("☆");
    expect(button).toHaveAttribute("title", "Mostrar només parades preferides");

    await userEvent.click(button);
    expect(onToggleStarred).toHaveBeenCalledTimes(1);
  });

  it("offers a filled star and the 'show all' label when filtered", async () => {
    const onToggleStarred = mock();
    render(<Header showOnlyStarred onToggleStarred={onToggleStarred} />);

    const button = screen.getByRole("button", {
      name: "Mostrar totes les parades",
    });
    expect(button).toHaveTextContent("★");

    await userEvent.click(button);
    expect(onToggleStarred).toHaveBeenCalledTimes(1);
  });

  it("hides the decorative bus icon from assistive tech", () => {
    const { container } = render(
      <Header showOnlyStarred={false} onToggleStarred={() => {}} />,
    );

    const image = container.querySelector("img");
    expect(image).toHaveAttribute("src", "/busIcon.svg");
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("aria-hidden");
  });
});
