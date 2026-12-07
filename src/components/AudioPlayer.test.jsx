import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import AudioPlayer from "./AudioPlayer";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("plays available pronunciation audio", () => {
  const play = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal(
    "Audio",
    vi.fn().mockImplementation(function () {
      return {
        addEventListener: vi.fn(),
        play,
      };
    }),
  );

  const { container } = render(
    <AudioPlayer audioUrl="https://example.com/cat.mp3" word="cat" />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Play pronunciation of cat" }),
  );

  expect(
    container.querySelector('svg[data-icon="volume-high"]'),
  ).toBeInTheDocument();
  expect(play).toHaveBeenCalledOnce();
});

it("uses speech synthesis when pronunciation audio fails", async () => {
  const speak = vi.fn();
  const cancel = vi.fn();
  const play = vi.fn().mockRejectedValue(new Error("Audio unavailable"));
  let audioErrorHandler;

  vi.stubGlobal(
    "Audio",
    vi.fn().mockImplementation(function () {
      return {
        addEventListener: vi.fn((event, handler) => {
          if (event === "error") audioErrorHandler = handler;
        }),
        play,
      };
    }),
  );
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    vi.fn().mockImplementation(function (text) {
      this.text = text;
    }),
  );
  vi.stubGlobal("speechSynthesis", { cancel, speak });

  render(<AudioPlayer audioUrl="https://example.com/cat.mp3" word="cat" />);
  fireEvent.click(
    screen.getByRole("button", { name: "Play pronunciation of cat" }),
  );

  await waitFor(() => expect(speak).toHaveBeenCalledOnce());
  audioErrorHandler();
  expect(speak).toHaveBeenCalledOnce();
  expect(speak.mock.calls[0][0]).toMatchObject({
    text: "cat",
    lang: "en-US",
  });
  expect(cancel).toHaveBeenCalledOnce();
});
