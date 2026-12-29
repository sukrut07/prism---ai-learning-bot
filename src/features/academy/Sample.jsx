import {Trial} from '../dashboard/SkillMap';
import React from 'react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api } from '../../workspace/api';
import DeskBackdrop from '../../workspace/DeskBackdrop';
import { ThemeSwitch } from '../../shared/Theme';
import Academy from './Academy';
import '../../layouts/desk.css';

export default function Sample() {
  const [course, selectCourse] = useState('graphs');
  const [path, setPath] = useState(),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setError('');
    api('/notebooks/templates/' + course)
      .then(data => { if (active) setPath(data); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [course]);
  return (
    <div className="academic feature-dashboard">
      <DeskBackdrop />
      <header>
        <Link to="/" className="brand">
          <img src="/prism.svg" alt="" />
          prism.
        </Link>
        <Link to="/workspace">Sign in to save progress ↗</Link>
        <ThemeSwitch compact />
      </header>
      <div className="desk unified">
        <main>
          <p>Starter Academy / Read-only preview</p>
          <h1>{course === 'graphs' ? 'Graph Algorithms' : 'Machine Learning Fundamentals'}</h1>
          <button className="secondary" onClick={() => selectCourse(course === 'graphs' ? 'ml' : 'graphs')}>
            {course === 'graphs' ? 'Preview machine learning' : 'Preview graph algorithms'}
          </button>
          <Trial/>
          {error && (
            <p role="alert">
              {error} <button onClick={() => location.reload()}>Retry</button>
            </p>
          )}
          {path?.id === course && <Academy key={course} state={{ path }} initial={{}} />}
        </main>
      </div>
    </div>
  );
}
