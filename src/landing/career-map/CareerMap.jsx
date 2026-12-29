import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, BrainCircuit, GitFork, FlaskConical, FileCheck2, BookOpenCheck, PanelsTopLeft, FileText } from 'lucide-react';
import ScrollStack, { ScrollStackItem } from '../../shared/scroll-stack/ScrollStack';
import forest from './forest-example.json';
import './career-map.css';

const paths = [
  {
    role: 'Machine Learning Engineer',
    short: 'ML engineer',
    skills: ['Python', 'SQL', 'ML', 'Deployment'],
    project: 'Compare two classifiers',
    topic: 'Python lists',
  },
  {
    role: 'Backend Developer',
    short: 'Backend developer',
    skills: ['SQL', 'APIs', 'Git', 'System design'],
    project: 'Build a booking API',
    topic: 'SQL joins',
  },
  {
    role: 'Data Analyst',
    short: 'Data analyst',
    skills: ['SQL', 'Python', 'Statistics', 'Charts'],
    project: 'Analyze a sales dataset',
    topic: 'SQL filters',
  },
];

function Tag({ x, y, w = 128, text, fill = '#fffdf5', turn = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x={-w / 2 + 3} y="-19" width={w} height="44" rx="10" fill="#1a1921" />
      <rect x={-w / 2} y="-22" width={w} height="44" rx="10" fill={fill} stroke="#1a1921" strokeWidth="2" />
      <text x="0" y="6" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

function CareerPreview({ index, path }) {
  const [first, second, third] = path.skills;
  const examples = {
    'ML engineer': 'Compared two classifiers on held-out data and recorded where each made mistakes.',
    'Backend developer': 'Built a booking API and tested how it handles two requests for the same slot.',
    'Data analyst': 'Grouped sales by region in SQL and charted monthly changes in revenue.',
  };
  return (
    <figure className="journey-preview">
      <figcaption>Example · {path.short}</figcaption>
      {index === 4 ? (
        <>
          <strong>Skill Passport</strong>
          <div><span>{path.topic}</span><b>Reviewed</b></div>
          <div><span>{first} exercise</span><b>Passed</b></div>
          <div><span>{third}</span><b>Practise next</b></div>
        </>
      ) : index === 5 ? (
        <>
          <strong>Alex / Selected work</strong>
          <div className="journey-project">{path.project}</div>
          <div><span>{first} · {second}</span><b>Preview</b></div>
        </>
      ) : (
        <>
          <strong>Alex Chen</strong>
          <div><span>Skills</span><b>{first} · {second}</b></div>
          <p>{examples[path.short]}</p>
        </>
      )}
    </figure>
  );
}

function Diagram({ index, path }) {
  if (index >= 4) return <CareerPreview index={index} path={path} />;
  const correct = forest.points.filter(([, , pred, actual]) => pred === actual).length;
  const description = [
    path.short + ' skill map: ' + path.skills.join(', '),
    'An independent check branches into revision or applied practice.',
    'Random forest predictions on two-moon data. ' +
      correct +
      ' out of 60 held-out points classified correctly.',
    'Lab checks and a project defense feed the Skill Passport, résumé and portfolio.',
  ][index];
  return (
    <svg className="journey-art" viewBox="0 0 440 292" role="img" aria-label={description}>
      {index === 0 && (
        <>
          <path
            className="journey-line"
            d="M77 56C77 144 193 64 220 145S362 152 362 237 M362 56C362 140 242 68 220 145S77 154 77 237"
          />
          {path.skills.map((text, i) => (
            <Tag
              key={i}
              x={i % 2 ? 360 : 80}
              y={i < 2 ? 47 : 243}
              w={146}
              turn={i % 2 ? 3 : -3}
              text={text}
            />
          ))}
          <Tag x={220} y={145} w={205} text={path.short} fill="#dcff73" />
          <path
            d="M212 44l7-24 7 24 21 6-21 6-7 21-7-21-20-6z"
            fill="#ffcf72"
            stroke="currentColor"
            strokeWidth="2"
          />
        </>
      )}
      {index === 1 && (
        <>
          <path
            className="journey-line"
            d="M220 55V111M220 133V150Q220 173 196 173H104Q80 173 80 194V238M220 150Q220 173 244 173H340Q362 173 362 194V238"
          />
          <Tag x={220} y={35} w={164} text={path.topic} />
          <Tag x={220} y={117} w={200} text="Independent check" fill="#ffdf8c" />
          <Tag x={83} y={242} w={154} text="Review basics" fill="#ffb79e" />
          <Tag x={356} y={242} w={154} text="Try a project" fill="#d5fa75" />
          <text x="98" y="209">
            Retry
          </text>
          <text x="283" y="209">
            Pass
          </text>
        </>
      )}
      {index === 2 && (
        <>
          <rect
            x="18"
            y="10"
            width="404"
            height="260"
            rx="20"
            fill="#fffdf7"
            stroke="#18181b"
            strokeWidth="2"
          />
          {[90, 135, 180, 225].map((y) => (
            <path key={y} d={`M38 ${y}H402`} stroke="#dfddd5" />
          ))}
          <text x="39" y="44">
            Random forest
          </text>
          <Tag x={342} y={35} w={120} text={correct + ' / 60'} fill="#dbfa75" turn={3} />
          {forest.points.map(([a, b, p, t], i) => (
            <circle
              key={i}
              cx={174 + a * 103}
              cy={167 - b * 77}
              r={p === t ? 5 : 9}
              stroke="#19191b"
              strokeWidth={p === t ? 1 : 3}
              fill={p === t ? (t ? '#a692fe' : '#ff9c64') : '#fff'}
              style={{ '--wait': i * 12 + 'ms' }}
            />
          ))}
          <text x="39" y="251" style={{ fontSize: 15 }}>
            Predicted class by color · ○ missed point
          </text>
        </>
      )}
      {index === 3 && (
        <>
          <path
            className="journey-line"
            d="M105 53V76Q105 98 126 98H313Q335 98 335 76V53M220 98V244M97 237V213Q97 193 117 193H322Q343 193 343 215V240"
          />
          <Tag x={105} y={44} w={158} text="Lab checks" />
          <Tag x={335} y={44} w={168} text="Code defense" />
          <Tag x={220} y={145} w={210} text="Skill Passport" fill="#dbfa75" turn={-3} />
          <Tag x={97} y={244} w={143} text="Résumé" fill="#cfbfff" />
          <Tag x={343} y={244} w={143} text="Portfolio" fill="#a9e4ff" />
        </>
      )}
    </svg>
  );
}

export default function CareerMap() {
  const [path, pick] = useState(paths[0]);
  const section = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('arrived');
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.15 },
    );
    section.current.querySelectorAll('.journey-content').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const cards = [
    [
      BrainCircuit,
      'Mind map',
      'Start with a role.',
      `Start with ${path.skills[0]} and ${path.skills[1]}. Then explore ${path.skills[2]} and ${path.skills[3]}. Paste a job description in Launchpad to find gaps, then edit the order and pace of your plan.`,
      '#d2c3ff',
    ],
    [
      GitFork,
      'Decision tree',
      'Find the next lesson.',
      `Study ${path.topic}, then answer without hints. PRISM checks your answer and suggests a review or a harder problem. Then try a project. ${path.project}.`,
      '#aee6fb',
    ],
    [
      FlaskConical,
      'Model lab',
      'Test an AI suggestion.',
      `Qwen suggested a random forest with 20 trees. PRISM trained it on 180 synthetic points. It classified ${forest.points.filter(([, , pred, actual]) => pred === actual).length} of ${forest.points.length} unseen points correctly. Change the noise and run it again to see what changes.`,
      '#ffcc96',
    ],
    [
      FileCheck2,
      'Evidence graph',
      'Show your work.',
      'Pass a coding exercise and explain a project decision. Launchpad keeps those results separate from study time. Choose what to share on your résumé and publish a portfolio link you can revoke.',
      '#ddf88b',
    ],
    [
      BookOpenCheck,
      'Skill Passport',
      'See what stuck.',
      `Review ${path.topic}, then try a ${path.skills[0]} exercise. Your Skill Passport separates lessons you reviewed from checks you passed, so you can pick what to practise next.`,
      '#ffd7e7',
      'passport',
      'View my skills',
    ],
    [
      PanelsTopLeft,
      'Portfolio',
      'Build your portfolio.',
      `Turn a lesson on ${path.topic} into a project. Add your work, explain your contribution and choose which skills to show. Preview your page before sharing a link you can revoke.`,
      '#95e5d6',
      'portfolio',
      'Build my portfolio',
    ],
    [
      FileText,
      'Résumé',
      'Tailor your résumé.',
      `Applying for ${path.short} jobs? A role-specific draft highlights relevant projects and labs you passed. Add your coursework, edit the wording and export a PDF.`,
      '#ffda88',
      'resume',
      'Draft my résumé',
    ],
  ];
  return (
    <section id="career-map" className="career-map" ref={section} aria-labelledby="map-heading">
      <div className="journey-heading">
        <span className="eyebrow">
          <ArrowDown size={16} /> HOW PRISM WORKS
        </span>
        <h2 id="map-heading">What do you want to become?</h2>
        <div role="group" aria-label="Example career path">
          {paths.map((item) => (
            <button key={item.role} aria-pressed={path === item} onClick={() => pick(item)}>
              {item.short}
            </button>
          ))}
        </div>
      </div>
      <ScrollStack
        useWindowScroll
        smoothScroll={false}
        stackPosition={36}
        itemStackDistance={15}
        itemDistance={80}
        itemScale={0.03}
        tiltAmount={2}
        dimAmount={0.13}
        holdDistance={86}
      >
        {cards.map(([Icon, label, title, detail, color, tab, action], i) => (
          <ScrollStackItem key={label} style={{ backgroundColor: color }}>
            <div className="journey-content">
              <div>
                <span className="journey-stamp">
                  <Icon size={18} /> 0{i + 1} / {label}
                </span>
                <h3>{title}</h3>
                <p>{detail}</p>
                {tab && (
                  <a className="journey-tool" href={'/workspace?view=launchpad&tab=' + tab}>
                    {action} <ArrowUpRight size={17} />
                  </a>
                )}
              </div>
              <Diagram index={i} path={path} />
            </div>
          </ScrollStackItem>
        ))}
      </ScrollStack>
      <div className="journey-next">
        <p>Example path · Change any step before saving.</p>
        <a
          className="action"
          href={'/workspace?view=launchpad&tab=plan&role=' + encodeURIComponent(path.role)}
        >
          Build my {path.short} roadmap <ArrowUpRight size={18} />
        </a>
      </div>
    </section>
  );
}
