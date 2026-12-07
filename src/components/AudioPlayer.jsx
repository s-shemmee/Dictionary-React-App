import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faVolumeHigh } from "@fortawesome/free-solid-svg-icons";
import "../styles/Audio.css";

export default function AudioPlayer({ audioUrl, word = "" }) {
  function speakWord() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function handleClick() {
    if (!audioUrl) {
      speakWord();
      return;
    }

    let fallbackStarted = false;
    const fallbackToSpeech = () => {
      if (fallbackStarted) return;
      fallbackStarted = true;
      speakWord();
    };

    try {
      const audioElement = new window.Audio(audioUrl);
      audioElement.addEventListener("error", fallbackToSpeech, { once: true });
      const playback = audioElement.play();
      playback?.catch(fallbackToSpeech);
    } catch {
      fallbackToSpeech();
    }
  }

  return (
    <div className="button">
      <button
        type="button"
        aria-label={`Play pronunciation${word ? ` of ${word}` : ""}`}
        onClick={handleClick}
      >
        <FontAwesomeIcon icon={faVolumeHigh} aria-hidden="true" />
      </button>
    </div>
  );
}
