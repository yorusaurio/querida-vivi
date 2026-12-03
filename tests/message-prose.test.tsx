/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MessageProse } from "@/components/messages/message-prose";

afterEach(() => cleanup());

describe("texto de un mensaje", () => {
  it("muestra el HTML como texto y no como marcado", () => {
    const { container } = render(<MessageProse content={'Hola <script>alert("x")</script>'} />);
    expect(screen.getByText('Hola <script>alert("x")</script>')).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
  });
});
