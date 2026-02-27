import React, { useEffect, useState } from "react";

type Assignment = {
  title: string;
  deadline: string;
  target_hours: number;
};

export default function App() {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [targetHours, setTargetHours] = useState(0);
  const [progressHours, setProgressHours] = useState(0);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [aiMessage, setAiMessage] = useState("");

  const API = "http://127.0.0.1:8000";

  const fetchAssignments = async () => {
    const res = await fetch(`${API}/assignments`);
    const data = await res.json();
    setAssignments(data);
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const addAssignment = async () => {
    await fetch(`${API}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        deadline,
        target_hours: targetHours,
      }),
    });
    setTitle("");
    setDeadline("");
    setTargetHours(0);
    fetchAssignments();
  };

  const addProgress = async () => {
    await fetch(`${API}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        hours: progressHours,
      }),
    });
    setProgressHours(0);
  };

  const analyze = async () => {
    const res = await fetch(`${API}/analyze`, {
      method: "POST",
    });
    const data = await res.json();
    setAiMessage(data.ai_message);
  };

  return (
    <div style={{ padding: 40, fontFamily: "sans-serif" }}>
      <h1>🚀 Progress AI</h1>

      <h2>課題登録</h2>
      <input
        placeholder="タイトル"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="date"
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
      />
      <input
        type="number"
        placeholder="目標時間"
        value={targetHours}
        onChange={(e) => setTargetHours(Number(e.target.value))}
      />
      <button onClick={addAssignment}>追加</button>

      <h2>登録済み課題</h2>
      <ul>
        {assignments.map((a, i) => (
          <li key={i}>
            {a.title} / 目標 {a.target_hours}h / 締切 {a.deadline}
          </li>
        ))}
      </ul>

      <h2>今日の進捗入力</h2>
      <input
        type="number"
        placeholder="今日やった時間"
        value={progressHours}
        onChange={(e) => setProgressHours(Number(e.target.value))}
      />
      <button onClick={addProgress}>記録</button>

      <h2>AI分析</h2>
      <button onClick={analyze}>分析する</button>
      <p style={{ fontSize: 20, marginTop: 10 }}>{aiMessage}</p>
    </div>
  );
}