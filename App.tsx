import React, { useEffect, useState } from "react";
import {Alert,Modal,SafeAreaView,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View,Platform} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import {AudioModule,RecordingPresets,setAudioModeAsync,useAudioRecorder,useAudioRecorderState,useAudioPlayer,useAudioPlayerStatus,} from "expo-audio";
// import { StatusBar } from 'expo-status-bar';
// import { StyleSheet, Text, View } from 'react-native';

// export default function App() {
//   return (
//     <View style={styles.container}>
//       <Text>Open up App.tsx to start working on your app!</Text>
//       <StatusBar style="auto" />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
// });

interface VoiceNote {
  id: string;
  name: string;
  uri: string;
  dateAdded: string;
  duration: number;
}

const STORAGE_KEY = "voiceNotes";

export default function App() {
  const recorder = useAudioRecorder(
    Platform.OS === "web"
      ? RecordingPresets.HIGH_QUALITY
      : {
          ...RecordingPresets.HIGH_QUALITY,
          directory: "document",
        }
  );

  const recorderState = useAudioRecorderState(recorder);

  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const [searchText, setSearchText] = useState("");
  const [playingNoteId, setPlayingNoteId] = useState<string | null>(null);

  const [renameNote, setRenameNote] = useState<VoiceNote | null>(null);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  function showMessage(title: string, message: string) {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);
  useEffect(() => {
    if (playerStatus.didJustFinish) {
      setPlayingNoteId(null);
    }
  }, [playerStatus.didJustFinish]);

  async function loadNotes() {
    try {
      const savedNotes = await AsyncStorage.getItem(STORAGE_KEY);
      if (savedNotes) {
        setNotes(JSON.parse(savedNotes));
      }
    } catch (error) {
      showMessage("Error", "Could not load your recordings.");
    } finally {
      setLoading(false);
    }
  }
  async function saveNotes(updatedNotes: VoiceNote[]) {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedNotes)
    );
    setNotes(updatedNotes);
  }
  async function startRecording() {
    try {
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        showMessage(
          "Permission required",
          "Please allow microphone access to record audio."
        );
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (error) {
      console.log("Recording start error:", error);

      showMessage(
        "Recording error",
        error instanceof Error ? error.message : String(error)
      );
    }
  }
  async function stopRecording() {
    try {
      const duration = Math.round(
        recorderState.durationMillis / 1000
      );
      await recorder.stop();
      const uri = recorder.uri;
      console.log("Recording URI:", uri);
      if (!uri) {
        showMessage(
          "Error",
          "No recording file was created. Please try recording again."
        );
        return;
      }
      const newNote: VoiceNote = {
        id: Date.now().toString(),
        name: `Voice note ${notes.length + 1}`,
        uri: uri,
        dateAdded: new Date().toISOString(),
        duration: duration,
      };

      const updatedNotes = [newNote, ...notes];

      await saveNotes(updatedNotes);

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      showMessage("Saved", "Your voice note has been saved.");
    } catch (error) {
      console.log("Recording save error:", error);

      showMessage(
        "Recording error",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  function playNote(note: VoiceNote) {
    try {
      if (!note.uri) {
        showMessage("Error", "Recording file not found.");
        return;
      }

      if (playingNoteId === note.id) {
        if (playerStatus.playing) {
          player.pause();
        } else {
          player.play();
        }
      } else {
        player.replace(note.uri);
        setPlayingNoteId(note.id);
        player.play();
      }
    } catch (error) {
      console.log("Playback error:", error);
      showMessage("Error", "Could not play recording.");
    }
  }

  async function stopPlayback() {
    try {
      player.pause();
      await player.seekTo(0);
      setPlayingNoteId(null);
    } catch (error) {
      console.log("Stop playback error:", error);
    }
  }

  async function renameRecording() {
    if (!renameNote || !newName.trim()) {
      showMessage("Name required", "Please enter a recording name.");
      return;
    }

    try {
      const updatedNotes = notes.map((note) =>
        note.id === renameNote.id
          ? { ...note, name: newName.trim() }
          : note
      );
      await saveNotes(updatedNotes);
      setRenameNote(null);
      setNewName("");
    } catch (error) {
      showMessage("Error", "Could not rename recording.");
    }
  }
  function confirmDelete(note: VoiceNote) {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(
        `Delete "${note.name}"?`
      );
      if (confirmed) {
        deleteRecording(note);
      }
      return;
    }

    Alert.alert(
      "Delete recording",
      `Delete "${note.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteRecording(note),
        },
      ]
    );
  }
  async function deleteRecording(note: VoiceNote) {
    try {
      if (playingNoteId === note.id) {
        await stopPlayback();
      }

      const updatedNotes = notes.filter(
        (item) => item.id !== note.id
      );

      await saveNotes(updatedNotes);

      if (Platform.OS !== "web") {
        try {
          const audioFile = new File(note.uri);

          if (audioFile.exists) {
            audioFile.delete();
          }
        } catch (error) {
          console.log("Audio file deletion error:", error);
        }
      }
    } catch (error) {
      console.log("Delete error:", error);
      showMessage("Error", "Could not delete recording.");
    }
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }
  const filteredNotes = notes.filter((note) =>
    note.name.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Audio Recorder</Text>
        <Text style={styles.subtitle}>Your Voice Journal</Text>
        <View style={styles.recordCard}>
          <Text style={styles.sectionTitle}>
            {recorderState.isRecording
              ? "Recording in progress"
              : "Ready to record"}
          </Text>
          <Text style={styles.timer}>
            {formatTime(recorderState.durationMillis / 1000)}
          </Text>
          <TouchableOpacity
            style={[
              styles.recordButton,
              recorderState.isRecording && styles.stopButton,
            ]}
            onPress={
              recorderState.isRecording
                ? stopRecording
                : startRecording
            }>
            <Text style={styles.buttonText}>
              {recorderState.isRecording
                ? "Stop Recording"
                : "Start Recording"}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.notesHeader}>
          <Text style={styles.sectionTitle}>My Voice Notes</Text>
          <Text style={styles.noteCount}>
            {notes.length} recordings
          </Text>
        </View>
        <TextInput
          style={styles.searchInput}
          placeholder="Search recordings..."
          value={searchText}
          onChangeText={setSearchText}/>
        {loading ? (
          <Text style={styles.emptyText}>
            Loading recordings...
          </Text>
        ) : filteredNotes.length === 0 ? (
          <Text style={styles.emptyText}>
            {searchText
              ? "No matching recordings found."
              : "No recordings added yet."}
          </Text>
        ) : (
          filteredNotes.map((note) => (
            <View style={styles.noteCard} key={note.id}>
              <Text style={styles.noteName}>{note.name}</Text>

              <Text style={styles.noteDate}>
                {new Date(note.dateAdded).toLocaleString()}
              </Text>

              <Text style={styles.noteDuration}>
                Recording duration: {formatTime(note.duration)}
              </Text>
              {playingNoteId === note.id && (
                <Text style={styles.playingText}>
                  {playerStatus.playing ? "Playing..." : "Paused"}
                  {"  "}
                  {formatTime(playerStatus.currentTime)}
                  {" / "}
                  {formatTime(
                    playerStatus.duration || note.duration
                  )}
                </Text>
              )}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => playNote(note)}>
                  <Text style={styles.actionText}>
                    {playingNoteId === note.id && playerStatus.playing
                      ? "Pause"
                      : "Play"}
                  </Text>
                </TouchableOpacity>
                {playingNoteId === note.id && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={stopPlayback}>
                    <Text style={styles.actionText}>Stop</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => {
                    setRenameNote(note);
                    setNewName(note.name);
                  }}>
                  <Text style={styles.actionText}>Rename</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => confirmDelete(note)}
                >
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={renameNote !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameNote(null)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>
              Rename Voice Note
            </Text>

            <TextInput
              style={styles.searchInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Enter recording name"
              autoFocus
            />

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={renameRecording}
              >
                <Text style={styles.actionText}>Save</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => setRenameNote(null)}
              >
                <Text style={styles.actionText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#222222",
    textAlign: "center",
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: "#777777",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 25,
  },
  recordCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#222222",
  },
  timer: {
    fontSize: 38,
    fontWeight: "bold",
    marginVertical: 20,
    color: "#333333",
  },
  recordButton: {
    backgroundColor: "#333333",
    padding: 15,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  stopButton: {
    backgroundColor: "#A33D3D",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  notesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  noteCount: {
    color: "#777777",
  },
  searchInput: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 10,
    padding: 13,
    marginBottom: 15,
    color: "#222222",
  },
  emptyText: {
    textAlign: "center",
    color: "#777777",
    marginTop: 25,
  },
  noteCard: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 10,
    marginBottom: 15,
  },
  noteName: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#222222",
  },
  noteDate: {
    color: "#777777",
    marginTop: 7,
    fontSize: 12,
  },
  noteDuration: {
    color: "#555555",
    marginTop: 8,
  },
  playingText: {
    color: "#333333",
    marginTop: 10,
    fontWeight: "bold",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 15,
  },
  actionButton: {
    backgroundColor: "#333333",
    padding: 10,
    borderRadius: 7,
  },
  deleteButton: {
    backgroundColor: "#A33D3D",
    padding: 10,
    borderRadius: 7,
  },
  actionText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
  },
});