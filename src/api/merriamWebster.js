const cleanText = (value = "") =>
  value
    .replace(/\{bc\}/g, " : ")
    .replace(/\{(?:sx|a_link|d_link|i_link)\|([^|}]+)(?:\|[^}]*)?\}/g, "$1")
    .replace(/\{\/?[a-z_]+(?:\|[^}]*)?\}/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

const collectExamples = (entry) => {
  const examples = [];

  const visit = (value) => {
    if (Array.isArray(value)) {
      if (value[0] === "vis" && Array.isArray(value[1])) {
        value[1].forEach((example) => {
          if (example?.t) {
            const text = cleanText(example.t);
            if (text) examples.push(text);
          }
        });
      }

      value.forEach(visit);
      return;
    }

    if (value && typeof value === "object") {
      Object.values(value).forEach(visit);
    }
  };

  visit(entry?.def || []);
  return examples;
};

const getAudioUrl = (audioFile) => {
  if (!audioFile) return "";

  const audioDirectory = /^(bix|gg)/.exec(audioFile)?.[1] || audioFile[0];
  return `https://media.merriam-webster.com/audio/prons/en/us/mp3/${audioDirectory}/${audioFile}.mp3`;
};

const getRelatedWords = (entries, relation) =>
  [
    ...new Set(
      entries.flatMap((entry) => entry?.meta?.[relation] || []).flat(Infinity),
    ),
  ]
    .filter((word) => typeof word === "string")
    .map(cleanText)
    .filter(Boolean);

export const normalizeMerriamWebsterResponse = (
  word,
  dictionaryEntries = [],
  thesaurusEntries = [],
  fallbackRelatedWords = {},
) => {
  if (!Array.isArray(dictionaryEntries)) return null;

  const entries = dictionaryEntries.filter(
    (entry) =>
      entry && typeof entry === "object" && Array.isArray(entry.shortdef),
  );
  if (entries.length === 0) return null;

  const thesaurusByPartOfSpeech = new Map();
  thesaurusEntries
    .filter((entry) => entry && typeof entry === "object")
    .forEach((entry) => {
      const partOfSpeech = (entry.fl || "Word").toLowerCase();
      const relatedWords = thesaurusByPartOfSpeech.get(partOfSpeech) || {
        synonyms: [],
        antonyms: [],
      };

      relatedWords.synonyms.push(...getRelatedWords([entry], "syns"));
      relatedWords.antonyms.push(...getRelatedWords([entry], "ants"));
      thesaurusByPartOfSpeech.set(partOfSpeech, relatedWords);
    });

  const groupedMeanings = new Map();
  entries.forEach((entry) => {
    const partOfSpeech = entry.fl || "Word";
    const key = partOfSpeech.toLowerCase();
    const meaning = groupedMeanings.get(key) || {
      partOfSpeech,
      definitions: [],
      synonyms: [],
      antonyms: [],
    };
    const examples = collectExamples(entry);

    entry.shortdef.forEach((definition, index) => {
      const cleanedDefinition = cleanText(definition);
      if (
        !cleanedDefinition ||
        meaning.definitions.some(
          (item) => item.definition === cleanedDefinition,
        )
      ) {
        return;
      }

      meaning.definitions.push({
        definition: cleanedDefinition,
        example: examples[index] || "",
        synonyms: [],
        antonyms: [],
      });
    });

    const relatedWords = thesaurusByPartOfSpeech.get(key);
    if (relatedWords) {
      meaning.synonyms.push(...relatedWords.synonyms);
      meaning.antonyms.push(...relatedWords.antonyms);
    }

    meaning.synonyms.push(...(fallbackRelatedWords.synonyms || []));
    meaning.antonyms.push(...(fallbackRelatedWords.antonyms || []));
    meaning.synonyms = [...new Set(meaning.synonyms)];
    meaning.antonyms = [...new Set(meaning.antonyms)];
    groupedMeanings.set(key, meaning);
  });

  const pronunciation = entries
    .flatMap((entry) => entry.hwi?.prs || [])
    .find((item) => item?.mw || item?.sound?.audio);
  const audio = getAudioUrl(pronunciation?.sound?.audio);

  return {
    word: word || entries[0].meta?.id || "",
    phonetics: pronunciation ? [{ text: pronunciation.mw || "", audio }] : [],
    meanings: [...groupedMeanings.values()],
  };
};

export const normalizeFreeDictionaryResponse = (
  word,
  payload = [],
  relatedWords = {},
) => {
  const entryList = Array.isArray(payload?.entries)
    ? payload.entries
    : Array.isArray(payload)
      ? payload
      : [payload];

  const entries = entryList.filter(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      (Array.isArray(entry.meanings) || Array.isArray(entry.senses)),
  );
  if (entries.length === 0) return null;

  const groupedMeanings = new Map();
  entries.forEach((entry) => {
    const meaningGroups =
      Array.isArray(entry.meanings) &&
      entry.meanings.some((meaning) => Array.isArray(meaning?.definitions))
        ? entry.meanings
        : [entry];

    meaningGroups.forEach((entryMeaning) => {
      const partOfSpeech = entryMeaning.partOfSpeech || "Word";
      const key = partOfSpeech.toLowerCase();
      const meaning = groupedMeanings.get(key) || {
        partOfSpeech,
        definitions: [],
        synonyms: [],
        antonyms: [],
      };

      const definitions = Array.isArray(entryMeaning.definitions)
        ? entryMeaning.definitions
        : Array.isArray(entryMeaning.senses)
          ? entryMeaning.senses
          : [];

      definitions.forEach((item) => {
        const definition = cleanText(
          typeof item === "string" ? item : item?.definition || "",
        );
        if (
          !definition ||
          meaning.definitions.some(
            (existing) => existing.definition === definition,
          )
        ) {
          return;
        }

        meaning.definitions.push({
          definition,
          example: cleanText(
            item?.example ||
              (Array.isArray(item?.examples)
                ? item.examples
                    .map((example) =>
                      typeof example === "string"
                        ? example
                        : example?.text || example?.example || "",
                    )
                    .find(Boolean)
                : ""),
          ),
          synonyms: normalizeRelatedWords(item?.synonyms),
          antonyms: normalizeRelatedWords(item?.antonyms),
        });
      });

      meaning.synonyms.push(
        ...normalizeRelatedWords(entryMeaning.synonyms),
        ...normalizeRelatedWords(entry.synonyms),
        ...(relatedWords.synonyms || []).map(cleanText),
      );
      meaning.antonyms.push(
        ...normalizeRelatedWords(entryMeaning.antonyms),
        ...normalizeRelatedWords(entry.antonyms),
        ...(relatedWords.antonyms || []).map(cleanText),
      );
      meaning.synonyms = [...new Set(meaning.synonyms.filter(Boolean))];
      meaning.antonyms = [...new Set(meaning.antonyms.filter(Boolean))];
      groupedMeanings.set(key, meaning);
    });
  });

  const phonetic = entries
    .flatMap((entry) => [
      ...(entry.phonetics || []),
      ...(entry.pronunciations || []),
    ])
    .find((item) => item?.text || item?.audio || item?.url || item?.ogg);

  return {
    word: word || payload?.word || entries[0].word || "",
    phonetics: phonetic
      ? [
          {
            text: phonetic.text || phonetic.phonetic || "",
            audio: phonetic.audio || phonetic.url || phonetic.ogg || "",
          },
        ]
      : [],
    meanings: [...groupedMeanings.values()],
  };
};

const normalizeRelatedWords = (items = []) =>
  (Array.isArray(items) ? items : [])
    .map((item) =>
      typeof item === "string"
        ? item
        : item?.word || item?.wd || item?.text || "",
    )
    .map(cleanText)
    .filter(Boolean);
