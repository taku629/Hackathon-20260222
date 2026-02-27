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
    try {
      const res = await fetch(`${API}/assignments`);
      const data = await res.json();
      setAssignments(data);
    } catch (error) {
      console.error("課題の取得に失敗しました", error);
    }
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
    alert("進捗を記録しました！"); // 記録できたことがわかるようにアラートを追加
  };

  const analyze = async () => {
    setAiMessage("AIが分析中..."); // ローディング状態がわかるように追加
    const res = await fetch(`${API}/analyze`, {
      method: "POST",
    });
    const data = await res.json();
    setAiMessage(data.ai_message);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6 md:p-12 font-sans selection:bg-blue-500/30">
      {/* 全体のコンテナ */}
      <div className="max-w-2xl mx-auto space-y-8">
        
        {/* ヘッダー */}
        <header className="text-center pb-4">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            🚀 Progress AI
          </h1>
          <p className="text-slate-400 mt-2">あなたのタスクと進捗をスマートに管理</p>
        </header>

        {/* 課題登録カード */}
        <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50">
          <h2 className="text-xl font-bold mb-4 text-white flex items-center gap-2">
            📝 課題登録
          </h2>
          <div className="flex flex-col gap-4">
            <input
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              placeholder="タイトル"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="flex gap-4">
              <input
                type="date"
                className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all [color-scheme:dark]"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
              <input
                type="number"
                placeholder="目標時間 (h)"
                className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                value={targetHours === 0 ? "" : targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
              />
            </div>
            <button 
              onClick={addAssignment}
              className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-lg shadow-blue-500/20"
            >
              追加する
            </button>
          </div>
        </section>

        {/* 登録済み課題＆進捗入力カード */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* 登録済み課題リスト */}
          <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50">
            <h2 className="text-xl font-bold mb-4 text-white">📋 タスク一覧</h2>
            {assignments.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">課題がありません</p>
            ) : (
              <ul className="space-y-3 max-h-[250px] overflow-y-auto pr-2">
                {assignments.map((a, i) => (
                  <li key={i} className="bg-slate-700/50 p-3 rounded-lg border border-slate-600/50">
                    <div className="font-bold text-blue-300">{a.title}</div>
                    <div className="text-sm text-slate-400 mt-1 flex justify-between">
                      <span>🎯 {a.target_hours}h</span>
                      <span>📅 {a.deadline}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 今日の進捗入力 */}
          <section className="bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-700/50 flex flex-col">
            <h2 className="text-xl font-bold mb-4 text-white">🔥 今日の進捗</h2>
            <p className="text-xs text-slate-400 mb-2">※上の「タイトル」欄に入力した課題に対して記録されます</p>
            <div className="flex-grow flex flex-col justify-center gap-4">
              <input
                type="number"
                placeholder="今日やった時間 (h)"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white text-center text-xl focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all"
                value={progressHours === 0 ? "" : progressHours}
                onChange={(e) => setProgressHours(Number(e.target.value))}
              />
              <button 
                onClick={addProgress}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-lg shadow-green-500/20"
              >
                進捗を記録
              </button>
            </div>
          </section>
        </div>

        {/* AI分析カード */}
        <section className="bg-gradient-to-br from-indigo-900/80 to-purple-900/80 p-6 rounded-2xl shadow-xl border border-purple-500/30">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              ✨ AI分析
            </h2>
            <button 
              onClick={analyze}
              className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-2 px-6 rounded-full transition-colors shadow-lg shadow-purple-500/30 text-sm"
            >
              分析を実行
            </button>
          </div>
          
          <div className="bg-slate-900/50 rounded-lg p-4 min-h-[100px] border border-slate-700/50">
            {aiMessage ? (
              <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{aiMessage}</p>
            ) : (
              <p className="text-slate-500 text-center py-4 text-sm">
                「分析を実行」ボタンを押すと、AIからのフィードバックが表示されます。
              </p>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}