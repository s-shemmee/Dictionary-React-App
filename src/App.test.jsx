import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import App from "./App";
import {
  normalizeFreeDictionaryResponse,
  normalizeMerriamWebsterResponse,
} from "./api/merriamWebster";

vi.mock("axios", () => ({
  default: {
    get: vi.fn().mockResolvedValue({
      data: { dictionary: [], thesaurus: [] },
    }),
  },
}));

test("renders app heading", () => {
  render(<App />);
  expect(
    screen.getByText(/what word piques your interest/i),
  ).toBeInTheDocument();
});

test("normalizes Merriam-Webster definitions, examples, pronunciation, audio, synonyms, and antonyms", () => {
  const dictionaryEntries = [
    {
      meta: { id: "voluminous" },
      hwi: {
        prs: [{ mw: "və-ˈlü-mə-nəs", sound: { audio: "volumi02" } }],
      },
      fl: "adjective",
      def: [
        {
          sseq: [
            [
              [
                "sense",
                {
                  dt: [
                    ["text", "{bc}having great {sx|volume||}"],
                    ["vis", [{ t: "a {wi}voluminous{/wi} room" }]],
                  ],
                },
              ],
            ],
          ],
        },
      ],
      shortdef: ["having or marked by great volume : large"],
    },
  ];
  const thesaurusEntries = [
    {
      fl: "adjective",
      meta: {
        syns: [["ample", "large"]],
        ants: [["small"]],
      },
    },
  ];

  const result = normalizeMerriamWebsterResponse(
    "voluminous",
    dictionaryEntries,
    thesaurusEntries,
  );

  expect(result.word).toBe("voluminous");
  expect(result.phonetics[0].text).toBe("və-ˈlü-mə-nəs");
  expect(result.phonetics[0].audio).toBe(
    "https://media.merriam-webster.com/audio/prons/en/us/mp3/v/volumi02.mp3",
  );
  expect(result.meanings[0].partOfSpeech).toBe("adjective");
  expect(result.meanings[0].definitions[0]).toMatchObject({
    definition: "having or marked by great volume : large",
    example: "a voluminous room",
  });
  expect(result.meanings[0].synonyms).toEqual(["ample", "large"]);
  expect(result.meanings[0].antonyms).toEqual(["small"]);
});

test("returns no result for Merriam-Webster spelling suggestions", () => {
  expect(
    normalizeMerriamWebsterResponse("voluminos", ["voluminous"]),
  ).toBeNull();
});

test("normalizes free dictionary data and Datamuse related-word fallbacks", () => {
  const result = normalizeFreeDictionaryResponse(
    "cat",
    [
      {
        word: "cat",
        phonetics: [{ text: "/kæt/", audio: "https://example.com/cat.mp3" }],
        meanings: [
          {
            partOfSpeech: "noun",
            definitions: [
              {
                definition: "A small domesticated feline.",
                example: "The cat slept.",
                synonyms: ["feline"],
              },
            ],
          },
        ],
      },
    ],
    { synonyms: ["kitty"], antonyms: ["dog"] },
  );

  expect(result.word).toBe("cat");
  expect(result.phonetics[0]).toEqual({
    text: "/kæt/",
    audio: "https://example.com/cat.mp3",
  });
  expect(result.meanings[0].definitions[0].example).toBe("The cat slept.");
  expect(result.meanings[0].synonyms).toEqual(["kitty"]);
  expect(result.meanings[0].antonyms).toEqual(["dog"]);
});

test("normalizes the alternate free dictionary response shape", () => {
  const result = normalizeFreeDictionaryResponse("cat", {
    word: "cat",
    entries: [
      {
        partOfSpeech: "noun",
        pronunciations: [{ text: "/kæt/" }],
        synonyms: ["feline"],
        senses: [
          {
            definition: "A small domesticated feline.",
            examples: [{ text: "The cat slept." }],
          },
        ],
      },
    ],
  });

  expect(result.word).toBe("cat");
  expect(result.phonetics[0].text).toBe("/kæt/");
  expect(result.meanings[0]).toMatchObject({
    partOfSpeech: "noun",
    definitions: [
      {
        definition: "A small domesticated feline.",
        example: "The cat slept.",
      },
    ],
    synonyms: ["feline"],
  });
});
