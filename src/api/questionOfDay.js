import AsyncStorage from '@react-native-async-storage/async-storage';
import client from './client';
import { absoluteMediaUrl } from '../utils/mediaUrl';
import { DAILY_QUESTIONS } from '../features/home/data/dailyQuestions';

/**
 * Question of the day.
 *
 * ASSUMED backend contract (not live yet, nothing in the API serves it):
 *   GET  /questions/today          -> Question
 *   POST /questions/:id/vote       { optionId } -> Question
 *   Question = { id, question, totalVotes, myVote, options: [{ id, name, where,
 *                regionKey, imageUrl, votes }] }
 * Until it exists (404 or network error) the app uses the bundled questions
 * in features/home/data/dailyQuestions.js and keeps your vote on the device.
 *
 * The streak is kept on the device either way: { count, lastDay }.
 */
const STORE_KEY = 'qotd:v1';

/** Local calendar day as YYYY-MM-DD (the question changes at local midnight). */
export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const dayNumber = (d = new Date()) =>
  Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

async function readStore() {
  try {
    return JSON.parse((await AsyncStorage.getItem(STORE_KEY)) || '{}');
  } catch {
    return {};
  }
}

const writeStore = (s) => AsyncStorage.setItem(STORE_KEY, JSON.stringify(s)).catch(() => {});

const fromServer = (q) => ({
  ...q,
  source: 'server',
  options: (q.options || []).map((o) => ({
    ...o,
    image: o.imageUrl ? { uri: absoluteMediaUrl(o.imageUrl) } : null,
  })),
});

function localQuestion(myVote) {
  const q = DAILY_QUESTIONS[dayNumber() % DAILY_QUESTIONS.length];
  const options = q.options.map((o) => ({
    ...o,
    votes: o.seedVotes + (myVote === o.id ? 1 : 0),
  }));
  return {
    id: `${q.id}:${dayKey()}`,
    question: q.question,
    options,
    totalVotes: options.reduce((n, o) => n + o.votes, 0),
    myVote: myVote || null,
    source: 'local',
  };
}

const isMissing = (e) => !e?.response || e.response.status === 404;

/** Today's question plus your streak. */
export async function getQuestionOfDay() {
  const store = await readStore();
  let q;
  try {
    q = fromServer((await client.get('/questions/today')).data);
  } catch (e) {
    if (!isMissing(e)) throw e;
    const id = localQuestion().id;
    q = localQuestion(store.votes?.[id]);
  }
  return { question: q, streak: currentStreak(store.streak) };
}

/** Cast a vote; returns the updated question and streak. */
export async function voteQuestion(question, optionId) {
  const store = await readStore();
  let q;
  if (question.source === 'server') {
    q = fromServer(
      (await client.post(`/questions/${encodeURIComponent(question.id)}/vote`, { optionId })).data
    );
  } else {
    store.votes = { [question.id]: optionId }; // only today's vote matters
    q = localQuestion(optionId);
  }
  store.streak = bumpStreak(store.streak);
  await writeStore(store);
  return { question: q, streak: currentStreak(store.streak) };
}

/** Days in a row, counting today or yesterday as the last vote; else 0. */
function currentStreak(s) {
  if (!s?.lastDay) return { count: 0, votedToday: false };
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  if (s.lastDay === today) return { count: s.count, votedToday: true };
  if (s.lastDay === yesterday) return { count: s.count, votedToday: false };
  return { count: 0, votedToday: false };
}

function bumpStreak(s) {
  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  if (s?.lastDay === today) return s;
  return { count: s?.lastDay === yesterday ? s.count + 1 : 1, lastDay: today };
}
