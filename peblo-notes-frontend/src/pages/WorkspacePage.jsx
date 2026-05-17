// src/pages/WorkspacePage.jsx

import { useState, useCallback } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import NotesList from "../components/NotesList";
import NoteEditor from "../components/NoteEditor";
import { notesApi } from "../utils/api";

export default function WorkspacePage() {
  const [selectedId, setSelectedId] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Bump this to tell NotesList to re-fetch
  const triggerRefresh = useCallback(() => setRefreshTrigger((n) => n + 1), []);

  async function handleNewNote() {
    try {
      const data = await notesApi.create({
        title: "Untitled note",
        content: "",
      });
      triggerRefresh();
      setSelectedId(data.note.id);
    } catch (err) {
      console.error("Failed to create note:", err);
    }
  }

  return (
    <DashboardLayout>
      <NotesList
        selectedId={selectedId}
        onSelect={setSelectedId}
        onNewNote={handleNewNote}
        refreshTrigger={refreshTrigger}
      />
      <NoteEditor
        noteId={selectedId}
        onNoteUpdated={triggerRefresh}
        onGenerateSummary={triggerRefresh}
      />
    </DashboardLayout>
  );
}
