"""
Interview WebSocket with optional follow-up mode per question.
"""
import asyncio
import json
import os

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from config import settings
from models.session import SessionCreate
from services import assessor, stt, tts
from services.interview_service import (
    MAX_FOLLOWUP_ROUNDS,
    SessionEnded as _SessionEnded,
    abandon_session,
    complete_session,
    create_session,
    get_session,
    get_session_questions,
    prebuild_opening as _prebuild_opening,
    receive_ws_msg as _receive_msg,
    save_followup_report,
    save_response_and_score,
    speak_and_display as _speak_and_display,
    wait_for_next_question as _wait_for_next_question,
)

router = APIRouter(prefix="/interview", tags=["interview"])

DB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", settings.database_path)
)

_end_flags: dict[int, asyncio.Event] = {}
_opening_cache: dict[int, "asyncio.Task[tuple[str, bytes | None]]"] = {}


def _request_end(session_id: int) -> None:
    flag = _end_flags.get(session_id)
    if flag is not None:
        flag.set()


async def _sleep_until_end(session_id: int, seconds: float) -> None:
    flag = _end_flags.setdefault(session_id, asyncio.Event())
    try:
        await asyncio.wait_for(flag.wait(), timeout=seconds)
    except asyncio.TimeoutError:
        return
    raise _SessionEnded()


async def _save_response_and_score(
    session_id: int,
    question: dict,
    question_index: int,
    transcript: str,
    duration: float,
    score,
) -> int:
    return await save_response_and_score(
        session_id=session_id,
        question=question,
        question_index=question_index,
        transcript=transcript,
        duration=duration,
        score=score,
        db_path=DB_PATH,
    )


async def _save_followup_report(response_id: int, report: dict):
    await save_followup_report(response_id, report, db_path=DB_PATH)


@router.post("/start")
async def start_session(body: SessionCreate):
    """Create a new session and return session_id + questions."""
    session_id, questions = await create_session(
        topic=body.topic,
        company=body.company,
        model_used=body.model_used,
        title=body.title,
        follow_up_mode=body.follow_up_mode,
        db_path=DB_PATH,
    )

    first_q = questions[0]
    model_used: str | None = body.model_used or settings.ollama_model or None
    _opening_cache[session_id] = asyncio.create_task(
        _prebuild_opening(body.topic, first_q["question"], model_used)
    )

    return {
        "session_id": session_id,
        "questions": questions,
        "total": len(questions),
        "follow_up_mode": body.follow_up_mode,
    }


@router.websocket("/ws/{session_id}")
async def interview_ws(websocket: WebSocket, session_id: int):
    await websocket.accept()
    end_flag = _end_flags.setdefault(session_id, asyncio.Event())
    end_flag.clear()

    incoming: asyncio.Queue = asyncio.Queue()
    user_input: asyncio.Queue = asyncio.Queue()

    async def _pump():
        try:
            while True:
                incoming.put_nowait(await websocket.receive())
        except Exception:
            incoming.put_nowait({"type": "websocket.disconnect", "code": 1000})

    async def _demux():
        while True:
            msg = await incoming.get()
            if msg.get("type") == "websocket.disconnect":
                _request_end(session_id)
                user_input.put_nowait(msg)
                return
            if "bytes" in msg:
                user_input.put_nowait(msg)
                continue
            try:
                data = json.loads(msg.get("text") or "{}")
            except json.JSONDecodeError:
                data = {}
            if data.get("action") == "end":
                _request_end(session_id)
                user_input.put_nowait({"type": "websocket.disconnect", "code": 1000})
                continue
            user_input.put_nowait(msg)

    asyncio.create_task(_pump())
    asyncio.create_task(_demux())

    try:
        session = await get_session(session_id, DB_PATH)
        if not session:
            await websocket.send_json({"type": "error", "message": "Session not found"})
            await websocket.close()
            return

        topic = session["topic"]
        session_model: str | None = session.get("model_used") or None
        follow_up_mode = bool(session.get("follow_up_mode"))
        questions = await get_session_questions(session_id, DB_PATH)

        await websocket.send_json({"type": "session_config", "follow_up_mode": follow_up_mode})

        q_index = 0
        while q_index < len(questions):
            q = questions[q_index]
            await websocket.send_json(
                {
                    "type": "question",
                    "index": q_index,
                    "total": len(questions),
                    "text": q["question"],
                    "topic": q["topic"],
                    "difficulty": q["difficulty"],
                }
            )

            await _deliver_question_prompt(
                websocket, session_id, q_index, topic, q, session_model
            )

            msg = await _receive_msg(user_input)
            if "bytes" not in msg:
                try:
                    data = json.loads(msg.get("text", "{}"))
                except json.JSONDecodeError:
                    continue
                action = data.get("action")
                if action == "end":
                    raise WebSocketDisconnect()
                if action == "next":
                    await websocket.send_json({"type": "status", "message": "Skipping to the next question..."})
                    q_index += 1
                    continue
                continue

            await websocket.send_json({"type": "status", "message": "transcribing..."})
            transcript, duration = await stt.transcribe(msg["bytes"])
            await websocket.send_json({"type": "transcript", "text": transcript})

            await websocket.send_json({"type": "status", "message": "evaluating..."})
            score = await assessor.score_answer(
                question=q["question"],
                transcript=transcript,
                expected_keywords=q.get("expected_keywords") or "",
                model=session_model,
            )

            response_id = await _save_response_and_score(
                session_id=session_id,
                question=q,
                question_index=q_index,
                transcript=transcript,
                duration=duration,
                score=score,
            )

            await websocket.send_json({"type": "score", "score": score.model_dump()})
            brief_feedback = f"Score: {score.total:.0f} out of 100. {score.llm_feedback[:160]}"
            await _speak_and_display(
                websocket,
                brief_feedback,
                mode="feedback",
                question_index=q_index,
                round_number=None,
            )

            if follow_up_mode:
                should_continue_session = await _handle_followup_phase(
                    websocket, q, transcript, score.llm_feedback, q_index, session_model, response_id, user_input
                )
                if not should_continue_session:
                    break
            else:
                await websocket.send_json(
                    {
                        "type": "status",
                        "message": "Reviewing feedback — next question in 10 seconds...",
                    }
                )
                await _sleep_until_end(session_id, 10)

            q_index += 1

        final_score = await complete_session(session_id, DB_PATH)
        safe_final_score = round(final_score or 0, 1)
        await websocket.send_json(
            {
                "type": "session_complete",
                "final_score": safe_final_score,
                "session_id": session_id,
            }
        )
        await _speak_and_display(
            websocket,
            f"That wraps up our session. Your overall score was {safe_final_score:.0f} out of 100. Great work today.",
            mode="closing",
            question_index=None,
            round_number=None,
        )

    except WebSocketDisconnect:
        await abandon_session(session_id, DB_PATH)
    except Exception as exc:  # noqa: BLE001
        try:
            await websocket.send_json(
                {"type": "error", "message": f"Nova hit an error mid-interview: {exc}"}
            )
            await websocket.close()
        except Exception:
            pass
        await abandon_session(session_id, DB_PATH)


async def _deliver_question_prompt(
    websocket: WebSocket,
    session_id: int,
    q_index: int,
    topic: str,
    question: dict,
    session_model: str | None,
) -> None:
    if q_index > 0:
        await _speak_and_display(
            websocket,
            f"Let's move on. {question['question']}",
            mode="question",
            question_index=q_index,
            round_number=None,
        )
        return

    prebuilt_task = _opening_cache.pop(session_id, None)
    if prebuilt_task is not None:
        try:
            spoken_text, prebuilt_audio = await prebuilt_task
        except Exception:
            spoken_text = f"Welcome! Let's get started. {question['question']}"
            prebuilt_audio = None
    else:
        await websocket.send_json(
            {"type": "status", "message": "Nova is composing your opening question..."}
        )
        spoken_text = await assessor.generate_opening(topic, question["question"], model=session_model)
        prebuilt_audio = None

    await websocket.send_json(
        {
            "type": "interviewer_message",
            "text": spoken_text,
            "mode": "question",
            "question_index": q_index,
            "round": None,
        }
    )
    if prebuilt_audio:
        await websocket.send_bytes(prebuilt_audio)
        return

    try:
        audio_bytes = await tts.speak(spoken_text)
        if audio_bytes:
            await websocket.send_bytes(audio_bytes)
        else:
            await websocket.send_json({"type": "audio_end"})
    except Exception as exc:
        await websocket.send_json(
            {"type": "status", "message": f"Voice unavailable ({exc}); continuing with text only."}
        )
        await websocket.send_json({"type": "audio_end"})


async def _handle_followup_phase(
    websocket: WebSocket,
    question: dict,
    transcript: str,
    initial_feedback: str,
    q_index: int,
    session_model: str | None,
    response_id: int,
    user_input: asyncio.Queue,
) -> bool:
    await websocket.send_json(
        {
            "type": "status",
            "message": "Follow-up mode is on. Staying on this question and digging deeper...",
        }
    )
    report, advance_requested = await _run_followup_mode(
        websocket=websocket,
        question=question,
        original_answer=transcript,
        initial_feedback=initial_feedback,
        question_index=q_index,
        model=session_model,
        user_input=user_input,
    )
    await _save_followup_report(response_id, report)
    await websocket.send_json({"type": "followup_report", "report": report})
    if advance_requested:
        await websocket.send_json(
            {
                "type": "status",
                "message": "Saved follow-up progress. Moving to the next question...",
            }
        )
        return True

    await websocket.send_json(
        {
            "type": "status",
            "message": "Saved follow-up report. Click Next question when you are ready.",
        }
    )
    return await _wait_for_next_question(websocket, user_input)


async def _run_followup_mode(
    websocket: WebSocket,
    question: dict,
    original_answer: str,
    initial_feedback: str,
    question_index: int,
    model: str | None,
    user_input: asyncio.Queue,
) -> tuple[dict, bool]:
    seed_review = await assessor.review_followup_answer(
        question=question["question"],
        original_answer=original_answer,
        latest_answer=original_answer,
        turns=[],
        round_number=0,
        expected_keywords=question.get("expected_keywords") or "",
        model=model,
    )
    next_prompt = assessor.compose_followup_message(seed_review, continue_loop=True)
    turns: list[dict] = []
    closing_text = "Let's move on to the next question."
    advance_requested = False
    speak_summary = True

    for round_number in range(1, MAX_FOLLOWUP_ROUNDS + 1):
        await _speak_and_display(
            websocket,
            next_prompt,
            mode="followup",
            question_index=question_index,
            round_number=round_number,
        )
        await websocket.send_json(
            {
                "type": "followup_state",
                "round": round_number,
                "max_rounds": MAX_FOLLOWUP_ROUNDS,
                "question_index": question_index,
            }
        )

        audio_received = False
        while True:
            msg = await _receive_msg(user_input)
            if "bytes" not in msg:
                try:
                    data = json.loads(msg.get("text", "{}"))
                except json.JSONDecodeError:
                    continue
                action = data.get("action")
                if action == "end":
                    raise WebSocketDisconnect()
                if action == "next":
                    advance_requested = True
                    speak_summary = False
                    await websocket.send_json(
                        {"type": "status", "message": "Saving follow-up progress and moving to the next question..."}
                    )
                    closing_text = "We'll stop the follow-up drill here and move on to the next question."
                    break
                continue
            audio_received = True
            break

        if not audio_received:
            break

        await websocket.send_json({"type": "status", "message": f"Transcribing follow-up round {round_number}..."})
        latest_answer, _ = await stt.transcribe(msg["bytes"])
        await websocket.send_json({"type": "transcript", "text": latest_answer})

        review = await assessor.review_followup_answer(
            question=question["question"],
            original_answer=original_answer,
            latest_answer=latest_answer,
            turns=turns,
            round_number=round_number,
            expected_keywords=question.get("expected_keywords") or "",
            model=model,
        )
        should_continue = assessor.should_continue_followup(
            review["understanding_score"], round_number, MAX_FOLLOWUP_ROUNDS
        )
        turns.append(
            {
                "round": round_number,
                "interviewer_prompt": next_prompt,
                "candidate_answer": latest_answer,
                "understanding_score": review["understanding_score"],
                "coach_feedback": review["coach_feedback"],
                "deeper_explanation": review["deeper_explanation"],
                "hint": review["hint"],
                "next_question": review["next_question"],
                "what_they_now_understand": review["what_they_now_understand"],
                "remaining_gaps": review["remaining_gaps"],
            }
        )
        await websocket.send_json(
            {
                "type": "status",
                "message": f"Follow-up round {round_number} reviewed. Understanding score: {review['understanding_score']:.0f}/100.",
            }
        )
        if should_continue:
            next_prompt = assessor.compose_followup_message(review, continue_loop=True)
        else:
            closing_text = assessor.compose_followup_message(review, continue_loop=False)
            break

    report = await assessor.generate_followup_report(
        question=question["question"],
        original_answer=original_answer,
        initial_feedback=initial_feedback,
        turns=turns,
        expected_keywords=question.get("expected_keywords") or "",
        model=model,
    )
    report["turns"] = turns
    report["rounds_completed"] = len(turns)
    if speak_summary:
        await _speak_and_display(
            websocket,
            closing_text,
            mode="followup_summary",
            question_index=question_index,
            round_number=len(turns),
        )
    return report, advance_requested
