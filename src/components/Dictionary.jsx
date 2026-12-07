import React, { useState, useEffect } from "react";
import axios from "axios";
import Results from "./Results";
import Photos from "./Photos";
import PropTypes from "prop-types";
import {
  normalizeFreeDictionaryResponse,
  normalizeMerriamWebsterResponse,
} from "../api/merriamWebster";
import "../styles/Dictionary.css";

const Dictionary = ({ defaultKeyword }) => {
  const [keyword, setKeyword] = useState(defaultKeyword);
  const [results, setResults] = useState(null);
  const [photos, setPhotos] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    const search = async () => {
      const query = keyword.trim();
      setStatus("loading");
      setResults(null);
      setPhotos(null);

      if (!query) {
        setStatus("not-found");
        return;
      }

      try {
        const response = await axios.get("/api/dictionary", {
          params: { word: query },
        });
        const normalized =
          response.data.provider === "free-dictionary"
            ? normalizeFreeDictionaryResponse(
                query,
                response.data.dictionary,
                response.data.relatedWords,
              )
            : normalizeMerriamWebsterResponse(
                query,
                response.data.dictionary,
                response.data.thesaurus,
                response.data.relatedWords,
              );

        if (!normalized) {
          setStatus("not-found");
          return;
        }

        setResults(normalized);
        setStatus("idle");
      } catch (error) {
        console.error("Error fetching dictionary data:", error);
        setStatus("error");
      }

      try {
        const photosResponse = await axios.get("/api/photos", {
          params: { query },
        });
        setPhotos(photosResponse.data.photos);
      } catch (error) {
        console.error("Error fetching photos:", error);
        setPhotos(null);
      }
    };

    if (!loaded) {
      search();
      setLoaded(true);
    }
  }, [keyword, loaded]);

  const handleKeywordChange = (event) => {
    setKeyword(event.target.value);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setLoaded(false);
  };

  const isLoading = status === "loading";

  return (
    <div className="Dictionary">
      <section aria-labelledby="dictionary-title">
        <div className="subheading" id="dictionary-title">
          What word piques your interest?
        </div>
        <form
          onSubmit={handleSubmit}
          role="search"
          aria-label="Dictionary search form"
        >
          <label className="sr-only" htmlFor="dictionary-search">
            Search for a word
          </label>
          <input
            id="dictionary-search"
            className="search"
            type="search"
            name="keyword"
            onChange={handleKeywordChange}
            placeholder={defaultKeyword}
            aria-label="Search for a word"
            aria-describedby="search-suggestions"
            aria-invalid={
              status === "error" || status === "not-found" ? "true" : "false"
            }
          />
          <input
            type="submit"
            value={isLoading ? "Searching..." : "Search"}
            className="search-button"
            disabled={isLoading}
            aria-label={
              isLoading ? "Searching for a word" : "Search for a word"
            }
          />
        </form>
        <div className="suggestions" id="search-suggestions">
          Suggested concepts: cat, tree, code, sun...
        </div>
      </section>

      {status === "loading" && (
        <p
          className="status-message status-message--loading"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          Looking that up...
        </p>
      )}
      {status === "not-found" && (
        <p
          className="status-message status-message--warning"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          Couldn't find "{keyword}" — check the spelling and try again.
        </p>
      )}
      {status === "error" && (
        <p
          className="status-message status-message--error"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          The dictionary service isn't responding right now. Please try again in
          a moment.
        </p>
      )}

      {results && <Results results={results} />}
      {photos && <Photos photos={photos} />}
    </div>
  );
};

Dictionary.propTypes = {
  defaultKeyword: PropTypes.string.isRequired,
};

export default Dictionary;
