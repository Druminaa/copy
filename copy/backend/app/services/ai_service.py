import openai
from app.config import settings
from typing import List
import json

client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)


async def generate_questions(job_role: str, difficulty: str, skills: List[str], count: int) -> List[dict]:
    """Generate interview questions using OpenAI GPT-4."""
    skills_str = ", ".join(skills) if skills else "general"
    
    prompt = f"""You are an expert technical interviewer. Generate exactly {count} interview questions for a {difficulty} level {job_role} position.

Skills to focus on: {skills_str}

Return ONLY a valid JSON array with this exact structure (no extra text):
[
  {{
    "question_id": "q1",
    "text": "question text here",
    "type": "technical",
    "time_limit_seconds": 120,
    "order": 1
  }}
]

Types can be: "technical", "behavioral", or "situational"
Time limits: easy=90s, medium=120s, hard=180s
Make questions progressively challenging."""

    response = await client.chat.completions.create(
        model="gpt-4",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.7,
        max_tokens=2000,
    )
    
    content = response.choices[0].message.content.strip()
    # Parse JSON safely
    try:
        questions = json.loads(content)
        return questions
    except json.JSONDecodeError:
        # Try to extract JSON from response
        import re
        match = re.search(r'\[.*\]', content, re.DOTALL)
        if match:
            return json.loads(match.group())
        return []


async def evaluate_answer(question: str, answer: str, job_role: str) -> dict:
    """Evaluate a candidate's answer using AI."""
    
    if not answer or len(answer.strip()) < 5:
        return {
            "score": 0,
            "relevance": 0,
            "technical_accuracy": 0,
            "communication": 0,
            "confidence": 0,
            "feedback": "No meaningful answer provided."
        }
    
    prompt = f"""You are an expert interviewer evaluating a candidate's answer for a {job_role} position.

Question: {question}

Candidate's Answer: {answer}

Evaluate the answer and return ONLY a valid JSON object with this exact structure:
{{
  "score": <overall score 0-10>,
  "relevance": <0-10>,
  "technical_accuracy": <0-10>,
  "communication": <0-10>,
  "confidence": <0-10 based on language used>,
  "feedback": "<2-3 sentences of constructive feedback>"
}}

Be fair but critical. Score 0-10 for each dimension."""

    response = await client.chat.completions.create(
        model="gpt-4",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=500,
    )
    
    content = response.choices[0].message.content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        import re
        match = re.search(r'\{.*\}', content, re.DOTALL)
        if match:
            return json.loads(match.group())
        return {"score": 5, "relevance": 5, "technical_accuracy": 5, "communication": 5, "confidence": 5, "feedback": "Answer evaluated."}


async def generate_final_report(job_role: str, answers_data: list, overall_score: float) -> dict:
    """Generate overall report summary with strengths and weaknesses."""
    
    answers_summary = "\n".join([
        f"Q: {a.get('question', 'N/A')}\nA: {a.get('answer_text', 'N/A')}\nScore: {a.get('score', 0)}/10"
        for a in answers_data[:10]  # limit to avoid token overflow
    ])
    
    prompt = f"""You are an expert interviewer. Based on this candidate's performance for a {job_role} position (overall score: {overall_score:.1f}/10), generate a professional evaluation.

Interview Summary:
{answers_summary}

Return ONLY a valid JSON object:
{{
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
  "ai_summary": "3-4 sentence professional summary of the candidate's overall performance"
}}"""

    response = await client.chat.completions.create(
        model="gpt-4",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.5,
        max_tokens=600,
    )
    
    content = response.choices[0].message.content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        import re
        match = re.search(r'\{.*\}', content, re.DOTALL)
        if match:
            return json.loads(match.group())
        return {
            "strengths": ["Clear communication", "Attempted all questions"],
            "weaknesses": ["Needs improvement in technical depth"],
            "ai_summary": f"Candidate completed the interview with a score of {overall_score:.1f}/10."
        }
