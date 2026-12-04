"""Practice content generation, AI tutor chat, and deep answer analysis."""
from __future__ import annotations

import json
from typing import Awaitable, Callable

from fastapi import HTTPException

from services.json_utils import strip_fences


def build_study_prompts(question: dict) -> dict[str, str]:
    question_text = question["question"]
    topic = question.get("topic") or ""
    difficulty = question.get("difficulty") or "Medium"
    category = question.get("category") or ""

    return {
        "hints": f"""You are a concise technical interview tutor.
Generate exactly 3 progressive hints for the question below, going from subtle nudge to near-explicit.
Return ONLY a JSON array of 3 strings — no extra text.

Question: {question_text}
Topic: {topic}, Difficulty: {difficulty}

["hint 1", "hint 2", "hint 3"]""",
        "concepts": f"""You are a technical interview tutor.
List the 5-8 core knowledge areas needed to answer this question.
Return ONLY a JSON array of short concept strings.

Question: {question_text}
Topic: {topic}, Category: {category}

["concept 1", ...]""",
        "approach": f"""You are a technical interview tutor.
Give a structured approach guide for tackling this question — thinking steps, not the full answer.
Return ONLY a JSON object with two keys:
  "steps": array of approach steps (strings)
  "tips": array of short interviewer tips (strings)

Question: {question_text}
Topic: {topic}, Difficulty: {difficulty}

{{"steps": [...], "tips": [...]}}""",
        "sample_answer": f"""You are a technical interview tutor.
Write a comprehensive sample answer. Include relevant examples and, where applicable, time/space complexity.
Return ONLY a JSON object:
  "answer": full answer as markdown string
  "key_points": array of 3-5 bullet-point takeaways

Question: {question_text}
Topic: {topic}, Difficulty: {difficulty}

{{"answer": "...", "key_points": [...]}}""",
        "followups": f"""You are a technical interview tutor.
Generate 4 follow-up questions an interviewer might ask to probe deeper understanding.
Return ONLY a JSON array of 4 question strings.

Question: {question_text}
Topic: {topic}

["follow-up 1?", ...]""",
        "deep_dive": f"""You are a senior engineer and educator who excels at connecting abstract technical concepts to real-world engineering.

Given the interview question below, produce a DEEP DIVE that helps a student truly understand the topic — not just answer the interview question, but genuinely grasp it.

Return ONLY a JSON object with exactly these keys:

{{
  "tldr": "string — one crisp paragraph that nails the essence of this topic",
  "real_world_scenarios": [
    {{
      "title": "string — name of the scenario (e.g. 'Netflix recommendation engine')",
      "context": "string — 1-2 sentences setting the scene",
      "how_it_applies": "string — how the concept from the question is used here, concretely",
      "what_breaks_without_it": "string — what goes wrong if you ignore this concept"
    }}
  ],
  "core_concepts": [
    {{
      "name": "string — concept name",
      "one_liner": "string — one sentence definition",
      "deep_explanation": "string — 3-5 sentences of real depth, not textbook fluff",
      "analogy": "string — an everyday analogy that makes it stick"
    }}
  ],
  "mental_model": "string — a clear mental model or visual metaphor for thinking about this topic (2-3 sentences)",
  "common_misconceptions": ["string — misconception people have", ...],
  "how_experts_think_about_it": "string — how a senior engineer actually reasons about this day-to-day (2-3 sentences)",
  "rabbit_holes": ["string — name of a related deep topic worth exploring if curious", ...]
}}

Include 2-3 real_world_scenarios and 3-4 core_concepts. Make it genuinely educational.

Question: {question_text}
Topic: {topic}, Category: {category}, Difficulty: {difficulty}""",
        "quiz": f"""You are a technical quiz creator.
Generate 4 multiple-choice questions that test the concepts needed to answer this interview question.
Make them educational — test understanding and reasoning, not trivia or memorisation.
Return ONLY a JSON array of 4 objects, each with:
  "question": string
  "options": array of exactly 4 strings (the choices)
  "correct_index": integer 0-3 (index of the correct option)
  "explanation": string (why the correct answer is right, 1-2 sentences)

Interview Question: {question_text}
Topic: {topic}, Category: {category}, Difficulty: {difficulty}

[{{"question":"...","options":["A","B","C","D"],"correct_index":0,"explanation":"..."}}]""",
    }


async def generate_study_section(
    question: dict,
    content_type: str,
    model: str | None,
    llm_chat: Callable[..., Awaitable[str]],
) -> dict:
    prompts = build_study_prompts(question)
    if content_type not in prompts:
        raise HTTPException(
            400, f"Unknown type '{content_type}'. Valid: {list(prompts.keys())}"
        )

    try:
        raw = await llm_chat(
            [{"role": "user", "content": prompts[content_type]}],
            model=model,
        )
        content = json.loads(strip_fences(raw))
        return {"type": content_type, "content": content}
    except json.JSONDecodeError as exc:
        raise HTTPException(500, f"LLM returned invalid JSON: {exc}")
    except Exception as exc:
        raise HTTPException(500, f"Generation failed: {exc}")


async def run_tutor_chat(
    question: dict,
    message: str,
    history: list[dict],
    model: str | None,
    llm_chat: Callable[..., Awaitable[str]],
) -> dict:
    system = (
        "You are a friendly AI study assistant helping a student prepare for technical interviews.\n\n"
        "The student is working on this question:\n"
        f"Question: {question['question']}\n"
        f"Topic: {question.get('topic') or ''}\n"
        f"Category: {question.get('category') or ''}\n"
        f"Difficulty: {question.get('difficulty') or 'Medium'}\n\n"
        "Your role:\n"
        "- Explain concepts clearly; give hints without revealing the full answer unless asked.\n"
        "- Answer follow-up questions about the topic.\n"
        "- Encourage good problem-solving habits.\n"
        "- Be concise. Use markdown for code and structured content."
    )

    messages = [{"role": "system", "content": system}]
    for msg in history[-12:]:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": message})

    try:
        reply = await llm_chat(messages, model=model)
        return {"reply": reply}
    except Exception as exc:
        raise HTTPException(500, f"Chat failed: {exc}")


async def analyse_recorded_answer(
    question: dict,
    transcript: str,
    scores: dict,
    model: str | None,
    llm_chat: Callable[..., Awaitable[str]],
) -> dict:
    score_context = ""
    if scores:
        score_context = (
            "\nScores received:\n"
            f"  Technical Correctness : {scores.get('technical_correctness', '?')}/40\n"
            f"  Depth & Completeness  : {scores.get('depth_completeness', '?')}/25\n"
            f"  Communication Clarity : {scores.get('communication_clarity', '?')}/20\n"
            f"  Problem Solving       : {scores.get('problem_solving', '?')}/15\n"
            f"  Total                 : {scores.get('total', '?')}/100\n"
        )

    prompt = f"""You are an expert technical interview coach doing a deep analysis of a student's answer.

Question: {question['question']}
Topic: {question.get('topic') or ''}, Category: {question.get('category') or ''}, Difficulty: {question.get('difficulty') or 'Medium'}
{score_context}
Student's answer (verbatim transcript):
\"\"\"{transcript}\"\"\"

Give a THOROUGH, EDUCATIONAL analysis. Be specific to their actual words — do not give generic advice.
Return ONLY a JSON object with these keys:
{{
  "what_you_got_right": "string — specific things in their answer that were correct or on the right track",
  "key_gaps": ["array of specific things they missed, were incomplete on, or could have said better"],
  "misconceptions": ["array of incorrect statements or wrong reasoning; empty array [] if none found"],
  "mini_lesson": "string — a focused markdown mini-lesson that fills exactly the gaps identified. Use ## headers, bullet points, code blocks where relevant. Teach, don't just list.",
  "next_steps": ["array of 3-4 specific, actionable practice suggestions tailored to their weaknesses"],
  "stronger_answer_outline": "string — a brief outline of what a strong answer to this question would include"
}}"""

    try:
        raw = await llm_chat([{"role": "user", "content": prompt}], model=model)
        return json.loads(strip_fences(raw))
    except json.JSONDecodeError as exc:
        raise HTTPException(500, f"LLM returned invalid JSON: {exc}")
    except Exception as exc:
        raise HTTPException(500, f"Analysis failed: {exc}")
