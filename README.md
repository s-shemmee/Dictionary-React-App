# Dictionary App

A responsive React dictionary app for exploring word meanings, pronunciation, examples, synonyms, antonyms, and related imagery in a clean, accessible interface.

![Dictionary App Preview](https://github.com/s-shemmee/Dictionary-React-App/assets/56132945/6e13bff1-f7ac-47f2-b505-0cd7e9d67cd2)

_Screenshot: the dictionary search experience with pronunciation, definitions, and related media._

## Table of Contents

- [Features](#features)
- [Accessibility](#accessibility)
- [How it Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Usage](#usage)
- [Demo](#demo)
- [Credits](#credits)
- [Contributing](#contributing)
- [License](#license)

## Features

- Search word definitions with clean, readable result sections
- Displays part of speech categories such as noun, verb, adjective, and more
- Shows pronunciation text alongside the word
- Includes audio playback via real audio fallback when available
- Uses browser speech synthesis when pronunciation audio is missing or fails to load
- Lists example sentences, synonyms, and antonyms for each meaning
- Shows image results related to the searched keyword
- Responsive layout built for desktop and mobile screens
- Accessible search form and validation states with screen-reader-friendly announcements
- Loading, warning, and error feedback for better UX

## Accessibility

This app is designed with accessibility in mind:

- semantic form and search labeling
- keyboard-friendly interactions
- visible focus states for form controls
- screen-reader announcements for loading and error states
- high-contrast status messaging for warnings and errors
- responsive layout that remains usable on smaller screens

## How it Works

The app follows a simple flow:

1. The user types a word into the search field.
2. The app requests dictionary and thesaurus data from server-side Vercel functions, keeping API keys out of the browser.
3. It normalizes Merriam-Webster definitions, examples, pronunciation audio, synonyms, and antonyms into the app’s internal result format.
4. It presents definitions, pronunciation, part-of-speech sections, and related examples.
5. If dictionary audio is unavailable, the audio player falls back to browser speech synthesis.
6. Related images are fetched from Pexels through a server-side Vercel function.

## Tech Stack

- React
- JavaScript
- CSS
- Axios
- Merriam-Webster Collegiate Dictionary and Thesaurus APIs for word data
- Pexels API for related images

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/s-shemmee/Dictionary-React-App.git
   ```
2. Open the project folder:
   ```bash
   cd Dictionary-React-App
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the frontend in development mode:
   ```bash
   npm start
   ```
5. Open the app in your browser at:
   ```text
   http://localhost:3000
   ```

## API Configuration

The API keys are only used by server-side API handlers. Add these environment variables in Vercel project settings for production and to `.env.local` for local development:

- `MERRIAM_WEBSTER_DICTIONARY_KEY` — optional Merriam-Webster Collegiate Dictionary API key; if it is absent or rejected, the app falls back to Dictionary API and Free Dictionary API
- `MERRIAM_WEBSTER_THESAURUS_KEY` — optional Merriam-Webster Collegiate Thesaurus API key; Datamuse supplies related words when it is absent or rejected
- `PEXELS_KEY` — Pexels API key for related images

`npm start` runs Vite and locally serves the same `/api/*` handlers used by Vercel. Copy `.env.example` to `.env.local` and add your keys there. Do not expose these keys through `VITE_` variables or commit them to source control.

## Usage

- Type any word into the search field
- Press Search or hit Enter
- Review the definition, pronunciation, examples, and related words
- Use the audio button to hear the pronunciation when available

## Demo

A live demo of the app is available here:

- [Dictionary App](https://dictionary-app-shemmee.vercel.app)

## Credits

- Built by [s-shemmee](https://github.com/s-shemmee)
- Uses the [Merriam-Webster Dictionary API](https://dictionaryapi.com/products/api-collegiate-dictionary) for definitions, examples, pronunciation, and audio
- Uses the [Merriam-Webster Thesaurus API](https://dictionaryapi.com/products/api-collegiate-thesaurus) for synonyms and antonyms
- Uses [Dictionary API](https://dictionaryapi.dev/) and [Free Dictionary API](https://freedictionaryapi.com/) as dictionary fallbacks, with [Datamuse](https://www.datamuse.com/api/) for related words
- Uses the [Pexels API](https://www.pexels.com/api/documentation/) for related images

## Contributing

Contributions are welcome.

If you’d like to improve the project:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request with a clear description of the update

## License

This project is licensed under the MIT License.
