// Mock responses for all API endpoints (used when VITE_MOCK=true)

export const MOCK_TOKEN = 'mock-access-token-admin'
export const MOCK_REFRESH = 'mock-refresh-token'

export const mockResponses = {
  // Auth
  'POST /auth/login': (body) => {
    const isAdmin = body?.email?.includes('admin')
    return {
      access_token: MOCK_TOKEN,
      refresh_token: MOCK_REFRESH,
      token_type: 'bearer',
      role: isAdmin ? 'admin' : 'candidate',
      user_id: isAdmin ? 'admin001' : 'cand001',
      full_name: isAdmin ? 'System Admin' : 'John Doe',
    }
  },

  // Admin dashboard
  'GET /admin/dashboard': () => ({
    total_candidates: 24,
    total_interviews: 6,
    completed_sessions: 18,
    pending_sessions: 4,
    flagged_sessions: 2,
    average_score: 7.3,
    score_distribution: [
      { range: '0-2', count: 1 },
      { range: '2-4', count: 2 },
      { range: '4-6', count: 5 },
      { range: '6-8', count: 8 },
      { range: '8-10', count: 4 },
    ],
    recent_sessions: [
      { session_id: 's1', candidate_name: 'Alice Johnson', status: 'completed', score: 8.5, completed_at: new Date().toISOString() },
      { session_id: 's2', candidate_name: 'Bob Smith', status: 'completed', score: 6.2, completed_at: new Date().toISOString() },
      { session_id: 's3', candidate_name: 'Carol White', status: 'flagged', score: 4.1, completed_at: new Date().toISOString() },
      { session_id: 's4', candidate_name: 'David Lee', status: 'completed', score: 9.0, completed_at: new Date().toISOString() },
    ],
  }),

  // Candidates
  'GET /admin/candidates': () => [
    { id: 'c1', email: 'alice@example.com', full_name: 'Alice Johnson', job_role: 'Senior React Developer', is_active: true, session_status: 'completed', overall_score: 8.5, created_at: new Date().toISOString() },
    { id: 'c2', email: 'bob@example.com', full_name: 'Bob Smith', job_role: 'Backend Engineer', is_active: true, session_status: 'in_progress', overall_score: null, created_at: new Date().toISOString() },
    { id: 'c3', email: 'carol@example.com', full_name: 'Carol White', job_role: 'DevOps Engineer', is_active: true, session_status: 'flagged', overall_score: 4.1, created_at: new Date().toISOString() },
    { id: 'c4', email: 'david@example.com', full_name: 'David Lee', job_role: 'Full Stack Developer', is_active: false, session_status: 'completed', overall_score: 9.0, created_at: new Date().toISOString() },
    { id: 'c5', email: 'emma@example.com', full_name: 'Emma Davis', job_role: 'Data Scientist', is_active: true, session_status: 'pending', overall_score: null, created_at: new Date().toISOString() },
    { id: 'c6', email: 'frank@example.com', full_name: 'Frank Wilson', job_role: 'Product Manager', is_active: true, session_status: 'not_started', overall_score: null, created_at: new Date().toISOString() },
  ],

  'POST /admin/candidates': (body) => ({
    id: 'c_new_' + Date.now(),
    ...body,
    role: 'candidate',
    is_active: true,
    session_status: 'not_started',
    created_at: new Date().toISOString(),
  }),

  // Interviews
  'GET /admin/interviews': () => [
    {
      id: 'i1', title: 'Senior React Developer Interview', job_role: 'React Developer',
      difficulty: 'hard', skills: ['React', 'TypeScript', 'Redux', 'GraphQL'],
      total_time_minutes: 45, assigned_candidates: ['c1', 'c4'],
      questions: [
        { question_id: 'q1', text: 'Explain React\'s reconciliation algorithm and how the virtual DOM differs from the real DOM.', type: 'technical', time_limit_seconds: 180, order: 1 },
        { question_id: 'q2', text: 'How do you optimize performance in a large React application?', type: 'technical', time_limit_seconds: 150, order: 2 },
        { question_id: 'q3', text: 'Describe a time you led a complex frontend architecture decision.', type: 'behavioral', time_limit_seconds: 120, order: 3 },
      ],
      created_at: new Date().toISOString(),
    },
    {
      id: 'i2', title: 'Backend Python Engineer', job_role: 'Python Developer',
      difficulty: 'medium', skills: ['FastAPI', 'PostgreSQL', 'Docker', 'Redis'],
      total_time_minutes: 30, assigned_candidates: ['c2'],
      questions: [
        { question_id: 'q4', text: 'Explain the GIL in Python and its implications for multi-threading.', type: 'technical', time_limit_seconds: 150, order: 1 },
        { question_id: 'q5', text: 'How would you design a scalable REST API with FastAPI?', type: 'technical', time_limit_seconds: 180, order: 2 },
      ],
      created_at: new Date().toISOString(),
    },
  ],

  'POST /admin/interviews': (body) => ({
    id: 'i_new_' + Date.now(),
    ...body,
    assigned_candidates: [],
    created_at: new Date().toISOString(),
  }),

  // AI generate questions
  'POST /ai/generate-questions': (body) => ({
    questions: [
      { question_id: 'gq1', text: `What are the core principles of ${body?.job_role || 'software'} development you follow daily?`, type: 'technical', time_limit_seconds: 120, order: 1 },
      { question_id: 'gq2', text: `Explain a challenging problem you solved as a ${body?.job_role || 'developer'}.`, type: 'behavioral', time_limit_seconds: 150, order: 2 },
      { question_id: 'gq3', text: 'How do you approach debugging a production issue under pressure?', type: 'situational', time_limit_seconds: 120, order: 3 },
      { question_id: 'gq4', text: `Describe your experience with ${(body?.skills || ['modern technologies'])[0]}.`, type: 'technical', time_limit_seconds: 120, order: 4 },
      { question_id: 'gq5', text: 'How do you stay updated with industry trends and new technologies?', type: 'behavioral', time_limit_seconds: 90, order: 5 },
    ],
    count: 5,
  }),

  // Sessions monitoring
  'GET /admin/sessions': () => [
    { id: 's1', candidate_name: 'Alice Johnson', candidate_email: 'alice@example.com', interview_title: 'Senior React Developer Interview', job_role: 'React Developer', status: 'completed', overall_score: 8.5, tab_switches: 0, cheating_flags: [], started_at: new Date(Date.now() - 3600000).toISOString(), completed_at: new Date().toISOString() },
    { id: 's2', candidate_name: 'Bob Smith', candidate_email: 'bob@example.com', interview_title: 'Backend Python Engineer', job_role: 'Python Developer', status: 'in_progress', overall_score: null, tab_switches: 1, cheating_flags: ['tab_switch'], started_at: new Date(Date.now() - 900000).toISOString(), completed_at: null },
    { id: 's3', candidate_name: 'Carol White', candidate_email: 'carol@example.com', interview_title: 'Senior React Developer Interview', job_role: 'React Developer', status: 'flagged', overall_score: 4.1, tab_switches: 3, cheating_flags: ['tab_switch', 'fullscreen_exit'], started_at: new Date(Date.now() - 7200000).toISOString(), completed_at: new Date(Date.now() - 3600000).toISOString() },
    { id: 's4', candidate_name: 'David Lee', candidate_email: 'david@example.com', interview_title: 'Senior React Developer Interview', job_role: 'React Developer', status: 'completed', overall_score: 9.0, tab_switches: 0, cheating_flags: [], started_at: new Date(Date.now() - 86400000).toISOString(), completed_at: new Date(Date.now() - 82800000).toISOString() },
  ],

  // Reports
  'GET /admin/reports': () => [
    {
      id: 'r1', session_id: 's1', candidate_id: 'c1', candidate_name: 'Alice Johnson', job_role: 'React Developer',
      overall_score: 8.5, answers_count: 5, time_taken_minutes: 38, tab_switches: 0, cheating_flags: [],
      strengths: ['Deep understanding of React internals', 'Excellent communication skills', 'Strong problem-solving approach'],
      weaknesses: ['Could improve on system design depth', 'Testing strategies need more focus'],
      category_scores: { relevance: 9.0, technical_accuracy: 8.5, communication: 8.8, confidence: 7.8 },
      ai_summary: 'Alice demonstrated an impressive command of React concepts and modern frontend architecture. Her answers were well-structured and showed real-world experience. She is a strong candidate for a senior role.',
      generated_at: new Date().toISOString(),
    },
    {
      id: 'r4', session_id: 's4', candidate_id: 'c4', candidate_name: 'David Lee', job_role: 'Full Stack Developer',
      overall_score: 9.0, answers_count: 5, time_taken_minutes: 42, tab_switches: 0, cheating_flags: [],
      strengths: ['Exceptional technical depth', 'Proactive problem solver', 'Strong system design skills'],
      weaknesses: ['Could expand on team collaboration examples'],
      category_scores: { relevance: 9.2, technical_accuracy: 9.5, communication: 8.5, confidence: 8.8 },
      ai_summary: 'David performed exceptionally well across all areas. His technical accuracy was near-perfect and he showed clear leadership potential. Highly recommended for the position.',
      generated_at: new Date().toISOString(),
    },
    {
      id: 'r3', session_id: 's3', candidate_id: 'c3', candidate_name: 'Carol White', job_role: 'DevOps Engineer',
      overall_score: 4.1, answers_count: 4, time_taken_minutes: 22, tab_switches: 3, cheating_flags: ['tab_switch', 'fullscreen_exit'],
      strengths: ['Basic knowledge of Docker', 'Willingness to learn'],
      weaknesses: ['Incomplete answers to technical questions', 'Limited experience with CI/CD pipelines', 'Integrity concerns due to violations'],
      category_scores: { relevance: 4.5, technical_accuracy: 3.8, communication: 4.2, confidence: 3.9 },
      ai_summary: 'Carol\'s performance was below expectations. Multiple integrity violations were detected. The technical answers lacked depth. Further evaluation is recommended.',
      generated_at: new Date().toISOString(),
    },
  ],

  // Candidate interview
  'GET /candidate/interview': () => ({
    id: 'i1', title: 'Frontend Developer Interview', job_role: 'React Developer',
    difficulty: 'medium', skills: ['React', 'JavaScript'],
    total_time_minutes: 20, session_status: 'pending', session_id: 'mock-session-1',
    questions: [
      { question_id: 'q1', text: 'Explain the difference between controlled and uncontrolled components in React.', type: 'technical', time_limit_seconds: 120, order: 1 },
      { question_id: 'q2', text: 'What is the purpose of the useEffect hook? Give an example use case.', type: 'technical', time_limit_seconds: 120, order: 2 },
      { question_id: 'q3', text: 'Describe a challenging project you worked on and how you overcame obstacles.', type: 'behavioral', time_limit_seconds: 150, order: 3 },
    ],
  }),

  'POST /candidate/session/start': () => ({ session_id: 'mock-session-1', status: 'in_progress' }),
  'POST /candidate/session/answer': () => ({ message: 'Answer submitted', evaluation: { score: 7.5, feedback: 'Good answer with clear examples.', relevance: 8, technical_accuracy: 7, communication: 7.5, confidence: 7 } }),
  'POST /candidate/session/flag': () => ({ tab_switches: 1, auto_submit: false }),
  'POST /candidate/session/complete': () => ({
    overall_score: 7.8, candidate_name: 'John Doe', job_role: 'React Developer',
    strengths: ['Clear communication', 'Good React knowledge', 'Structured responses'],
    weaknesses: ['Could improve on advanced patterns'],
    category_scores: { relevance: 8.0, technical_accuracy: 7.5, communication: 8.0, confidence: 7.5 },
    ai_summary: 'John performed well in this interview, demonstrating solid React fundamentals and good communication skills. He is a competitive candidate for the role.',
    tab_switches: 0, status: 'completed',
  }),
}

// Match URL to a mock key
export function findMock(method, url) {
  const key = `${method.toUpperCase()} ${url}`
  // Exact match first
  if (mockResponses[key]) return mockResponses[key]
  // Prefix match (for dynamic routes like /admin/reports/someId/pdf)
  for (const k of Object.keys(mockResponses)) {
    const [m, u] = k.split(' ')
    if (method.toUpperCase() === m && url.startsWith(u)) return mockResponses[k]
  }
  return null
}
