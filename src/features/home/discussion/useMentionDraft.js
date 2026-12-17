import { useCallback, useMemo, useRef, useState } from 'react';

const TRAILING_AT = /(^|\s)@([\w.]{0,30})$/; // "@ri" being typed at the end
const MAX_SUGGESTIONS = 5;

/**
 * The comment box's text plus who it @mentions. Typing "@ri" suggests
 * people already in this thread; picking one writes "@riya " and remembers
 * her id. "Reply" on a comment starts the text with "@name ". Only mentions
 * still written in the text are sent.
 */
export function useMentionDraft(comments, meId) {
  const [text, setText] = useState('');
  const [tagged, setTagged] = useState([]); // [{ _id, label }]
  const inputRef = useRef(null);

  // Everyone who has commented here (newest first), once each, not me.
  const people = useMemo(() => {
    const seen = new Map();
    for (const c of comments) {
      const u = c.user;
      if (!u?._id || String(u._id) === String(meId) || seen.has(u._id)) continue;
      seen.set(u._id, { _id: u._id, label: u.handle || u.name, name: u.name, avatar: u.avatar });
    }
    return [...seen.values()];
  }, [comments, meId]);

  const typing = TRAILING_AT.exec(text);
  const suggestions = useMemo(() => {
    if (!typing) return [];
    const q = typing[2].toLowerCase();
    return people
      .filter((p) => p.label.toLowerCase().startsWith(q) || p.name.toLowerCase().startsWith(q))
      .slice(0, MAX_SUGGESTIONS);
  }, [typing, people]);

  const remember = (person) =>
    setTagged((cur) =>
      cur.some((t) => t._id === person._id)
        ? cur
        : [...cur, { _id: person._id, label: person.label }]
    );

  const pick = useCallback((person) => {
    setText((t) => t.replace(TRAILING_AT, (_m, pre) => `${pre}@${person.label} `));
    remember(person);
  }, []);

  const replyTo = useCallback((user) => {
    if (!user?._id) return;
    const person = { _id: user._id, label: user.handle || user.name };
    setText((t) => (t.includes(`@${person.label}`) ? t : `@${person.label} ${t}`.trimStart()));
    remember(person);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  /** The mentions to send: only those still in the text. */
  const mentionIds = () =>
    tagged
      .filter((t) => text.toLowerCase().includes(`@${t.label.toLowerCase()}`))
      .map((t) => t._id);

  const clear = () => {
    setText('');
    setTagged([]);
  };

  return { text, setText, suggestions, pick, replyTo, mentionIds, clear, inputRef };
}
