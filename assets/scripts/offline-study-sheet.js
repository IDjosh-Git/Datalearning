const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

export function renderStudySheet(course, week, lesson) {
  const title = escapeHtml(course + ' · Week ' + week + ' · ' + lesson.title);
  const sections = [
    ['Learning goal', lesson.outcome],
    ['Worked example', lesson.example],
    ['Practice exercise', lesson.exercise],
    ['Common pitfall', lesson.pitfall]
  ].map(([heading, content]) => '<section><h2>' + heading + '</h2><p>' + escapeHtml(content) + '</p></section>').join('');
  const questions = lesson.questions.map((question, index) => {
    const choices = question.choices.map((choice, choiceIndex) => {
      const correct = choiceIndex === question.answer ? ' data-correct' : '';
      return '<label><input type="radio" name="q-' + index + '" required' + correct + '> ' + escapeHtml(choice) + '</label>';
    }).join('');
    return '<fieldset><legend>' + escapeHtml(question.q) + '</legend>' + choices +
      '<p hidden class="feedback"><strong></strong> ' + escapeHtml(question.why) +
      ' Correct answer: ' + escapeHtml(question.choices[question.answer]) + '</p></fieldset>';
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${title} | DataLearning</title>
<style>
:root{color-scheme:light dark}body{margin:0;font:1rem/1.55 system-ui,sans-serif}
main{max-inline-size:65ch;margin:auto;padding:1rem}p{white-space:pre-wrap;overflow-wrap:anywhere}
fieldset{margin:1rem 0;min-inline-size:0;border:1px solid currentColor;border-radius:.5rem}
legend{font-weight:700}label{display:flex;align-items:center;gap:.5rem;min-block-size:2.75rem}
button{min-block-size:2.75rem;padding:.5rem 1rem;font:inherit}button:focus-visible,input:focus-visible{outline:3px solid currentColor;outline-offset:3px}
</style>
</head>
<body><main><h1>${title}</h1>
<p>Open this file in your browser to review and practise offline. Keep the file for personal study. Scores are for self-checking only and do not sync to your account.</p>
${sections}
<section aria-labelledby="practice"><h2 id="practice">Knowledge check</h2>
<form id="quiz">${questions}
<button type="submit">Check answers</button>
<button type="reset">Try again</button>
<p id="score" role="status"></p>
</form></section>
</main>
<script>
  const form = document.getElementById('quiz');
  const score = document.getElementById('score');
  const questions = [...form.querySelectorAll('fieldset')];
  form.addEventListener('submit', event => {
    event.preventDefault();
    let correct = 0;
    for (const question of questions) {
      const good = Boolean(question.querySelector('input[data-correct]:checked'));
      if (good) correct++;
      const feedback = question.querySelector('.feedback');
      feedback.querySelector('strong').textContent = good ? 'Correct.' : 'Review this answer.';
      feedback.hidden = false;
    }
    score.textContent = correct + ' of ' + questions.length + ' correct.';
  });
  const clear = () => {
    score.textContent = '';
    for (const feedback of form.querySelectorAll('.feedback')) feedback.hidden = true;
  };
  form.addEventListener('change', clear);
  form.addEventListener('reset', clear);
</script>
</body></html>`;
}
