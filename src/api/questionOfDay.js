import AsyncStorage from '@react-native-async-storage/async-storage';
import client from './client';
import { DAILY_QUESTIONS } from '../features/home/data/dailyQuestions';
import { hasSession } from './tokenStore';
import { photoFor } from './placeFacts';

/**
 * Question of the day.
 *
 * Backend (globist-backend src/modules/daily), new question every day at 6 AM IST:
 *   GET  /questions/today          -> Question
 *   POST /questions/:id/vote       { optionId } -> Question   (signed in; one vote per account)
 *   Question = { id, day, question, totalVotes, myVote, streak, options: [{ id, name,
 *                where, regionKey, imageUrl, imageKey, votes }] }
 * Signed in, your vote and streak live on your account (streak comes back
 * as { count, votedToday }). As a guest you see the live counts, your vote
 * is added on the device only, and the streak is kept on the device.
 * Offline or on an older server, the app uses the bundled questions in
 * features/home/data/dailyQuestions.js.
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

const bundledOptionImage = (id) =>
  DAILY_QUESTIONS.flatMap((q) => q.options).find((o) => o.id === id)?.image || null;

const fromServer = (q) => ({
  ...q,
  source: 'server',
  options: (q.options || []).map((o) => ({
    ...o,
    image: photoFor(o.imageUrl, o.imageKey) || bundledOptionImage(o.id),
  })),
});

// A guest's vote, counted on top of the live totals (one per question per day).
const guestKey = (q) => `${q.id}:${q.day || dayKey()}`;
const withVote = (q, optionId) => ({
  ...q,
  myVote: optionId,
  totalVotes: q.totalVotes + 1,
  options: q.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)),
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
  try {
    const { data } = await client.get('/questions/today');
    let q = fromServer(data);
    if (data.streak) return { question: q, streak: data.streak }; // signed in
    const guestVote = store.votes?.[guestKey(q)];
    if (guestVote && !q.myVote) q = withVote(q, guestVote);
    return { question: q, streak: currentStreak(store.streak) };
  } catch (e) {
    if (!isMissing(e)) throw e;
    const id = localQuestion().id;
    return { question: localQuestion(store.votes?.[id]), streak: currentStreak(store.streak) };
  }
}

/** Cast a vote; returns the updated question and streak. */
export async function voteQuestion(question, optionId) {
  const store = await readStore();
  let q;
  if (question.source === 'server' && hasSession()) {
    try {
      const { data } = await client.post(`/questions/${encodeURIComponent(question.id)}/vote`, {
        optionId,
      });
      return { question: fromServer(data), streak: data.streak };
    } catch (e) {
      // The 6 AM switch happened while the card was open: show today's question.
      if (e?.response?.status === 409) return getQuestionOfDay();
      if (e?.response?.status !== 401) throw e;
      // Signed out meanwhile: count it as a guest vote below.
    }
  }
  if (question.source === 'server') {
    store.votes = { [guestKey(question)]: optionId };
    q = withVote(question, optionId);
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
