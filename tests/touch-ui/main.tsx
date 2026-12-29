// Trial page for the touchUi prototype. Not part of the published package.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../dist/styles.css';
import './page.css';
import { CodeShoebox } from '../../components/CodeShoebox';
import { serializeFileBundle } from '../../runtime/fileBundle';
import { themes } from '../../theme';
import type { EnvironmentMode, ThemeMode, TouchUi } from '../../types';

const lessons: Record<string, { label: string; mode: EnvironmentMode; task: string; code: string }> = {
  console: {
    label: 'JavaScript',
    mode: 'node-js',
    task: 'Write a function that greets a student by name, then call it with your own name.',
    code: 'const students = ["Ada", "Grace"];\n\nfunction greet(name) {\n  return `Hello, ${name}!`;\n}\n\nstudents.forEach((student) => {\n  console.log(greet(student));\n});\n',
  },
  page: {
    label: 'Web page',
    mode: 'html-css-js',
    task: 'Add a second button that takes one away from the count.',
    code: serializeFileBundle({
      'index.html': '<!DOCTYPE html>\n<html>\n<head>\n  <title>Counter</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1 id="count">0</h1>\n  <button id="add">Add one</button>\n  <script src="script.js"></script>\n</body>\n</html>',
      'style.css': 'body {\n  font-family: sans-serif;\n  text-align: center;\n}\n\nbutton {\n  padding: 12px 20px;\n  font-size: 18px;\n}',
      'script.js': 'const count = document.querySelector("#count");\nconst add = document.querySelector("#add");\nlet total = 0;\n\nadd.addEventListener("click", () => {\n  total = total + 1;\n  count.textContent = total;\n});',
    }),
  },
};

const params = new URLSearchParams(window.location.search);

function Trial() {
  const [touchUi, setTouchUi] = useState<TouchUi>((params.get('touch') as TouchUi | null) ?? 'always');
  const [lesson, setLesson] = useState(params.get('lesson') === 'page' ? 'page' : 'console');
  const [codes, setCodes] = useState<Record<string, string>>({});
  const { mode, task, code } = lessons[lesson];
  const themeMode: ThemeMode = params.get('theme') === 'dark' ? 'dark' : 'light';

  return (
    <main>
      <h1>Code Shoebox on touch</h1>
      <div className="choices" role="group" aria-label="Layout">
        <button aria-pressed={touchUi === 'always'} onClick={() => setTouchUi('always')}>Touch layout</button>
        <button aria-pressed={touchUi === 'off'} onClick={() => setTouchUi('off')}>Current layout</button>
      </div>
      <div className="choices" role="group" aria-label="Lesson">
        {Object.entries(lessons).map(([id, item]) => (
          <button key={id} aria-pressed={lesson === id} onClick={() => setLesson(id)}>{item.label}</button>
        ))}
      </div>
      <p>{task}</p>
      <div className="sandbox">
        <CodeShoebox
          key={`${touchUi}-${lesson}`}
          touchUi={touchUi}
          code={codes[lesson] ?? code}
          onCodeChange={next => setCodes(previous => ({ ...previous, [lesson]: next }))}
          environmentMode={mode}
          theme={themes[0]}
          themeMode={themeMode}
        />
      </div>
      <p>Lesson text continues here, so you can check that scrolling past the editor still works.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Trial />);
