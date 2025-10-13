"use client";

import { useState } from "react";

type Activity =
  | { id: string; type: "VIDEO" | "INSTRUCTION"; content: { html?: string; url?: string } }
  | { id: string; type: "PROBLEM_MULTIPLE_CHOICE"; content: { prompt: string; choices: string[]; answerIndex: number; hint?: string } }
  | { id: string; type: "PROBLEM_NUMERIC"; content: { prompt: string; answer: number; hint?: string } }
  | { id: string; type: "PROBLEM_SHORT_TEXT"; content: { prompt: string; answer: string; hint?: string } };

export function LessonPlayer({ activities, onSubmit }: { activities: Activity[]; onSubmit: (results: any) => void }) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, { correct: boolean; response: any }>>({});

  const a = activities[index];

  function next() {
    if (index < activities.length - 1) setIndex(index + 1);
    else onSubmit(results);
  }

  function record(id: string, correct: boolean, response: any) {
    setResults((r) => ({ ...r, [id]: { correct, response } }));
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-sm text-muted-foreground mb-2">{`Activity ${index + 1} of ${activities.length}`}</div>
      <div className="rounded-xl border bg-white p-6 min-h-[260px]">
        {a.type === "VIDEO" && (
          <div className="aspect-video w-full bg-black/10 grid place-items-center rounded">
            <span className="text-muted-foreground">Video: {a.content.url ?? "Sample"}</span>
          </div>
        )}
        {a.type === "INSTRUCTION" && (
          <div dangerouslySetInnerHTML={{ __html: a.content.html || "" }} />
        )}
        {a.type === "PROBLEM_MULTIPLE_CHOICE" && (
          <MCQ activity={a} onRecord={record} />
        )}
        {a.type === "PROBLEM_NUMERIC" && <Numeric activity={a} onRecord={record} />}
        {a.type === "PROBLEM_SHORT_TEXT" && <ShortText activity={a} onRecord={record} />}
      </div>
      <div className="mt-4 flex justify-between">
        <button className="px-4 py-2 rounded-md border" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
          Back
        </button>
        <button className="px-4 py-2 rounded-md bg-blue-600 text-white" onClick={next}>
          {index < activities.length - 1 ? "Next" : "Finish"}
        </button>
      </div>
    </div>
  );
}

function MCQ({ activity, onRecord }: { activity: Extract<Activity, { type: "PROBLEM_MULTIPLE_CHOICE" }>; onRecord: (id: string, correct: boolean, response: any) => void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const correct = choice !== null && choice === activity.content.answerIndex;

  return (
    <div>
      <div className="font-medium text-lg">{activity.content.prompt}</div>
      <div className="mt-4 grid gap-2">
        {activity.content.choices.map((c, i) => (
          <button
            key={i}
            className={`text-left px-4 py-3 rounded border ${choice === i ? "border-blue-600 bg-blue-50" : ""}`}
            onClick={() => {
              setChoice(i);
              onRecord(activity.id, i === activity.content.answerIndex, i);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {choice !== null && (
        <div className={`mt-4 p-3 rounded ${correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {correct ? "Correct!" : "Try again."} {activity.content.hint && !correct ? `Hint: ${activity.content.hint}` : ""}
        </div>
      )}
    </div>
  );
}

function Numeric({ activity, onRecord }: { activity: Extract<Activity, { type: "PROBLEM_NUMERIC" }>; onRecord: (id: string, correct: boolean, response: any) => void }) {
  const [value, setValue] = useState("");
  const num = Number(value);
  const correct = value !== "" && num === activity.content.answer;
  return (
    <div>
      <div className="font-medium text-lg">{activity.content.prompt}</div>
      <input
        className="mt-4 w-full px-3 py-2 rounded border"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          const n = Number(e.target.value);
          if (!Number.isNaN(n)) onRecord(activity.id, n === activity.content.answer, n);
        }}
        placeholder="Enter a number"
      />
      {value !== "" && (
        <div className={`mt-4 p-3 rounded ${correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {correct ? "Correct!" : `Not quite.${activity.content.hint ? " Hint: " + activity.content.hint : ""}`}
        </div>
      )}
    </div>
  );
}

function ShortText({ activity, onRecord }: { activity: Extract<Activity, { type: "PROBLEM_SHORT_TEXT" }>; onRecord: (id: string, correct: boolean, response: any) => void }) {
  const [value, setValue] = useState("");
  const correct = value.trim().toLowerCase() === activity.content.answer.trim().toLowerCase();

  return (
    <div>
      <div className="font-medium text-lg">{activity.content.prompt}</div>
      <input
        className="mt-4 w-full px-3 py-2 rounded border"
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          onRecord(activity.id, v.trim().toLowerCase() === activity.content.answer.trim().toLowerCase(), v);
        }}
        placeholder="Type your answer"
      />
      {value !== "" && (
        <div className={`mt-4 p-3 rounded ${correct ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {correct ? "Correct!" : `Not quite.${activity.content.hint ? " Hint: " + activity.content.hint : ""}`}
        </div>
      )}
    </div>
  );
}