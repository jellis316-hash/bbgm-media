"use client";

import { useState, useEffect, useCallback } from "react";

interface League {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function LeaguesPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchLeagues = useCallback(async () => {
    const res = await fetch("/api/leagues");
    const data = await res.json();
    setLeagues(data.leagues);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLeagues();
  }, [fetchLeagues]);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    await fetch("/api/leagues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    setNewName("");
    setCreating(false);
    fetchLeagues();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this league and all its data?")) return;
    await fetch(`/api/leagues/${id}`, { method: "DELETE" });
    fetchLeagues();
  };

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h2 className="text-2xl font-bold mb-1 text-neutral-100">Your Leagues</h2>
      <p className="text-sm text-neutral-500 mb-8">
        Create a league space to start ingesting Basketball GM data.
      </p>

      {/* Create form */}
      <div className="flex gap-2 mb-8">
        <input
          type="text"
          placeholder="New league name…"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          className="flex-1 bg-neutral-900 border border-neutral-700 rounded px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-amber-500 transition-colors"
        />
        <button
          onClick={handleCreate}
          disabled={creating || !newName.trim()}
          className="px-4 py-2 bg-amber-500 text-neutral-950 text-sm font-medium rounded hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {creating ? "Creating…" : "Create League"}
        </button>
      </div>

      {/* League list */}
      {loading ? (
        <div className="text-neutral-600 text-sm">Loading…</div>
      ) : leagues.length === 0 ? (
        <div className="text-center py-16 text-neutral-600">
          <p className="text-lg mb-1">No leagues yet</p>
          <p className="text-sm">Create one above to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {leagues.map((league) => (
            <div
              key={league.id}
              className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-3 hover:border-neutral-700 transition-colors"
            >
              <a
                href={`/league/${league.id}`}
                className="flex-1 min-w-0"
              >
                <div className="font-medium text-neutral-100 truncate">
                  {league.name}
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  Created {new Date(league.createdAt).toLocaleDateString()}
                </div>
              </a>
              <button
                onClick={() => handleDelete(league.id)}
                className="ml-3 text-xs text-neutral-600 hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
