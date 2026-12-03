import { useState } from "react";
import { Loader2, MessageCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { draftTripDetails, type AiTripDraft } from "@/api/ai.api";
import { ApiError } from "@/api/http";
import type { TripBasics } from "@/app/CreateTripPage/types";

interface Props {
  onApply: (values: Partial<TripBasics>) => void;
}

export default function AiTripCreate({ onApply }: Props) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<{ role: "you" | "ai"; text: string }[]>([]);
  const [answer, setAnswer] = useState<AiTripDraft | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function suggest() {
    if (!prompt.trim()) return;
    setWorking(true);
    setError("");
    try {
      const nextMessages = [...messages, { role: "you" as const, text: prompt.trim() }];
      const conversation = nextMessages.slice(-6)
        .map((entry) => `${entry.role === "you" ? "Traveller" : "Planner"}: ${entry.text}`)
        .join("\n");
      const suggestion = await draftTripDetails(conversation.slice(-2000));
      setMessages([...nextMessages, { role: "ai", text: suggestion.reply }]);
      setAnswer((previous) => ({
        reply: suggestion.reply,
        name: suggestion.name || previous?.name || "",
        destination: suggestion.destination || previous?.destination || "",
        startDate: suggestion.startDate || previous?.startDate || "",
        endDate: suggestion.endDate || previous?.endDate || "",
        description: suggestion.description || previous?.description || "",
      }));
      setPrompt("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "AI is unavailable. You can still fill the form manually.");
    } finally {
      setWorking(false);
    }
  }

  function apply() {
    if (!answer) return;
    const values: Partial<TripBasics> = {};
    if (answer.name.trim()) values.name = answer.name.trim();
    if (answer.destination.trim()) values.destination = answer.destination.trim();
    if (answer.startDate) values.startDate = answer.startDate;
    if (answer.endDate) values.endDate = answer.endDate;
    if (answer.description.trim()) values.description = answer.description.trim();
    onApply(values);
  }

  return (
    <section className="mb-8 rounded-3xl border border-[#004643]/15 bg-[#abd1c6]/20 p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[#004643]">
        <Sparkles className="size-5" />
        <h3 className="text-lg font-semibold">Plan with AI</h3>
      </div>
      <p className="mt-2 text-sm text-[#0f3433]">
        Tell me where you want to go, when, and what kind of trip you're imagining.
        I'll prepare the details for you to review.
      </p>
      {messages.length > 0 && (
        <div className="mt-4 max-h-52 space-y-2 overflow-y-auto rounded-2xl bg-white/70 p-3" aria-live="polite">
          {messages.map((message, index) => (
            <p key={index} className={`max-w-[90%] rounded-xl px-3 py-2 text-sm leading-6 ${message.role === "you" ? "ml-auto bg-[#004643] text-white" : "bg-[#abd1c6]/45 text-[#001e1d]"}`}>
              {message.text}
            </p>
          ))}
        </div>
      )}
      <label htmlFor="ai-trip-message" className="mt-4 block text-sm font-medium text-[#001e1d]">
        Your trip idea
      </label>
      <textarea
        id="ai-trip-message"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        maxLength={2000}
        rows={3}
        placeholder={messages.length ? "Add a detail or answer the question..." : "Five days in Tokyo from 5–10 April 2027, food, anime spots and a relaxed pace..."}
        className="mt-2 w-full resize-y rounded-2xl border border-[#004643]/20 bg-white p-4 text-sm text-[#001e1d] outline-none focus:border-[#004643]"
      />
      <Button type="button" onClick={suggest} disabled={working || !prompt.trim()}
        className="mt-3 rounded-full bg-[#004643] px-5 text-white hover:bg-[#003533]">
        {working ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
        {working ? "Thinking…" : answer ? "Send follow-up" : "Ask AI"}
      </Button>
      {error && <p role="alert" className="mt-3 text-sm text-[#b64647]">{error}</p>}
      {answer && (
        <div className="mt-4 rounded-2xl bg-white p-4 text-[#001e1d]">
          <p className="text-sm leading-6">{answer.reply}</p>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="font-semibold">Trip:</span> {answer.name || "Not specified"}</p>
            <p><span className="font-semibold">Destination:</span> {answer.destination || "Not specified"}</p>
            <p><span className="font-semibold">Start:</span> {answer.startDate || "Choose a date"}</p>
            <p><span className="font-semibold">End:</span> {answer.endDate || "Choose a date"}</p>
          </div>
          {answer.description && <p className="mt-3 text-sm text-[#0f3433]">{answer.description}</p>}
          <Button type="button" onClick={apply} className="mt-4 rounded-full bg-[#f9bc60] px-5 font-semibold text-[#001e1d] hover:bg-[#eab258]">
            Apply to trip form
          </Button>
          <p className="mt-2 text-xs text-[#0f3433]">You can edit every field before creating the trip. AI won't create or invite anyone automatically.</p>
        </div>
      )}
    </section>
  );
}
