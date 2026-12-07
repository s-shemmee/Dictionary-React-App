const DICTIONARY_API_URL =
  "https://www.dictionaryapi.com/api/v3/references/collegiate/json";
const THESAURUS_API_URL =
  "https://www.dictionaryapi.com/api/v3/references/thesaurus/json";
const FREE_DICTIONARY_URL = "https://api.dictionaryapi.dev/api/v2/entries/en";
const FREE_DICTIONARY_FALLBACK_URL =
  "https://freedictionaryapi.com/api/v1/entries/en";

const fetchJsonArray = async (url) => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;

    const payload = await response.json();
    return Array.isArray(payload) ? payload : null;
  } catch {
    return null;
  }
};

const fetchDatamuseWords = async (word, relation) => {
  try {
    const response = await fetch(
      `https://api.datamuse.com/words?rel_${relation}=${encodeURIComponent(word)}&max=10`,
    );
    if (!response.ok) return [];

    const payload = await response.json();
    return Array.isArray(payload)
      ? payload.map((item) => item?.word).filter(Boolean)
      : [];
  } catch (error) {
    console.warn(
      `Datamuse ${relation} lookup failed:`,
      error instanceof Error ? error.name : "Unknown error",
    );
    return [];
  }
};

const fetchDictionaryFallback = async (word) => {
  const encodedWord = encodeURIComponent(word);
  const sources = [
    `${FREE_DICTIONARY_URL}/${encodedWord}`,
    `${FREE_DICTIONARY_FALLBACK_URL}/${encodedWord}`,
  ];

  for (const url of sources) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;

      const payload = await response.json();
      const hasDefinitions =
        (Array.isArray(payload) &&
          payload.some((entry) => Array.isArray(entry?.meanings))) ||
        (Array.isArray(payload?.entries) &&
          payload.entries.some(
            (entry) =>
              Array.isArray(entry?.senses) || Array.isArray(entry?.meanings),
          ));
      if (hasDefinitions) return payload;
    } catch (error) {
      console.warn(
        "Free dictionary provider request failed:",
        error instanceof Error ? error.name : "Unknown error",
      );
    }
  }

  return [];
};

export default async function handler(req, res) {
  const word = String(req.query?.word || "")
    .trim()
    .slice(0, 100);
  if (!word) {
    return res.status(400).json({ error: "Missing word" });
  }

  const dictionaryKey = process.env.MERRIAM_WEBSTER_DICTIONARY_KEY;
  const thesaurusKey = process.env.MERRIAM_WEBSTER_THESAURUS_KEY;
  const encodedWord = encodeURIComponent(word);

  try {
    let dictionary = [];
    let thesaurus = [];
    let provider = "free-dictionary";

    if (dictionaryKey) {
      const dictionaryUrl = `${DICTIONARY_API_URL}/${encodedWord}?key=${encodeURIComponent(dictionaryKey)}`;
      const merriamDictionary = await fetchJsonArray(dictionaryUrl);

      if (merriamDictionary?.some((entry) => Array.isArray(entry?.shortdef))) {
        dictionary = merriamDictionary;
        provider = "merriam-webster";
      } else {
        console.warn(
          "Merriam-Webster dictionary response was unavailable or invalid; using the free dictionary fallback.",
        );
      }
    }

    if (provider === "merriam-webster" && thesaurusKey) {
      const thesaurusUrl = `${THESAURUS_API_URL}/${encodedWord}?key=${encodeURIComponent(thesaurusKey)}`;
      thesaurus = (await fetchJsonArray(thesaurusUrl)) || [];
    }

    if (provider === "free-dictionary") {
      dictionary = await fetchDictionaryFallback(word);
    }

    const hasThesaurus = thesaurus.some(
      (entry) => entry && typeof entry === "object",
    );
    const relatedWords = hasThesaurus
      ? { synonyms: [], antonyms: [] }
      : {
          synonyms: await fetchDatamuseWords(word, "syn"),
          antonyms: await fetchDatamuseWords(word, "ant"),
        };

    res.setHeader(
      "Cache-Control",
      "s-maxage=3600, stale-while-revalidate=86400",
    );
    return res
      .status(200)
      .json({ provider, dictionary, thesaurus, relatedWords });
  } catch (error) {
    console.error(
      "Dictionary lookup failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return res.status(502).json({ error: "Failed to fetch dictionary data" });
  }
}
