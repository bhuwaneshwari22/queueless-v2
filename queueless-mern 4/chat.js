// Ready-made answers built from live queue data, so they work without any AI key
const shortest = c => [...c.queues].sort((a, b) => a.wait - b.wait)[0];
const noToken = 'You do not have an active token. ';
const join = 'Choose a doctor, select "I am at the clinic now", enter your name and press Confirm.';

const FAQ = [
  ['wait', 'How long is my wait?', /how long|wait(ing)? time|my wait|estimate/, ({ me, queue }) =>
    !me ? `${noToken}A new patient joining ${queue.name} now would wait about ${queue.wait} min.`
    : me.status === 'called' ? "It's your turn now. Please go to the counter."
    : me.status === 'booked' ? `Your appointment is on ${me.day} at ${me.time}. Your live wait appears after you check in.`
    : `About ${me.wait} min, with ${me.ahead} ahead of you.`],
  ['ahead', 'How many are ahead of me?', /ahead|before me|my (position|turn)/, ({ me, queue }) =>
    !me ? `${noToken}${queue.count} people are waiting for ${queue.name}.`
    : me.status === 'waiting' ? `${me.ahead} waiting ahead of you for ${me.doctor}.`
    : me.status === 'called' ? "No one. It's your turn." : 'You join the queue after you check in.'],
  ['token', 'What is my token number?', /my (token|number)/, ({ me }) =>
    !me ? noToken + join : me.number ? `Your token number is ${me.number} (${me.doctor}).`
    : 'You get a token number when you check in on the day of your appointment.'],
  ['serving', 'Which token is being served?', /serving|served|current token/, ({ queue }) =>
    queue.serving ? `${queue.name} is now serving token ${queue.serving}.` : `No one is at ${queue.name}'s counter right now.`],
  ['shortest', 'Which doctor has the shortest wait?', /short(est)?|fastest|which doctor/, c =>
    `${shortest(c).name}, about ${shortest(c).wait} min. ` +
    c.queues.map(q => `${q.name}: ${q.count} waiting`).join(', ') + '.'],
  ['join', 'How do I get a token?', /(get|take|join).*(token|queue)/, () => join],
  ['book', 'How do I book an appointment?', /book|appointment|slot/, () =>
    'Choose "Book an appointment", pick a date and a time from 09:00 to 16:45 (every 15 minutes), enter your name and press Confirm.'],
  ['checkin', 'How do I check in?', /check.?in|arrived/, () =>
    'On the day of your appointment, open this page at the clinic and press "I have arrived".'],
  ['cancel', 'How do I cancel my visit?', /cancel|leave/, () =>
    'Press "Cancel my visit". This is available until you are called.'],
  ['alerts', 'Will I get an alert?', /alert|notif/, () =>
    'Press "Turn on alerts" and allow notifications. Keep this page open to be told when your turn is near.'],
  ['privacy', 'Who sees my reason for visit?', /privacy|who (can )?see|my reason/, () =>
    'Clinic staff can see it, and it may be processed by an AI service. It is optional.'],
  ['emergency', 'What if it is an emergency?', /emergency|chest pain|breath|bleeding|unconscious|faint/, () =>
    'Tell the clinic staff now and do not wait for your token. If you are not at the clinic, call 112.'],
].map(([id, label, match, answer]) => ({ id, label, match, answer }));

exports.list = FAQ.map(({ id, label }) => ({ id, label }));
exports.byId = id => FAQ.find(f => f.id === id);
// Emergency is checked first so it always wins
exports.byText = text => {
  const t = text.toLowerCase();
  return [FAQ.at(-1), ...FAQ].find(f => f.match.test(t));
};
