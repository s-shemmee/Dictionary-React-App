import { afterEach, describe, expect, it, vi } from "vitest";
import handler from "../../api/dictionary";

const createResponse = () => ({
  status: vi.fn().mockReturnThis(),
  json: vi.fn().mockReturnThis(),
  setHeader: vi.fn(),
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("dictionary API function", () => {
  it("keeps API keys server-side while requesting both Merriam-Webster endpoints", async () => {
    vi.stubEnv("MERRIAM_WEBSTER_DICTIONARY_KEY", "dictionary-key");
    vi.stubEnv("MERRIAM_WEBSTER_THESAURUS_KEY", "thesaurus-key");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => [{ shortdef: ["A small feline."] }],
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => [{ meta: { syns: [["feline"]] } }],
        }),
    );

    const response = createResponse();
    await handler({ query: { word: "cat & dog" } }, response);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://www.dictionaryapi.com/api/v3/references/collegiate/json/cat%20%26%20dog?key=dictionary-key",
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "https://www.dictionaryapi.com/api/v3/references/thesaurus/json/cat%20%26%20dog?key=thesaurus-key",
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      provider: "merriam-webster",
      dictionary: [{ shortdef: ["A small feline."] }],
      thesaurus: [{ meta: { syns: [["feline"]] } }],
      relatedWords: { synonyms: [], antonyms: [] },
    });
  });

  it("falls back to the free dictionary and Datamuse when Merriam keys are missing", async () => {
    vi.stubEnv("MERRIAM_WEBSTER_DICTIONARY_KEY", "");
    vi.stubEnv("MERRIAM_WEBSTER_THESAURUS_KEY", "");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [
            { word: "cat", meanings: [{ partOfSpeech: "noun" }] },
          ],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ word: "feline" }],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ word: "dog" }],
        }),
    );
    const response = createResponse();

    await handler({ query: { word: "cat" } }, response);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://api.dictionaryapi.dev/api/v2/entries/en/cat",
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      provider: "free-dictionary",
      dictionary: [{ word: "cat", meanings: [{ partOfSpeech: "noun" }] }],
      thesaurus: [],
      relatedWords: { synonyms: ["feline"], antonyms: ["dog"] },
    });
  });

  it("uses Datamuse for related words when only the dictionary key is available", async () => {
    vi.stubEnv("MERRIAM_WEBSTER_DICTIONARY_KEY", "dictionary-key");
    vi.stubEnv("MERRIAM_WEBSTER_THESAURUS_KEY", "");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ shortdef: ["A small feline."] }],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ word: "feline" }],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ word: "dog" }],
        }),
    );
    const response = createResponse();

    await handler({ query: { word: "cat" } }, response);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://www.dictionaryapi.com/api/v3/references/collegiate/json/cat?key=dictionary-key",
    );
    expect(response.json).toHaveBeenCalledWith({
      provider: "merriam-webster",
      dictionary: [{ shortdef: ["A small feline."] }],
      thesaurus: [],
      relatedWords: { synonyms: ["feline"], antonyms: ["dog"] },
    });
  });

  it("uses the second public dictionary when the primary one has no entry", async () => {
    vi.stubEnv("MERRIAM_WEBSTER_DICTIONARY_KEY", "");
    vi.stubEnv("MERRIAM_WEBSTER_THESAURUS_KEY", "");
    const alternateDictionary = {
      word: "cat",
      entries: [
        {
          partOfSpeech: "noun",
          senses: [{ definition: "A small feline." }],
        },
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 404 })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => alternateDictionary,
        })
        .mockResolvedValueOnce({ ok: true, json: async () => [] })
        .mockResolvedValueOnce({ ok: true, json: async () => [] }),
    );
    const response = createResponse();

    await handler({ query: { word: "cat" } }, response);

    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "https://freedictionaryapi.com/api/v1/entries/en/cat",
    );
    expect(response.json).toHaveBeenCalledWith({
      provider: "free-dictionary",
      dictionary: alternateDictionary,
      thesaurus: [],
      relatedWords: { synonyms: [], antonyms: [] },
    });
  });
});
