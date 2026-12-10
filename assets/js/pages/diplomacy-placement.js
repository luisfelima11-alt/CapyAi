(() => {
  'use strict';
  const questions = {
  "Q": [
    [
      "“I ___ here since 2024.”",
      [
        "live",
        "have lived",
        "had live",
        "am live"
      ]
    ],
    [
      "You missed the last sentence on a call. What sounds most natural?",
      [
        "Say me again.",
        "What you said?",
        "I’m afraid I missed the last part. Could you say it again?",
        "I don’t listen you."
      ]
    ],
    [
      "“The report was due on Tuesday, but the client agreed to ___ the deadline until Friday.”",
      [
        "extend",
        "enlarge",
        "increase",
        "grow"
      ]
    ],
    [
      "“I’ll send you the latest version as soon as I ___ the final figures.”",
      [
        "will get",
        "got",
        "would get",
        "get"
      ]
    ],
    [
      "“We’re still looking ___ the issue. I’ll give you an update by noon.”",
      [
        "up",
        "into",
        "after",
        "out"
      ]
    ],
    [
      "You see a problem with a colleague’s suggestion. Which reply fits best?",
      [
        "I see your point, but I’m concerned about the cost.",
        "I oppose you and the idea is wrong.",
        "I am not agree because it expensive.",
        "I see your point, so there is no drawback."
      ]
    ],
    [
      "“If we’d known how long the review would take, we ___ it earlier.”",
      [
        "would start",
        "would have started",
        "will have started",
        "have started"
      ]
    ],
    [
      "“Some details are still missing. ___, we have enough information to make a first decision.”",
      [
        "Because",
        "Unless",
        "Despite",
        "Nevertheless"
      ]
    ],
    [
      "Which sentence gives the clearest promise?",
      [
        "I’ll try to update you when I can.",
        "I had better update at some time.",
        "I’ll confirm the new delivery date by 3 p.m. today.",
        "The date will possibly be updated."
      ]
    ],
    [
      "“Can you take over the morning shift?” What does the speaker mean?",
      [
        "Can you cover the shift instead of me?",
        "Can you cancel the shift?",
        "Can you make the shift longer?",
        "Can you arrive after the shift starts?"
      ]
    ]
  ],
  "texts": [
    [
      "A team message",
      "Hi team, Thursday’s training has moved from Room 2 to Room 5. It still starts at 10 a.m. Please bring your laptop. If you can’t join in person, ask Elena for the video link before Wednesday afternoon. We’ll send the slides after the training, but we won’t record the session."
    ],
    [
      "An internal proposal",
      "Over the past month, most complaints about our support service came in after 4 p.m. Adding another person to the late shift might reduce waiting time, but it would increase costs before we know whether the increase in demand is permanent. Another option is to move one person from the morning shift without hiring anyone. The morning is quieter on average, though on Mondays the team is already at full capacity. I suggest trying the switch from Tuesday to Thursday for two weeks. Let’s track waiting times in both shifts. If the morning queues get longer, we’ll reconsider before making a permanent change."
    ]
  ],
  "read": [
    "Where and when is the training now?",
    "What should Paula bring?",
    "What can she do if she cannot attend in person, and by when?",
    "Can she watch a recording afterward? What will be available instead?",
    "What problem is the team trying to address?",
    "Why does the writer prefer a trial instead of hiring immediately?",
    "Why isn’t Monday included in the trial?",
    "What does the writer suggest doing if late waiting times fall but morning queues grow? Why does that matter?"
  ],
  "listenq": [
    "What is the new time for the delivery?",
    "What should the team do with urgent orders?",
    "Which option does the second speaker recommend, and what drawback do they acknowledge?",
    "What condition would make the speaker abandon that option?"
  ],
  "writes": [
    "Work message (45–65 words). You won’t finish a task by 2 p.m. because you’re waiting for information. Tell a colleague what happened, propose a new time, and say what you can send today even if the information doesn’t arrive.",
    "Recommendation (90–120 words). Your team has one hour to improve how it works. Option A is a short live training session; option B is a written guide people can refer to later. Recommend one, explain an advantage of each, address a drawback of your choice, and suggest how to check whether it worked."
  ],
  "speaks": [
    "Workday (about one minute). Tell me what you usually do at work and describe one task you’ve handled recently. What did you do first? What did you do when you needed help?",
    "Role-play (2–3 minutes). We work together. I ask you to complete something urgent, but you already have another priority. Ask a question, explain the problem, and negotiate a workable solution. I may change one detail."
  ],
  "interests": [
    "What do you do for work? What does a typical workday look like?",
    "Where would better English help most? Pick up to three: calls, meetings, customers, colleagues, emails, training, interviews, or other. Give one example without naming anyone.",
    "What kind of music do you love? List up to three artists or songs you would enjoy using in a lesson.",
    "What TV shows or films do you like? List up to three. Do you usually watch with subtitles? In which language?",
    "What else would make your lessons interesting? Think of hobbies, travel, or anything you enjoy learning about.",
    "How much time can you realistically practise outside class? What would make you say, “This course is working for me?”"
  ]
};
  const form = document.getElementById('dp-form');
  if (!form) return;
  const panel = document.getElementById('placement');
  const details = document.getElementById('dp-details');
  const login = document.getElementById('dp-login');
  const authMessage = document.getElementById('dp-auth');

  function add(parent, tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    parent.append(element);
    return element;
  }

  function block(title, intro) {
    const section = add(form, 'section', '', 'dp-block');
    add(section, 'h3', title);
    if (intro) add(section, 'p', intro);
    return section;
  }

  function written(section, key, prompt, required, long = false) {
    const wrapper = add(section, 'div', '', 'dp-written');
    const label = add(wrapper, 'label', key + '. ' + prompt);
    const field = add(wrapper, 'textarea');
    field.id = 'dp-' + key.replace(/\s/g, '-');
    field.name = key;
    field.rows = long ? 7 : 3;
    field.maxLength = long ? 1300 : 420;
    field.required = required;
    label.htmlFor = field.id;
  }

  function build() {
    add(form, 'p', 'Answer in English, without a translator or AI. Use fictional examples if you prefer. Do not include company, customer, or colleague names. Allow about 35–45 minutes, plus a short conversation.', 'dp-intro');
    const vocabulary = block('A. English in everyday work', 'Choose one option in each question.');
    questions.Q.forEach(([prompt, options], i) => {
      const key = 'Q' + (i + 1);
      const group = add(vocabulary, 'fieldset', '', 'dp-question');
      add(group, 'legend', (i + 1) + '. ' + prompt);
      options.forEach((option, j) => {
        const item = add(group, 'label', '', 'dp-option');
        const input = add(item, 'input');
        input.type = 'radio';
        input.name = key;
        input.required = true;
        input.value = 'ABCD'[j] + '. ' + option;
        add(item, 'span', input.value);
      });
    });

    const reading = block('B. Reading', 'Answer briefly in English, in your own words where possible.');
    questions.texts.forEach(([title, text], i) => {
      const passage = add(reading, 'div', '', 'dp-passage');
      add(passage, 'h4', title);
      add(passage, 'p', text);
      questions.read.slice(i * 4, i * 4 + 4).forEach((q, j) => written(reading, 'Q' + (11 + i * 4 + j), q, true));
    });

    const listening = block('C. Listening with your teacher', 'Optional on your first submission. Your teacher will read two short messages; listen twice and answer briefly.');
    questions.listenq.forEach((q, i) => written(listening, 'Q' + (19 + i), q, false));

    const writing = block('D. Writing', 'Complete both workplace tasks.');
    questions.writes.forEach((q, i) => written(writing, 'Q' + (23 + i), q, true, true));

    const speaking = block('E. Speaking with your teacher', 'Do these two activities live. No written answers are needed.');
    questions.speaks.forEach((q, i) => add(speaking, 'p', (25 + i) + '. ' + q));
    const interests = block('Quick Start: your goals and interests', 'These questions are optional and are not scored.');
    questions.interests.forEach((q, i) => written(interests, 'Interest ' + (i + 1), q, false));

    const submit = add(form, 'button', 'Send to my teacher', 'dp-submit');
    submit.type = 'submit';
    const status = add(form, 'p', '', 'dp-submit-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || !form.reportValidity()) return;
      const entries = [...new FormData(form)]
        .map(([key, value]) => [key, String(value).trim()]).filter(([, value]) => value);
      for (const field of form.querySelectorAll('textarea[required]')) {
        if (field.value.trim()) continue;
        field.setCustomValidity('Please enter a response.');
        field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
        field.reportValidity();
        return;
      }
      submit.disabled = true;
      status.textContent = 'Sending…';
      try {
        const res = await fetch('/api/homework', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lessonId: 'diplomacy_placement', lessonTitle: 'English for Diplomacy · Placement & Quick Start',
            answers: Object.fromEntries(entries), xp: 0,
          }),
        });
        if (res.status === 401 || res.status === 403) {
          status.textContent = 'Your session expired. Sign in in another tab before trying again. Leave this tab open to keep your answers.';
          return;
        }
        if (!res.ok || (await res.json()).success !== true) throw new Error('submission failed');
        status.textContent = 'Sent. Your teacher can review your answers. You can now open Lesson 1 below.';
        Array.from(form.elements).forEach(element => { element.disabled = true; });
        submit.textContent = 'Form sent';
      } catch {
        status.textContent = 'Your answers were not confirmed as sent. Please try again; your entries are still here.';
      } finally {
        if (submit.textContent !== 'Form sent') submit.disabled = false;
      }
    });
  }

  async function start() {
    let account;
    try { account = await window.Auth?.ready(); }
    catch { authMessage.textContent = 'We could not check your session. Reload and try again.'; return; }
    if (!account || account.role === 'guest') {
      authMessage.textContent = 'Sign in to send your answers privately to your teacher.';
      login.hidden = false;
      return;
    }
    authMessage.textContent = 'Your answers go to your teacher. This form does not change your course progress.';
    build();
    details.hidden = false;
    if (location.hash === '#placement') details.open = true;
    window.addEventListener('hashchange', () => {
      if (location.hash === '#placement') details.open = true;
    });
  }
  start();
})();
