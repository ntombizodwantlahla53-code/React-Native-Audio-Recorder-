
# AudioRecorder

<img src="https://socialify.git.ci/ntombizodwantlahla53-code/React-Native-Audio-Recorder-/image?language=1&owner=1&name=1&stargazers=1&theme=Light" alt="React-Native-Audio-Recorder-" width="640" height="320" />

## About the Project

AudioRecorder is a React Native mobile application built with TypeScript and Expo. It allows users to record, save, play, rename, search and delete voice recordings.

The application works as a digital voice journal where users can keep and manage their voice notes.

## Features

- Record audio using the device microphone.
- View saved voice recordings.
- Display the date and time of each recording.
- Display the duration of recordings.
- Play and pause recordings.
- Stop audio playback.
- Rename voice recordings.
- Search recordings by name.
- Delete recordings.
- Save recording information using AsyncStorage.
- Request microphone permission before recording.
- Support offline recording and playback of saved files on supported devices.

## Technologies Used

- React Native
- TypeScript
- Expo
- Expo Audio
- AsyncStorage
- Expo File System

## Installation

Clone the repository:

```bash
git clone https://github.com/ntombizodwantlahla53-code/AudioRecorder.git
```

Open the project folder:

```bash
cd AudioRecorder
```

Install the dependencies:

```bash
npm install
```

Start the application:

```bash
npx expo start
```

## How to Use the Application

Open the application on your device.

Allow microphone permission when requested.

Select Start Recording to begin recording audio.

Select Stop Recording to finish and save your voice note.

Your saved recordings will appear under My Voice Notes.

Select Play to listen to a recording.

Select Pause or Stop to control playback.

Select Rename to change a recording name.

Use the search field to find a recording by name.

Select Delete to remove a recording.

## Storage

The application uses AsyncStorage to save recording information, including the recording name, date, duration and file location.

Audio files are stored using the device's document directory on Android.

Browser recordings use browser-created temporary audio files.

## Permissions

The application requires microphone permission to record audio.

Users must allow microphone access before they can start recording.

## Project Purpose

The purpose of this project is to develop a simple voice recording application using React Native and TypeScript. It provides practical experience with audio recording, file management, application storage and user interactions.

## Author

Ntombiey
## Repository

https://github.com/ntombizodwantlahla53-code/React-Native-Audio-Recorder-.git 
