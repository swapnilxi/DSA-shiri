"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import {
  InterviewFollowupReport,
  ScoreBreakdown,
  useInterview,
} from "@/hooks/useInterview";
import { CandidatePane } from "./CandidatePane";
import { EndSessionModal } from "./EndSessionModal";
import { FollowupReportCard } from "./FollowupReportCard";
import { InterviewCompleteScreen } from "./InterviewCompleteScreen";
import { InterviewControls } from "./InterviewControls";
import { InterviewTopBar } from "./InterviewTopBar";
import { CurrentQuestionInfo, InterviewerPane } from "./InterviewerPane";
import { ScoreOverlay } from "./ScoreOverlay";

interface Props {
  sessionId: number;
  topic: string;
  onEnd: () => void;
}

export function InterviewRoom({ sessionId, topic, onEnd }: Props) {
  const recorder = useAudioRecorder();
  const interview = useInterview(sessionId);

  const [currentQ, setCurrentQ] = useState<CurrentQuestionInfo | null>(null);
  const [lastScore, setLastScore] = useState<ScoreBreakdown | null>(null);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("Connecting...");
  const [isComplete, setIsComplete] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [processingSeconds, setProcessingSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isInterviewerSpeaking, setIsInterviewerSpeaking] = useState(false);
  const [followUpMode, setFollowUpMode] = useState(false);
  const [spokenText, setSpokenText] = useState("");
  const [followUpRound, setFollowUpRound] = useState<number | null>(null);
  const [latestFollowUpReport, setLatestFollowUpReport] =
    useState<InterviewFollowupReport | null>(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const submittingRef = useRef(false);
  const processedEvents = useRef(0);
  const followUpModeRef = useRef(false);
  const everConnectedRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => setElapsedSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    interview.connect();
    return () => interview.disconnect();
  }, []);

  useEffect(() => {
    if (interview.connected) {
      everConnectedRef.current = true;
      setStatus("Connected — Nova is preparing your first question...");
    } else if (everConnectedRef.current && !isComplete) {
      setStatus("Connection lost — click Reconnect to continue.");
    }
  }, [interview.connected, isComplete]);

  useEffect(() => {
    const nextEvents = interview.events.slice(processedEvents.current);
    processedEvents.current = interview.events.length;
    for (const event of nextEvents) {
      if (event.type === "session_config") {
        followUpModeRef.current = event.follow_up_mode;
        setFollowUpMode(event.follow_up_mode);
      }
      if (event.type === "audio_start") {
        setIsInterviewerSpeaking(true);
        setStatus("Interviewer is speaking...");
      }
      if (event.type === "audio_end") {
        setIsInterviewerSpeaking(false);
        setStatus((current) =>
          current === "Interviewer is speaking..." ? "Your turn." : current,
        );
      }
      if (event.type === "interviewer_message") {
        setIsInterviewerSpeaking(true);
        setSpokenText(event.text);
        if (event.mode === "followup" || event.mode === "followup_summary") {
          setFollowUpRound(event.round);
        }
        if (event.mode === "question") {
          setFollowUpRound(null);
          setLatestFollowUpReport(null);
        }
      }
      if (event.type === "question") {
        setCurrentQ({
          text: event.text,
          index: event.index,
          total: event.total,
          difficulty: event.difficulty,
        });
        setLastScore(null);
        setTranscript("");
        setProcessingSeconds(null);
        setSpokenText("");
        setFollowUpRound(null);
        setLatestFollowUpReport(null);
      }
      if (event.type === "status") setStatus(event.message);
      if (event.type === "error") setStatus(event.message);
      if (event.type === "transcript") setTranscript(event.text);
      if (event.type === "score") {
        setLastScore(event.score);
        setProcessingSeconds(null);
        setStatus(
          followUpModeRef.current
            ? "Score saved. Entering follow-up mode..."
            : "Review your feedback — the next question will follow shortly.",
        );
      }
      if (event.type === "followup_state") {
        setFollowUpRound(event.round);
      }
      if (event.type === "followup_report") {
        setLatestFollowUpReport(event.report);
        setStatus("Saved follow-up report for this question.");
      }
      if (event.type === "session_complete") {
        setIsComplete(true);
        setFinalScore(event.final_score);
      }
    }
  }, [interview.events]);

  const submitRecording = useCallback(async () => {
    if (!recorder.isRecording || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const blob = await recorder.stop();
      setProcessingSeconds(followUpModeRef.current ? null : 30);
      setStatus("Submitting answer for feedback...");
      await interview.sendAudio(blob);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [interview.sendAudio, recorder.isRecording, recorder.stop]);

  const handleNextQuestion = useCallback(() => {
    if (recorder.isRecording || isSubmitting || isInterviewerSpeaking) return;
    setProcessingSeconds(null);
    setStatus("Moving to the next question...");
    setFollowUpRound(null);
    setLatestFollowUpReport(null);
    setSpokenText("");
    interview.sendControl("next");
  }, [interview, isInterviewerSpeaking, isSubmitting, recorder.isRecording]);

  useEffect(() => {
    if (processingSeconds === null || processingSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setProcessingSeconds((seconds) =>
        seconds === null ? null : Math.max(0, seconds - 1),
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [processingSeconds]);

  const feedbackRegion = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lastScore || latestFollowUpReport) feedbackRegion.current?.scrollIntoView({ block: "nearest" });
  }, [lastScore, latestFollowUpReport]);

  async function handleRecord() {
    if (
      recorder.isRecording ||
      isSubmitting ||
      isInterviewerSpeaking ||
      processingSeconds !== null
    ) {
      return;
    }
    await recorder.start();
    setStatus("Recording — take as long as you need, then click Submit.");
  }

  if (isComplete) {
    return (
      <InterviewCompleteScreen finalScore={finalScore} onViewReport={onEnd} />
    );
  }

  return (
    <>
      <div className="voice-interview flex h-dvh flex-col overflow-hidden bg-surface-0 text-text-primary">
        <InterviewTopBar
          topic={topic}
          currentQuestionIndex={currentQ?.index}
          totalQuestions={currentQ?.total}
          elapsedSeconds={elapsedSeconds}
          onRequestEnd={() => setShowEndModal(true)}
        />

        <div className="interview-work-area min-h-0 flex-1 overflow-y-auto">
          <InterviewerPane
            isSpeaking={isInterviewerSpeaking}
            connected={interview.connected}
            currentQ={currentQ}
            followUpMode={followUpMode}
            followUpRound={followUpRound}
            spokenText={spokenText}
          />
          <CandidatePane
            isRecording={recorder.isRecording}
            volume={recorder.volume}
            transcript={transcript}
          />
          {(lastScore || latestFollowUpReport) && (
            <div ref={feedbackRegion} className="interview-reports" aria-live="polite">
              {lastScore && <ScoreOverlay score={lastScore} />}
              {latestFollowUpReport && <FollowupReportCard report={latestFollowUpReport} />}
            </div>
          )}
        </div>

        <InterviewControls
          connected={interview.connected}
          isRecording={recorder.isRecording}
          isSubmitting={isSubmitting}
          isInterviewerSpeaking={isInterviewerSpeaking}
          processingSeconds={processingSeconds}
          status={status}
          followUpMode={followUpMode}
          hasLastScore={Boolean(lastScore)}
          onReconnect={() => interview.connect()}
          onRecord={handleRecord}
          onSubmit={submitRecording}
          onNextQuestion={handleNextQuestion}
        />
      </div>

      {showEndModal && (
        <EndSessionModal
          onClose={() => setShowEndModal(false)}
          onViewReport={() => {
            interview.sendControl("end");
            onEnd();
          }}

        />
      )}
    </>
  );
}
